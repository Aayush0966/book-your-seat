'use client'
import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { cinemaDateParts, formatCinemaTime, nowSec } from '@/lib/cinemaTime';
import { SeatWithPrice, Show } from '@/types/movie';

interface DateRange {
  date: Date;
  isSelected: boolean;
  isToday: boolean;
}

interface DateTimeSelectorProps {
  dateRange: DateRange[];
  availableShows: Show[];
  selectedDate: Date | null;
  selectedTime?: number;
  onDateSelect: (date: Date) => void;
  onTimeSelect: (time: number) => void;
}

const DateTimeSelector: React.FC<DateTimeSelectorProps> = ({
  dateRange,
  availableShows,
  selectedDate,
  selectedTime,
  onDateSelect,
  onTimeSelect,
}) => {

  const calculateAvailableSeats = (show: Show): number => {
    if (!selectedDate) return show.screen?.totalSeats || 0;
    
    const totalSeats = show.screen?.totalSeats || 0;
    const selectedDateTimestamp = Math.floor(selectedDate.getTime() / 1000);
    
    // Filter out cancelled bookings when calculating booked seats
    const bookedSeats = show.bookings?.reduce((acc, booking) => {
      // Only count bookings that are not cancelled
      if (booking.showDate === selectedDateTimestamp && booking.bookingStatus !== 'CANCELLED') {
        return acc + (booking.seatsBooked ? (booking.seatsBooked as SeatWithPrice[]).length : 0);
      }
      return acc;
    }, 0) || 0;
    
    return totalSeats - bookedSeats;
  };

  const thisYear = cinemaDateParts(nowSec()).year;

  const chip = (active: boolean, today?: boolean) =>
    cn(
      'flex min-w-[64px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 transition',
      active
        ? 'border-primary bg-primary text-white shadow-lg shadow-primary/25'
        : cn('bg-white/[0.04] text-white/80 hover:border-white/25 hover:text-white', today ? 'border-primary/40' : 'border-white/10'),
    );

  return (
    <>
      <div className="mt-7">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/45">
          <Calendar className="h-3.5 w-3.5" />
          Date
        </h3>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 hide-scrollbar">
          {dateRange.map((d) => {
            const p = cinemaDateParts(Math.floor(d.date.getTime() / 1000));
            const otherYear = p.year !== thisYear;
            return (
              <button
                key={d.date.getTime()}
                onClick={() => onDateSelect(d.date)}
                aria-pressed={d.isSelected}
                aria-label={`${d.isToday ? 'Today, ' : ''}${p.weekday} ${p.day} ${p.month} ${p.year}`}
                className={chip(d.isSelected, d.isToday)}
              >
                <span className="text-[11px] font-semibold uppercase opacity-75">{d.isToday ? 'Today' : p.weekday}</span>
                <span className="text-xl font-black leading-tight">{p.day}</span>
                <span className="text-[11px] opacity-75">{otherYear ? `${p.month} ${p.year}` : p.month}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-7">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/45">
          <Clock className="h-3.5 w-3.5" />
          Time
        </h3>
        {!selectedDate ? (
          <p className="text-sm text-white/50">Pick a date to see showtimes.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {availableShows.map((show) => {
              const left = calculateAvailableSeats(show);
              const total = show.screen?.totalSeats || 0;
              const full = left === 0;
              const active = selectedTime === show.showTime;
              return (
                <button
                  key={show.id}
                  onClick={() => !full && onTimeSelect(show.showTime)}
                  disabled={full}
                  aria-pressed={active}
                  className={cn(
                    'rounded-2xl border p-3.5 text-left transition',
                    full
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.02] opacity-50'
                      : active
                        ? 'border-primary bg-primary/15 ring-1 ring-primary'
                        : 'border-white/10 bg-white/[0.04] hover:border-white/25',
                  )}
                >
                  <span className="block text-lg font-bold">{formatCinemaTime(show.showTime)}</span>
                  <span className="block text-xs text-white/45">Hall {show.screen?.screenNumber ?? '–'}</span>
                  <span className={cn('mt-0.5 block text-xs', full ? 'text-[#ff8a7d]' : left / Math.max(total, 1) < 0.2 ? 'text-amber-300' : 'text-white/55')}>
                    {full ? 'Sold out' : left / Math.max(total, 1) < 0.2 ? `Only ${left} seats left` : `${left} seats free`}
                  </span>
                  <span className="mt-2 block h-1 overflow-hidden rounded-full bg-white/10">
                    <span className="block h-full rounded-full bg-primary/80" style={{ width: `${total ? 100 - (left / total) * 100 : 0}%` }} />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default DateTimeSelector;
