'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, CalendarDays, Monitor, Printer, Ticket } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { formatCurrency, formatDate, formatTime } from '@/lib/utils';
import type { BookingDetails } from '@/types/movie';

const statusCopy = {
  CONFIRMED: 'Booking confirmed',
  PENDING: 'Payment pending',
  CANCELLED: 'Booking cancelled',
};

export default function BookingPage({ bookingDetails: booking }: { bookingDetails: BookingDetails }) {
  const receipt = useRef<HTMLDivElement>(null);
  const print = useReactToPrint({ contentRef: receipt, documentTitle: `Booking ${booking.id}` });
  const demo = booking.paymentMethod === 'DEMO';
  const confirmed = booking.bookingStatus === 'CONFIRMED';
  const subtotal = booking.tickets.reduce((sum, ticket) => sum + ticket.price, 0);
  const discount = subtotal - booking.totalPrice;

  return (
    <main className="cinema-wrap py-9 sm:py-12">
      <Link href="/profile" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} /> My account</Link>
      <div className="mx-auto mt-6 max-w-3xl">
        <div ref={receipt} className="cinema-panel ticket-print overflow-hidden">
          <header className="border-b border-line p-5 sm:p-8">
            <p className="cinema-kicker">{statusCopy[booking.bookingStatus]}</p>
            <h1 className="display-type mt-2 text-5xl leading-none sm:text-6xl">{booking.movieName}</h1>
            <p className="mt-4 break-all text-sm text-muted">Booking {booking.id}</p>
            {demo && <p className="mt-2 text-sm font-semibold text-primary">Demo booking · Sample tickets only</p>}
            {booking.bookingStatus === 'PENDING' && <p className="mt-3 text-sm text-muted">Seats are held for 30 minutes while payment is being verified.</p>}
          </header>
          <div className="p-5 sm:p-8">
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              <p className="flex items-center gap-2"><CalendarDays size={17} /> {formatDate(booking.showDate)} · {formatTime(booking.time)} UTC</p>
              <p className="flex items-center gap-2"><Monitor size={17} /> Screen {booking.hallNumber}</p>
            </div>
            <h2 className="display-type mb-3 mt-6 text-3xl">Tickets</h2>
            <ul className="divide-y divide-line border-y border-line">
              {booking.tickets.map((ticket) => (
                <li key={ticket.ticketId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <span className="inline-flex items-center gap-2"><Ticket size={17} className="text-primary" /> Seat {ticket.seatNumber} <span className="capitalize text-muted">· {ticket.seatCategory}</span></span>
                  {confirmed && <Link className="inline-flex items-center gap-1 font-bold text-primary print:hidden" href={`/ticket/${ticket.ticketId}`}>View ticket <ArrowUpRight size={15} /></Link>}
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 text-sm">
              {discount > 0 && <div className="flex justify-between text-muted"><dt>Discount</dt><dd>−{formatCurrency(discount)}</dd></div>}
              <div className="flex justify-between font-bold"><dt>{demo ? 'Sample total' : 'Total'}</dt><dd>{formatCurrency(booking.totalPrice)}</dd></div>
            </dl>
          </div>
        </div>
        {confirmed && <button className="cinema-button cinema-button-outline mt-4 print:hidden" onClick={() => print()}><Printer size={17} /> Print booking</button>}
      </div>
    </main>
  );
}
