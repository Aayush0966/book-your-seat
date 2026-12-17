import type { Booking, SeatWithPrice } from '@/types/movie';
import { formatCinemaDate, formatCinemaTime, onCinemaDay } from '@/lib/cinemaTime';

/** When the show starts: the booked day plus the show's time of day (Nepal time). */
export const showStart = (b: Booking) => new Date(onCinemaDay(b.show?.showTime ?? b.showDate, b.showDate) * 1000);

/** "gold/A-5" -> "A5" */
export const seatLabels = (b: Booking) =>
  ((b.seatsBooked as SeatWithPrice[]) ?? []).map((s) => s.seat.split('/').pop()!.replace('-', ''));

export const isUpcoming = (b: Booking, now = Date.now()) => b.bookingStatus !== 'CANCELLED' && showStart(b).getTime() > now;

export const formatShowDate = (d: Date) => formatCinemaDate(Math.floor(d.getTime() / 1000));

export const formatShowTime = (d: Date) => formatCinemaTime(Math.floor(d.getTime() / 1000));

export const npr = (n: number) => `Rs. ${n.toLocaleString('en-US')}`;
