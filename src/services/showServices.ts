import {Booking, BookingRequest, MovieDetails, SeatWithPrice, Showtime, Status, Ticket, TicketDetails, Price, BookingDetails } from "@/types/movie";
import * as showQueries from "@/database/shows/queries"
import { auth } from "@/auth";
import { generateBookingId, generateTicketId } from "@/lib/utils";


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


export const fetchShowsByMovieId = async (movieId: number) => {
    try {
        const movie = await showQueries.fetchMovieWithShowsById(movieId)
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

export const bookShow = async (bookingDetails: BookingRequest) => {
    const session = await auth();
    
    await showQueries.cancelExpiredPendingBookings();
    
    const seatsCount = bookingDetails.seatsBooked.length;
    
    // Check each seat individually to provide specific error messages
    for (const seat of bookingDetails.seatsBooked) {
        const existingBooking = await showQueries.fetchBookingBySeat(seat.seat, bookingDetails.showId, bookingDetails.showDate);
        if (existingBooking) {
            return {
                success: false,
                error: `Seat ${seat.seat} is already booked for this show`
            };
        }
    }

    // Double-check all seats again (race condition protection)
    const booked = await Promise.all(
        bookingDetails.seatsBooked.map(async (seat) => {
            const booking = await showQueries.fetchBookingBySeat(seat.seat, bookingDetails.showId, bookingDetails.showDate);
            if (booking) return seat.seat; // Return the seat number for better error reporting
            return null;
        })
    );

    const bookedSeats = booked.filter(seat => seat !== null);
    if (bookedSeats.length > 0) {
        return {
            success: false,
            error: `The following seats are already booked: ${bookedSeats.join(', ')}`
        };
    }

    // Handle coupon validation - only process if coupon code is provided
    let coupon = null;
    if (bookingDetails.couponCode && bookingDetails.couponCode.trim() !== '') {
        coupon = await showQueries.fetchCouponByCode(bookingDetails.couponCode);
        
        if (!coupon) {
            return {
                success: false,
                error: 'Invalid coupon code'
            };
        }
        
        // Validate coupon is active and not expired
        if (coupon.expiryDate < (Date.now() / 1000) || !coupon.isActive) {
            return {
                success: false,
                error: 'Coupon has expired or is inactive'
            };
        }
        
        // Update coupon usage count only if coupon is valid
        await showQueries.updateCouponUseCount(coupon.id);
    }

    const bookingDetail: Booking = {
        id: generateBookingId(),
        userId: session?.user?.id ? parseInt(session.user.id) : 0,
        showId: bookingDetails.showId,
        showDate: bookingDetails.showDate,
        seatsCount,
        orderId: (Date.now() / 1000).toLocaleString(),
        seatsBooked: bookingDetails.seatsBooked,
        totalPrice: bookingDetails.totalPrice,
        couponId: coupon?.id, // Use optional chaining to handle null coupon
        bookingDate: bookingDetails.bookingDate,
        bookingStatus: "PENDING",
        paymentMethod: bookingDetails.paymentMethod
    };

    // Final check before creating booking (triple protection)
    const finalCheck = await Promise.all(
        bookingDetails.seatsBooked.map(async (seat) => {
            const booking = await showQueries.fetchBookingBySeat(seat.seat, bookingDetails.showId, bookingDetails.showDate);
            return booking ? seat.seat : null;
        })
    );

    const finalBookedSeats = finalCheck.filter(seat => seat !== null);
    if (finalBookedSeats.length > 0) {
        return {
            success: false,
            error: `Race condition detected: seats ${finalBookedSeats.join(', ')} were just booked by another user`
        };
    }

    const newBooking = await showQueries.createBooking(bookingDetail);

    if (newBooking) {
        await Promise.all(
            bookingDetails.seatsBooked.map(async (seatInfo) => {
                const [category, number] = seatInfo.seat.split('/');
                const ticketDetails: Ticket = {
                    ticketId: generateTicketId(),
                    bookingId: newBooking.id,
                    seatNumber: number,
                    seatCategory: category,
                    price: seatInfo.price,
                    status: "PENDING"
                };
                return await showQueries.createTicket(ticketDetails);
            })
        );

        return { success: true, message: "Booked successfully", booked: newBooking };
    }

    return {
        success: false,
        error: 'Something went wrong. Please try again later.'
    };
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

    // Check if this specific booking has expired and should be cancelled
    const thirtyMinutesAgo = Math.floor((Date.now() - 30 * 60 * 1000) / 1000);
    if (booking.bookingStatus === 'PENDING' && booking.bookingDate < thirtyMinutesAgo) {
        // Cancel this specific booking if it's expired
        await showQueries.cancelExpiredPendingBookings();
        // Fetch the updated booking
        const updatedBooking = await showQueries.fetchBookingById(bookingId);
        if (updatedBooking) {
            booking.bookingStatus = updatedBooking.bookingStatus;
        }
    }

    const showDetails = await showQueries.fetchBookingWithShowById(booking.id);
    if (!showDetails) return null;

    const tickets = await showQueries.fetchTicketsByBookingId(bookingId);
    if (!tickets) return null;

    return {
        ...booking,
        seatsBooked: booking.seatsBooked as unknown as SeatWithPrice[],
        movieName: showDetails.movieName!,
        time: showDetails.time,
        hallNumber: showDetails.hallNumber,
        posterUrl: showDetails.posterUrl,
        backdropUrl: showDetails.backdropUrl,
        tickets
    };
}

export const fetchShowDetailsByTicketId = async (ticketId: string) => {
    // Get the current session to verify user authorization
    const session = await auth();
    if (!session?.user?.id) {
        return null; // User not authenticated
    }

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
export interface FilmArt {
    id: number;
    title: string;
    backdropUrl: string;
    posterUrl: string;
}

/** A few films for decorative panels (sign-in, spotlight). Never throws. */
export const fetchFilmArt = async (limit = 6): Promise<FilmArt[]> => {
    try {
        const { active, upcoming } = await fetchHomeMovies();
        return [...active, ...upcoming]
            .filter((m) => m?.backdropUrl)
            .slice(0, limit)
            .map((m) => ({ id: m.id!, title: m.title, backdropUrl: m.backdropUrl, posterUrl: m.posterUrl }));
    } catch (error) {
        console.error('Could not load film art:', error);
        return [];
    }
};
