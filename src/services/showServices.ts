import {BookingRequest, MovieDetails, SeatWithPrice, Showtime, Status, TicketDetails, Price, BookingDetails } from "@/types/movie";
import * as showQueries from "@/database/shows/queries"
import { auth } from "@/auth";
import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { isDemoAccount } from '@/lib/demo';
import { screenPrices, seatRows } from '@/lib/seating';
import { DAY_SECONDS, runsOnDay, showTimeOnDay, startOfShowDay } from '@/lib/showSchedule';


export const addMovieAndShow = async (movieDetails: MovieDetails) => {
    try {
        if (!movieDetails) {
            throw new Error('Movie details are required');
        }

        const newMovie = await showQueries.createMovie(movieDetails);

        if (!movieDetails.showtimes || movieDetails.showtimes.length === 0) {
            throw new Error('At least one showtime is required');
        }

        const newShows = await Promise.all(
            movieDetails.showtimes.map(async (showtime: Showtime) => {
                if (!showtime.screenId || !showtime.showTime) {
                    throw new Error('Invalid showtime data');
                }

                const newShow = await showQueries.createShow(
                    newMovie.id,
                    movieDetails.pricing,
                    showtime,
                    movieDetails.showStartDate,
                    movieDetails.showEndDate
                );
                return newShow;
            })
        );

        return newMovie;
    } catch (error) {
        throw error;
    }
};

// export const fetchShows = async (status: Status) => {
//     try {
//         const shows = await showQueries.fetchShows(status);
//         if (!shows) return null;

//         const movieIds = [...new Set(shows.map((show) => show.movieId))];
//         const movies = await Promise.all(
//             movieIds.map(async (movieId) => await showQueries.fetchMoviesById(movieId))
//         );
//         if (!movies) return null;

//         const moviesWithShows = movies.map((movie) => {
//             const movieShows = shows.filter((show) => show.movieId === movie?.id);
//             return {
//             ...movie,
//             shows: movieShows,
//             };
//         });
//         return moviesWithShows;
//     } catch (error) {
//         console.error('Error fetching shows:', error);
//         throw error;
//     }
// };


export const fetchShowsByMovieId = async (movieId: number, demoUserId?: number) => {
    try {
        const movie = await showQueries.fetchMovieWithShowsById(movieId, demoUserId)
        if (!movie) return null;
        return movie
    } catch (error) {
        console.log("Something went wrong: ", error)
    }
}



export const fetchMovies = async (status: Status) => {
    try {
        // Keep the catalog evergreen without a cron: top up from TMDB on demand
        // when movies run low. Throttled + deduped so it's cheap on hot paths.
        try {
            const { ensureCatalogFresh } = await import("@/services/tmdbService");
            await ensureCatalogFresh();
        } catch (freshnessError) {
            console.error("Catalog freshness check failed:", freshnessError);
        }

        const movies = await showQueries.fetchMoviesByStatus(status);
        if (!movies) return null;
        
        const currentTimestamp = Math.floor(Date.now() / 1000);
        
        const moviesWithShows = await Promise.all(
            movies.map(async (movie) => {
                const movieWithShows = await showQueries.fetchMovieWithShowsById(movie.id!);
                return movieWithShows;
            })
        );
        
        const filteredMovies = moviesWithShows.filter(movie => {
            return movie?.shows.some(show => show.endDate > currentTimestamp);
        });
        return filteredMovies;
    } catch (error) {
        console.error('Error fetching movies with shows:', error);
        throw error;
    }
};

// Home page catalog in one query: both statuses at once, no per-movie
// round trips, no bookings payload. Same display rules as fetchMovies
// (only movies with a show that hasn't ended yet), split by status.
export const fetchHomeMovies = async () => {
    const nowTs = Math.floor(Date.now() / 1000);
    const movies = await showQueries.fetchHomeCatalog();
    const displayable = (movies ?? []).filter((movie) =>
        movie?.shows.some((show) => show.endDate > nowTs)
    );
    return {
        active: displayable.filter((movie) => movie.status === 'ACTIVE'),
        upcoming: displayable.filter((movie) => movie.status === 'UPCOMING'),
    };
};

export async function bookShow(details: Pick<BookingRequest, 'showId' | 'showDate' | 'couponCode' | 'paymentMethod'> & { totalPrice?: number; seatsBooked: Pick<SeatWithPrice, 'seat'>[] }) {
    const session = await auth();
    const userId = Number(session?.user?.id);
    if (!userId) return { error: 'Sign in to book a show.' };
    const demo = details.paymentMethod === 'DEMO';
    if (demo !== isDemoAccount(session?.user?.email)) return { error: 'Choose a payment method available for your account.' };

    return prisma.$transaction(async (tx) => {
        // Serialize reservations for the same show. The seat check and ticket
        // creation run in the same transaction after this lock is acquired.
        await tx.$queryRaw`SELECT id FROM "Show" WHERE id = ${details.showId} FOR UPDATE`;
        const show = await tx.show.findUnique({
            where: { id: details.showId },
            include: { screen: true, movie: { select: { status: true } } },
        });
        const now = Math.floor(Date.now() / 1000);
        const day = details.showDate;
        if (!show || show.movie.status !== 'ACTIVE' || day !== startOfShowDay(day) ||
            !runsOnDay(show, day) || showTimeOnDay(show.showTime, day) <= now) {
            return { error: 'This showtime is no longer available.' };
        }

        const prices = screenPrices(show.pricing, show.screenId);
        if (!prices) return { error: 'Seat prices are unavailable for this show.' };

        const validSeats = new Map(seatRows(show.screen.totalSeats).flatMap(({ seats, category }) =>
            seats.map((seat) => [seat, prices[category]] as const),
        ));
        const selections = details.seatsBooked.map(({ seat }) => seat);
        if (new Set(selections).size !== selections.length || selections.some((seat) => !(Number(validSeats.get(seat)) > 0))) {
            return { error: 'Choose valid, unique seats from the seat map.' };
        }

        const reservations = await tx.booking.findMany({
            where: {
                showId: show.id,
                showDate: { gte: day - DAY_SECONDS / 2, lt: day + DAY_SECONDS / 2 },
                ...(demo ? { paymentMethod: 'DEMO', userId } : { paymentMethod: { not: 'DEMO' } }),
                OR: [
                    { bookingStatus: 'CONFIRMED' },
                    { bookingStatus: 'PENDING', bookingDate: { gte: now - 1800 } },
                ],
            },
            select: { seatsBooked: true },
        });
        const blocked = new Set(reservations.flatMap(({ seatsBooked }) => (seatsBooked as unknown as SeatWithPrice[]).map(({ seat }) => seat)));
        const conflict = selections.find((seat) => blocked.has(seat));
        if (conflict) return { error: `Seat ${conflict.split('/')[1]} is no longer available. Reopen the show to see the latest seats.` };

        const coupon = details.couponCode
            ? await tx.coupon.findUnique({ where: { code: details.couponCode.trim().toUpperCase() } })
            : null;
        if (details.couponCode && (!coupon?.isActive || coupon.expiryDate < now)) {
            return { error: 'This coupon has expired or is unavailable.' };
        }

        const seatsBooked = selections.map((seat) => ({ seat, price: validSeats.get(seat)! }));
        const subtotal = seatsBooked.reduce((total, { price }) => total + price, 0);
        const totalPrice = subtotal - Math.floor(subtotal * ((coupon?.discount ?? 0) / 100));
        if (details.totalPrice !== undefined && Math.abs(details.totalPrice - totalPrice) > 0.01) {
            return { error: 'The price has changed. Reopen the show and review the updated total before paying.' };
        }
        const booked = await tx.booking.create({
            data: {
                userId,
                showId: show.id,
                showDate: day,
                orderId: randomUUID(),
                seatsBooked: seatsBooked as Prisma.InputJsonValue,
                seatsCount: seatsBooked.length,
                totalPrice,
                couponId: coupon?.id,
                bookingDate: now,
                bookingStatus: demo ? 'CONFIRMED' : 'PENDING',
                paymentMethod: details.paymentMethod,
                tickets: {
                    create: seatsBooked.map(({ seat, price }) => {
                        const [seatCategory, seatNumber] = seat.split('/');
                        return { seatNumber, seatCategory, price, status: demo ? 'VALID' : 'PENDING' };
                    }),
                },
            },
        });
        return { booked };
    });
}

export const fetchBookingDetails = async (bookingId: string): Promise<BookingDetails | null> => {
    // Get the current session to verify user authorization
    const session = await auth();
    if (!session?.user?.id) {
        return null; // User not authenticated
    }

    // Check and cancel any expired pending bookings system-wide
    await showQueries.cancelExpiredPendingBookings();

    const booking = await showQueries.fetchBookingById(bookingId);
    if (!booking) return null;

    // Security check: Ensure the booking belongs to the current user
    const currentUserId = parseInt(session.user.id);
    if (booking.userId !== currentUserId) {
        return null; // Booking doesn't belong to the current user
    }

    const showDetails = await showQueries.fetchBookingWithShowById(booking.id);
    if (!showDetails) return null;

    const tickets = await showQueries.fetchTicketsByBookingId(bookingId);
    if (!tickets) return null;

    return {
        ...booking,
        seatsBooked: booking.seatsBooked as unknown as SeatWithPrice[],
        movieName: showDetails.movieName!,
        showDate: showDetails.date,
        time: showDetails.time,
        hallNumber: showDetails.hallNumber,
        tickets
    };
}

export const fetchShowDetailsByTicketId = async (ticketId: string) => {
    // Get the current session to verify user authorization
    const session = await auth();
    if (!session?.user?.id) {
        return null; // User not authenticated
    }

    await showQueries.cancelExpiredPendingBookings();
    const ticket = await showQueries.fetchTicketById(ticketId);
    if (!ticket) return null;

    // Get the booking to verify ownership
    const booking = await showQueries.fetchBookingById(ticket.bookingId);
    if (!booking) return null;

    // Security check: Ensure the ticket's booking belongs to the current user
    const currentUserId = parseInt(session.user.id);
    if (booking.userId !== currentUserId) {
        return null; // Ticket doesn't belong to the current user
    }

    const showDetails = await showQueries.fetchBookingWithShowById(ticket.bookingId);
    if (!showDetails) return null;

    const ticketDetails: TicketDetails = {
        ...ticket,
        demo: booking.paymentMethod === 'DEMO',
        movieName: showDetails.movieName!,
        date: showDetails.date,
        time: showDetails.time,
        hallNumber: showDetails.hallNumber,
        seats: [
            {
                seat: ticket.seatNumber,
                price: ticket.price
            }
        ]
    }
    return ticketDetails;
}

export const validateCoupon = async (couponCode: string) => {
    const coupon = await showQueries.fetchCouponByCode(couponCode);
    if (!coupon) {
        return {
            success: false,
            error: "Coupon not found"
        }
    }
    if (coupon.expiryDate < (Date.now() / 1000) || !(coupon.isActive)) {
        return {
            success: false,
            error: "Coupon has expired"
        }
    }
    return {
        success: true,
        discount: coupon.discount
    }
}

export const checkAndCancelExpiredBookings = async () => {
    try {
        const result = await showQueries.cancelExpiredPendingBookings();
        return {
            success: true,
            ...result
        };
    } catch (error) {
        console.error('Error checking expired bookings:', error);
        return {
            success: false,
            error: 'Failed to check expired bookings'
        };
    }
}