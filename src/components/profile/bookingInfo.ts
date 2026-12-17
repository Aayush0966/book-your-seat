import type { Booking, SeatWithPrice } from '@/types/movie';

/** When the show starts: the booked day plus the show's time of day. */
export const showStart = (b: Booking) => {
  const day = new Date(b.showDate * 1000);
  const time = new Date((b.show?.showTime ?? b.showDate) * 1000);
  day.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return day;
};

/** "gold/A-5" -> "A5" */
export const seatLabels = (b: Booking) =>
  ((b.seatsBooked as SeatWithPrice[]) ?? []).map((s) => s.seat.split('/').pop()!.replace('-', ''));

export const isUpcoming = (b: Booking, now = Date.now()) => b.bookingStatus !== 'CANCELLED' && showStart(b).getTime() > now;

export const formatShowDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });

export const formatShowTime = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export const npr = (n: number) => `Rs. ${n.toLocaleString('en-US')}`;
