import { useState } from 'react';
import { ArrowUpRight, Ticket } from 'lucide-react';
import Link from 'next/link';
import Pagination from '@/components/ui/Pagination';
import { formatCurrency, formatDate, formatTime } from '@/lib/utils';
import { bookingShowDay } from '@/lib/showSchedule';
import type { Booking } from '@/types/movie';

const PAGE_SIZE = 5;

export default function BookingsTab({ bookings }: { bookings: Booking[] }) {
  const [page, setPage] = useState(1);
  const sorted = [...bookings].sort((a, b) => b.bookingDate - a.bookingDate);
  const totalPages = Math.ceil(bookings.length / PAGE_SIZE);
  return (
    <section className="cinema-panel max-w-4xl p-5 sm:p-7">
      <h2 className="display-type text-3xl">Booking history</h2>
      {bookings.length ? (
        <>
          <ul className="my-4 divide-y divide-line">
            {sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((booking) => (
              <li key={booking.id}>
                <Link href={`/booking/${booking.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-md px-2 py-4 transition-colors hover:bg-white/5">
                  <div>
                    <p className="font-bold">{booking.show?.movie?.title}</p>
                    <p className="mt-1 text-sm text-muted">{formatDate(bookingShowDay(booking.showDate))}{booking.show && ` · ${formatTime(booking.show.showTime)} UTC`}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-sm">
                      <p className="capitalize text-muted">{booking.paymentMethod === 'DEMO' ? 'Demo · ' : ''}{booking.bookingStatus.toLowerCase()}</p>
                      <p>{formatCurrency(booking.totalPrice)}</p>
                    </div>
                    <ArrowUpRight size={18} className="text-primary" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
        </>
      ) : (
        <div className="mt-4 border-t border-line pt-6">
          <p className="mb-4 text-sm text-muted">You don’t have any bookings yet.</p>
          <Link href="/home#movies" className="cinema-button cinema-button-primary"><Ticket size={18} /> Browse movies</Link>
        </div>
      )}
    </section>
  );
}
