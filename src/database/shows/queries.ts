import { MovieWithShows, MovieDetails, Pricing, Showtime, Status, Price, Booking, Ticket, TicketStatus, SeatWithPrice, Coupon } from "@/types/movie";
import prisma from "@/lib/prisma"; 
import { Prisma, BookingStatus } from "@prisma/client"; // Import the BookingStatus enum
import { generateCouponId } from "@/lib/utils";
import { onCinemaDay } from "@/lib/cinemaTime";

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

/** A show with what booking needs to check it: its hall and its film. */
export const fetchShowForBooking = async (showId: number) => {
    return prisma.show.findUnique({
        where: { id: showId },
        include: { screen: true, movie: { include: { shows: { select: { startDate: true, endDate: true, showTime: true } } } } },
    });
}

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
        include: {
            user: true,
            show: {
                include: {
                    movie: true
                }
            }
        }
    });
    if (!bookings) return null;
    
    return bookings.map(({ user: { password: _password, otp: _otp, otpExpiresAt: _otpExpiresAt, ...user }, ...booking }) => ({
        ...booking,
        user: {
            ...user,
            contactNumber: user.contactNumber ? Number(user.contactNumber) : null
        }
    }));
}

export const fetchMovieWithShowsById = async (movieId: number): Promise<MovieWithShows | null> => {
    const movie = await prisma.movie.findFirst({
        where: {
            id: movieId
        },
        include: {
            shows: {
                include: {
                    bookings: true,
                    screen: true,
                },
            },
        },
    });

    return movie ? (movie as unknown as MovieWithShows) : null;
}


export const createBooking = async (bookingDetail: Booking) => {
    const booking = await prisma.booking.create({
        data: {
            id: bookingDetail.id,
            userId: bookingDetail.userId,
            showId: bookingDetail.showId,
            showDate: bookingDetail.showDate,
            couponId: bookingDetail.couponId,
            orderId: bookingDetail.orderId,
            seatsCount: bookingDetail.seatsCount,
            seatsBooked: bookingDetail.seatsBooked as unknown as Prisma.InputJsonValue,
            totalPrice: bookingDetail.totalPrice,
            bookingDate: bookingDetail.bookingDate,
            paymentMethod: bookingDetail.paymentMethod,
            bookingStatus: bookingDetail.bookingStatus as BookingStatus
        }
    })
    return booking ?? null
}


export const createTicket = async (ticketDetails: Ticket) => {
    const ticket = await prisma.ticket.create({
        data: {
            ticketId: ticketDetails.ticketId,
            bookingId: ticketDetails.bookingId,
            seatNumber: ticketDetails.seatNumber,
            seatCategory: ticketDetails.seatCategory,
            price: ticketDetails.price,
            status: ticketDetails.status as TicketStatus
        }
    })
    return ticket ?? null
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

    // A show row repeats daily, so the booked day comes from the booking and
    // the time of day from the show.
    const bookingDetails = {
        movieName: booking.show.movie.title,
        time: onCinemaDay(booking.show.showTime, booking.showDate),
        hallNumber: booking.show.screen?.screenNumber ?? booking.show.screenId,
        date: booking.showDate,
        posterUrl: booking.show.movie.posterUrl,
        backdropUrl: booking.show.movie.backdropUrl
    };
    return bookingDetails;
}

export const fetchBookingBySeat = async (seatNumber: string, showId: number, showDate: number) => {
    // First cancel any expired pending bookings
    await cancelExpiredPendingBookings();
    
    // Get all active bookings for the specific show and date
    const bookings = await prisma.booking.findMany({
        where: {
            showId: showId,
            showDate: showDate,
            bookingStatus: {
                not: 'CANCELLED' // Exclude cancelled bookings
            }
        },
        include: {
            show: {
                include: {
                    movie: true
                }
            }
        }
    });

    // Check if any booking contains the requested seat
    const booking = bookings.find((booking) => {
        const seatsBooked: SeatWithPrice[] = booking?.seatsBooked as unknown as SeatWithPrice[];
        return seatsBooked.some((seat) => seat.seat === seatNumber);
    });

    console.debug("Seat booking check:", { seatNumber, showId, showDate, found: !!booking });
    return booking ?? null;
}

export const fetchBookingByOrderId = async (orderId: string) => {
    const booking = await prisma.booking.findFirst({
        where: {
            orderId
        }
    })
    return booking ?? null;
}

export const confirmBooking = async (orderId:string, refId: string) => {
    const booking = await prisma.booking.update({
        where: {
            orderId
        },
        data : {
            paymentRef: refId,
            bookingStatus: "CONFIRMED"
        }
    })
    
    await prisma.ticket.updateMany({
        where: {
            bookingId: booking.id
        },
        data: {
            status: "VALID"
        }
    })
    return booking ?? null;
}

export const fetchCouponByCode = async (code: string) => {
    // Codes are shown in capitals but people type them any way.
    const coupon = await prisma.coupon.findFirst({
        where: {
            code: { equals: code.trim(), mode: 'insensitive' }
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

export const cancelExpiredPendingBookings = async () => {
    try {
        // Calculate 30 minutes ago timestamp
        const thirtyMinutesAgo = Math.floor((Date.now() - 30 * 60 * 1000) / 1000);
        
        // Find all pending bookings older than 30 minutes
        const expiredBookings = await prisma.booking.findMany({
            where: {
                bookingStatus: 'PENDING',
                bookingDate: {
                    lt: thirtyMinutesAgo
                }
            }
        });

        if (expiredBookings.length === 0) {
            return { cancelledCount: 0, bookingIds: [] };
        }

        // Get booking IDs for batch operations
        const expiredBookingIds = expiredBookings.map(booking => booking.id);

        // Update bookings to CANCELLED status
        await prisma.booking.updateMany({
            where: {
                id: {
                    in: expiredBookingIds
                }
            },
            data: {
                bookingStatus: 'CANCELLED'
            }
        });

        // Update associated tickets to CANCELLED status
        await prisma.ticket.updateMany({
            where: {
                bookingId: {
                    in: expiredBookingIds
                }
            },
            data: {
                status: 'CANCELLED'
            }
        });

        console.log(`Cancelled ${expiredBookings.length} expired pending bookings:`, expiredBookingIds);
        
        return { 
            cancelledCount: expiredBookings.length, 
            bookingIds: expiredBookingIds 
        };
    } catch (error) {
        console.error('Error cancelling expired bookings:', error);
        throw error;
    }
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

    // One at a time, so a fresh database gets ids in hall order.
    const screens = [];
    for (const screen of defaults) {
        screens.push(
            await prisma.screen.upsert({
                where: { screenNumber: screen.screenNumber },
                update: {},
                create: screen,
            })
        );
    }

    return screens;
}

/**
 * Called right after a sync creates a movie. If an older row with the same
 * title exists (a concurrent sync got there first), delete the new one and
 * its shows. Returns true when the new row was removed.
 */
export const removeIfDuplicate = async (movieId: number, title: string) => {
    const older = await prisma.movie.findFirst({
        where: { id: { lt: movieId }, title: { equals: title.trim(), mode: 'insensitive' } },
        select: { id: true },
    });
    if (!older) return false;
    await prisma.movie.delete({ where: { id: movieId } });
    return true;
}
