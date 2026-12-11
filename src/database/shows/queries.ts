import { MovieWithShows, MovieDetails, Pricing, Showtime, Status, Price, Booking, Ticket, TicketStatus, SeatWithPrice, Coupon } from "@/types/movie";
import prisma from "@/lib/prisma"; 
import { Prisma, BookingStatus } from "@prisma/client"; // Import the BookingStatus enum
import { bookingShowDay, DAY_SECONDS, showTimeOnDay, startOfShowDay } from "@/lib/showSchedule";
import { generateCouponId } from "@/lib/utils";

export const createMovie = async (movieDetails: MovieDetails) => {
    const movieData = {
        title: movieDetails.title,
        description: movieDetails.description,
        director: movieDetails.director,
        posterUrl: movieDetails.posterUrl,
        ageRating: movieDetails.ageRating,
        backdropUrl: movieDetails.backdropUrl,
        genres: movieDetails.genres as unknown as Prisma.InputJsonValue,
        casts: movieDetails.cast as unknown as Prisma.InputJsonValue,
        language: movieDetails.language,
        duration: movieDetails.duration,
        releaseDate: movieDetails.releaseDate,
        status: movieDetails.status
    };

    return await prisma.movie.create({ data: movieData });
};

export const checkExistingShow = async (screenId: number, showTime: number) => {
    return await prisma.show.findFirst({
        where: {
            screenId,
            AND: [
                { showTime: { lte: showTime } },
                { endDate: { gte: showTime } },
            ],
        },
    });
};

export const createShow = async (movieId: number, prices: Price[], showtime: Showtime, showStartDate: number, showEndDate: number) => {
    try {

        if (!movieId || !showtime.screenId || !showtime.showTime || !showStartDate || !showEndDate) {
            throw new Error('Missing required fields for show creation');
        }

        const showData = {
            movieId,
            screenId: showtime.screenId,
            showTime: showtime.showTime,
            startDate: showStartDate,
            endDate: showEndDate,
            pricing: prices as unknown as Prisma.InputJsonValue
        };


        const createdShow = await prisma.show.create({
            data: showData
        });


        return createdShow;

    } catch (error) {
        console.error("Error in createShow:", error);
        throw error;
    }
};

export const fetchShowsByMovieId = async (movieId: number) => {
    const shows = await prisma.show.findMany({
        where: {
            movieId
        }
    });
    return shows ? shows : null;
}

export const getAllShows = async () => {
    const shows = await prisma.show.findMany();
    return shows ?? null;
}

export const getAllShowsWithMovies = async () => {
    const shows = await prisma.show.findMany({
        include: {
            movie: true,
            screen: true
        }
    });
    return shows ?? null;
}

export const fetchScreenById = (screenId: number) => {
    const screen = prisma.screen.findUnique({
        where: {
            id: screenId
        }
    })
    return screen ?? null;
}


export const fetchMoviesByStatus = async (status: Status) => {
    const movie = await prisma.movie.findMany({
        where: {
            status: status
        },
        
    })
    return movie ? movie: null
}

// Home page catalog: both statuses in ONE round trip, with only the show
// fields the page uses (start/end/screen). No bookings — the home page
// never reads them, and including them ballooned the old per-movie queries.
export const fetchHomeCatalog = async (): Promise<MovieWithShows[]> => {
    const movies = await prisma.movie.findMany({
        where: {
            status: {
                in: ['ACTIVE', 'UPCOMING'],
            },
        },
        include: {
            shows: {
                select: {
                    id: true,
                    startDate: true,
                    endDate: true,
                    screenId: true,
                    movieId: true,
                    showTime: true,
                    createdAt: true,
                    updatedAt: true,
                },
            },
        },
    });
    return movies as unknown as MovieWithShows[];
};

// Counts movies of a given status that still have at least one show whose
// window hasn't ended yet (i.e. movies actually displayable to users).
export const countDisplayableMoviesByStatus = async (
    status: Status,
    nowTs: number
): Promise<number> => {
    return prisma.movie.count({
        where: {
            status,
            shows: {
                some: {
                    endDate: { gt: nowTs },
                },
            },
        },
    });
};

export const fetchMovies = async () => {
    const movies = await prisma.movie.findMany({
        where: {
            status: {
                in: ['ACTIVE', 'UPCOMING']
            }
        }
    });
    return movies ? movies : null;
}

export const fetchBookings = async () => {
    const bookings = await prisma.booking.findMany({
        where: { paymentMethod: { not: 'DEMO' } },
        include: {
            user: { select: { id: true, fullName: true, email: true, contactNumber: true } },
            show: {
                include: {
                    movie: true
                }
            }
        }
    });
    if (!bookings) return null;
    
    return bookings.map(booking => ({
        ...booking,
        user: {
            ...booking.user,
            contactNumber: booking.user.contactNumber ? Number(booking.user.contactNumber) : null
        }
    }));
}

export const fetchMovieWithShowsById = async (movieId: number, demoUserId?: number): Promise<MovieWithShows | null> => {
    if (!Number.isInteger(movieId) || movieId <= 0 || movieId > 2_147_483_647) return null;
    const movie = await prisma.movie.findFirst({
        where: {
            id: movieId
        },
        include: {
            shows: {
                include: {
                    bookings: {
                        where: {
                            ...(demoUserId ? { paymentMethod: 'DEMO', userId: demoUserId } : { paymentMethod: { not: 'DEMO' } }),
                            showDate: { gte: startOfShowDay(Date.now() / 1000) - DAY_SECONDS / 2 },
                            bookingStatus: { not: 'CANCELLED' },
                        },
                        select: { showDate: true, bookingDate: true, bookingStatus: true, seatsBooked: true },
                    },
                    screen: true,
                },
            },
        },
    });

    return movie ? (movie as unknown as MovieWithShows) : null;
}


export const fetchTicketById = async (ticketId: string) => {
    const ticket = await prisma.ticket.findUnique({
        where: {
            ticketId: ticketId
        }
    })
    return ticket ?? null;
}

export const fetchBookingById = async (bookingId: string) => {
    const booking = await prisma.booking.findUnique({
        where: {
            id: bookingId
        }
    });
    return booking ?? null;
}

export const fetchTicketsByBookingId = async (bookingId: string) => {
    const tickets = await prisma.ticket.findMany({
        where: {
            bookingId: bookingId
        }
    });
    return tickets ?? null;
}

export const updateMovieStatus = async (status: Status, movieId: number) => {
    const movie = await prisma.movie.update({
        where: {
            id: movieId
        },
        data: {
            status: status
        }
    });

    return movie ?? null;
}

export const fetchBookingWithShowById = async(bookingId: string) => {
    const booking = await prisma.booking.findUnique({
        where: {
            id: bookingId
        },
        include: {
            show: {
                include: {
                    movie: true,
                    screen: true
                }
            }
        }
    });

    if (!booking) return null;

    const bookingDetails = {
        movieName: booking.show.movie.title,
        time: showTimeOnDay(booking.show.showTime, bookingShowDay(booking.showDate)),
        hallNumber: booking.show.screen.screenNumber,
        date: bookingShowDay(booking.showDate)
    };
    return bookingDetails;
}

export const fetchBookingByOrderId = async (orderId: string) => {
    const booking = await prisma.booking.findFirst({
        where: {
            orderId
        }
    })
    return booking ?? null;
}

export async function confirmBooking(orderId: string, refId: string) {
    return prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({ where: { orderId } });
        if (!booking) return null;
        if (booking.bookingStatus === 'CONFIRMED') return booking.paymentRef === refId ? booking : null;
        const updated = await tx.booking.updateMany({
            where: { id: booking.id, bookingStatus: 'PENDING', bookingDate: { gte: Math.floor(Date.now() / 1000) - 1800 } },
            data: { paymentRef: refId, bookingStatus: 'CONFIRMED' },
        });
        if (!updated.count) {
            return tx.booking.findFirst({ where: { id: booking.id, bookingStatus: 'CONFIRMED', paymentRef: refId } });
        }
        await tx.ticket.updateMany({ where: { bookingId: booking.id, status: 'PENDING' }, data: { status: 'VALID' } });
        if (booking.couponId) {
            await tx.coupon.update({ where: { id: booking.couponId }, data: { usageCount: { increment: 1 } } });
        }
        return booking;
    });
}

export async function cancelPendingBooking(id: string) {
    await prisma.$transaction(async (tx) => {
        const updated = await tx.booking.updateMany({
            where: { id, bookingStatus: 'PENDING' },
            data: { bookingStatus: 'CANCELLED' },
        });
        if (updated.count) {
            await tx.ticket.updateMany({ where: { bookingId: id }, data: { status: 'CANCELLED' } });
        }
    });
}

export const fetchCouponByCode = async (code: string) => {
    const coupon = await prisma.coupon.findFirst({
        where: {
            code: code
        }
    })
    return coupon ?? null;
}

export const fetchCoupons = async () => {
    const coupons = await prisma.coupon.findMany();
    
    return coupons ?? null
}

export const createCoupon = async (coupon: Coupon) => {    
    const newCoupon = await prisma.coupon.create({
        data: {
            id: generateCouponId(),
            code: coupon.code,
            discount: coupon.discount,
            expiryDate: Math.floor(new Date(coupon.expiryDate).getTime() / 1000), 
            isActive: coupon.isActive,
            usageCount: 0
        }
    })
    return newCoupon ?? null;
}

export const toggleCouponStatus = async (couponId: string, isActive: boolean) => {
    const coupon = await prisma.coupon.update({
        where: {
            id: couponId
        },
        data:{
            isActive: isActive
        }
    })
    return coupon ?? null
}

export const updateCouponUseCount = async(couponId: string) => {
    await prisma.coupon.update({
        where: {
            id: couponId
        },
        data: {
            usageCount: {
                increment: 1
            }
        }
    })
}

export async function cancelExpiredPendingBookings() {
    return prisma.$transaction(async (tx) => {
        const expired = await tx.booking.updateManyAndReturn({
            where: {
                bookingStatus: 'PENDING',
                bookingDate: { lt: Math.floor(Date.now() / 1000) - 1800 },
            },
            data: { bookingStatus: 'CANCELLED' },
            select: { id: true },
        });
        const bookingIds = expired.map(({ id }) => id);
        if (bookingIds.length) {
            await tx.ticket.updateMany({
                where: { bookingId: { in: bookingIds } },
                data: { status: 'CANCELLED' },
            });
        }
        return { cancelledCount: bookingIds.length, bookingIds };
    });
}

export const countMovies = async () => {
    return await prisma.movie.count();
}

export const findMovieByTitle = async (title: string) => {
    const movie = await prisma.movie.findFirst({
        where: {
            title: {
                equals: title,
                mode: 'insensitive'
            }
        }
    });
    return movie ?? null;
}

export const ensureDefaultScreens = async () => {
    const defaults = [
        { screenNumber: 1, type: 'STANDARD' as const, totalSeats: 100 },
        { screenNumber: 2, type: 'THREED' as const, totalSeats: 80 },
        { screenNumber: 3, type: 'IMAX' as const, totalSeats: 120 },
    ];

    const screens = await Promise.all(
        defaults.map((screen) =>
            prisma.screen.upsert({
                where: { screenNumber: screen.screenNumber },
                update: {},
                create: screen,
            })
        )
    );

    return screens;
}
