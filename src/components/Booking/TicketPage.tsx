'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, Printer, Ticket } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { formatDate, formatTime } from '@/lib/utils';
import type { TicketDetails } from '@/types/movie';
import QRCode from '../ui/QRCode';

const statuses = { VALID: 'Valid ticket', PENDING: 'Payment pending', CANCELLED: 'Cancelled', USED: 'Used' };

export default function TicketPage({ ticketDetails: ticket }: { ticketDetails: TicketDetails }) {
  const content = useRef<HTMLDivElement>(null);
  const print = useReactToPrint({ contentRef: content, documentTitle: `Ticket ${ticket.seatNumber}` });

  return (
    <main className="cinema-wrap py-9 sm:py-12">
      <Link href={`/booking/${ticket.bookingId}`} className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} /> Back to booking</Link>
      <div className="mx-auto mt-6 max-w-3xl">
        <div ref={content} className="cinema-panel ticket-print overflow-hidden">
          <div className="border-b border-line px-5 py-4 sm:px-8">
            <p className="flex items-center gap-2 text-sm font-bold"><Ticket size={19} className="text-primary" /> BookYourSeat</p>
          </div>
          <div className="grid sm:grid-cols-[1fr_auto]">
            <div className="p-5 sm:p-8">
              <p className="cinema-kicker">{ticket.demo ? 'Demo ticket' : statuses[ticket.status]}</p>
              <h1 className="display-type mb-5 mt-2 text-5xl leading-none sm:text-6xl">{ticket.movieName}</h1>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div><dt className="text-muted">Show date</dt><dd>{formatDate(ticket.date)}</dd></div>
                <div><dt className="text-muted">Showtime</dt><dd>{formatTime(ticket.time)} UTC</dd></div>
                <div><dt className="text-muted">Seat</dt><dd className="capitalize">{ticket.seatNumber} · {ticket.seatCategory}</dd></div>
                <div><dt className="text-muted">Screen</dt><dd>{ticket.hallNumber}</dd></div>
              </dl>
            </div>
            <div className="grid place-content-center gap-3 border-t border-dashed border-line p-5 text-center sm:border-l sm:border-t-0">
              {ticket.status === 'VALID' && <QRCode Id={ticket.ticketId} />}
              <p className="max-w-[200px] break-all text-xs text-muted">{ticket.ticketId}</p>
              {ticket.demo && <p className="text-xs text-primary">Sample only · No admission</p>}
            </div>
          </div>
        </div>
        {ticket.status === 'VALID' && <button className="cinema-button cinema-button-outline mt-4 print:hidden" onClick={() => print()}><Printer size={17} /> Print ticket</button>}
      </div>
    </main>
  );
}
