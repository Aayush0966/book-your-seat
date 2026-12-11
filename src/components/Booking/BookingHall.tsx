import { ArrowLeft, ArrowRight, CalendarDays, Monitor } from 'lucide-react';
import { useBooking } from '@/context/bookingContext';
import { formatCurrency, formatDate, formatTime, getScreenTypeDisplayName, isBookingExpired } from '@/lib/utils';
import { bookingShowDay } from '@/lib/showSchedule';
import { screenPrices, seatRows } from '@/lib/seating';
import type { Movie, SeatType, SeatWithPrice } from '@/types/movie';
import Seat, { seatColors } from './Seat';

const sections = ['gold', 'platinum', 'silver'] as const;

export default function BookingHall({ movie }: { movie: Movie }) {
  const { setStep, selectedShow, selectedSeats, setSelectedSeats, selectedDate } = useBooking();
  const screen = selectedShow?.screen;
  const prices = selectedShow ? screenPrices(selectedShow.pricing, selectedShow.screenId) : undefined;
  const day = selectedDate ? selectedDate.getTime() / 1000 : undefined;

  if (!selectedShow || !screen || !prices || day === undefined) {
    return (
      <div className="cinema-wrap py-12">
        <p className="mb-4 text-muted">This showtime is unavailable.</p>
        <button className="cinema-button cinema-button-outline" onClick={() => setStep('DateBook')}>Back to showtimes</button>
      </div>
    );
  }

  const rows = seatRows(screen.totalSeats);
  const bookedSeats = new Set(
    selectedShow.bookings?.filter((booking) =>
      bookingShowDay(booking.showDate) === day && booking.bookingStatus !== 'CANCELLED' &&
      !isBookingExpired(booking.bookingDate, booking.bookingStatus),
    ).flatMap((booking) => (booking.seatsBooked as SeatWithPrice[]).map((seat) => seat.seat)),
  );
  const total = selectedSeats.reduce((sum, seat) => sum + prices[seat.split('/')[0] as SeatType], 0);

  function toggleSeat(seat: string) {
    setSelectedSeats(selectedSeats.includes(seat) ? selectedSeats.filter((item) => item !== seat) : [...selectedSeats, seat]);
  }

  return (
    <div className="cinema-wrap py-8 sm:py-11">
      <button type="button" onClick={() => setStep('DateBook')} className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} /> Back to showtimes</button>
      <div className="my-6 sm:my-8">
        <p className="cinema-kicker">Seat selection</p>
        <h1 className="display-type mt-2 text-5xl leading-none sm:text-6xl">Choose your seats</h1>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-7">
        <section className="cinema-panel min-w-0 p-3 sm:p-7" aria-label="Seat map">
          <div className="mx-auto mb-6 mt-1 max-w-[480px] border-t-2 border-primary/75 bg-gradient-to-b from-primary/10 to-transparent py-3 text-center text-[10px] font-bold uppercase tracking-[.25em] text-muted">
            Screen
          </div>
          <div className="mx-auto grid max-w-[610px] gap-1.5 sm:gap-2.5">
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-[16px_repeat(5,minmax(0,1fr))_4px_repeat(5,minmax(0,1fr))] items-center gap-1 sm:grid-cols-[26px_repeat(5,minmax(0,1fr))_14px_repeat(5,minmax(0,1fr))] sm:gap-2">
                <span aria-hidden="true" className="text-center text-[10px] font-semibold text-muted sm:text-xs">{row.label}</span>
                {row.seats.map((seat, index) => (
                  <div key={seat} style={{ gridColumn: index + (index < 5 ? 2 : 3) }}>
                    <Seat seat={seat} category={row.category} booked={bookedSeats.has(seat)} selected={selectedSeats.includes(seat)} onSelect={() => toggleSeat(seat)} />
                  </div>
                ))}
              </div>
            ))}
          </div>
          <ul className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-line pt-5 text-xs text-muted">
            {sections.filter((type) => rows.some((row) => row.category === type)).map((type) => (
              <li key={type} className="flex items-center gap-1.5"><span className={`size-3 rounded-sm border ${seatColors[type]}`} /><span className="capitalize">{type}</span> {formatCurrency(prices[type])}</li>
            ))}
            <li className="flex items-center gap-1.5"><span className={`size-3 rounded-sm border ${seatColors.selected}`} /> Selected</li>
            <li className="flex items-center gap-1.5"><span className={`size-3 rounded-sm border ${seatColors.unavailable}`} /> Unavailable</li>
          </ul>
        </section>
        <aside className="cinema-panel self-start p-5 sm:p-6">
          <h2 className="display-type text-3xl">{movie.title}</h2>
          <div className="mt-3 grid gap-2 text-sm text-muted">
            <p className="flex items-center gap-2"><CalendarDays size={16} /> {formatDate(day)} · {formatTime(selectedShow.showTime)}</p>
            <p className="flex items-center gap-2"><Monitor size={16} /> Screen {screen.screenNumber} · {getScreenTypeDisplayName(screen.type)}</p>
          </div>
          <div className="mt-5 border-y border-line py-4" aria-live="polite">
            <p className="text-sm font-semibold">Selected seats <span className="text-muted">({selectedSeats.length})</span></p>
            <p className="mt-2 text-sm text-muted">{selectedSeats.map((seat) => seat.split('/')[1]).join(', ') || 'Select seats on the map.'}</p>
          </div>
          <p className="my-4 flex justify-between gap-3 text-sm">Total <strong>{formatCurrency(total)}</strong></p>
          <button type="button" onClick={() => setStep('Payment')} disabled={!selectedSeats.length} className="cinema-button cinema-button-primary w-full justify-between">
            Continue to checkout <ArrowRight size={18} />
          </button>
        </aside>
      </div>
    </div>
  );
}
