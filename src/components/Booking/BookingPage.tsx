'use client'
import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import axios from 'axios';
import { useReactToPrint } from 'react-to-print';
import { AlertTriangle, CalendarDays, Check, ChevronRight, Clock, Download, MapPin, Tag, Ticket, X } from 'lucide-react';
import { BookingDetails, BookingStatus } from '@/types/movie';
import { cn, formatDate, formatTime, isBookingExpired } from '@/lib/utils';
import QRCode from '../ui/QRCode';

const STATUS: Record<BookingStatus, { label: string; note: string; badge: string; icon: React.ElementType }> = {
  CONFIRMED: { label: 'Confirmed', note: 'Show this QR code at the counter. Please arrive 30 minutes early.', badge: 'border-emerald-400/30 bg-emerald-400/15 text-emerald-300', icon: Check },
  PENDING: { label: 'Awaiting payment', note: "We're waiting for your payment to be confirmed. Unpaid bookings are released after 30 minutes.", badge: 'border-amber-400/30 bg-amber-400/15 text-amber-300', icon: AlertTriangle },
  CANCELLED: { label: 'Cancelled', note: 'This booking was cancelled and its seats released. Contact us if you think this is a mistake.', badge: 'border-white/15 bg-white/10 text-white/70', icon: X },
};

const npr = (n: number) => `Rs. ${n.toLocaleString('en-US')}`;

const BookingPage = ({ bookingDetails }: { bookingDetails: BookingDetails }) => {
  const bookingRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<BookingStatus>(bookingDetails.bookingStatus || 'CONFIRMED');
  const [expiredNotice, setExpiredNotice] = useState(false);

  const subtotal = bookingDetails.tickets.reduce((sum, t) => sum + t.price, 0);
  const discount = Math.max(0, subtotal - bookingDetails.totalPrice);
  const discountPct = subtotal > 0 ? Math.round((discount / subtotal) * 100) : 0;

  // A pending booking older than 30 minutes is released: tidy it up and say so.
  useEffect(() => {
    if (!isBookingExpired(bookingDetails.bookingDate, bookingDetails.bookingStatus)) return;
    axios
      .post('/api/cleanup-expired-bookings')
      .then(() => {
        setStatus('CANCELLED');
        setExpiredNotice(true);
      })
      .catch((error) => console.error('Error checking expired bookings:', error));
  }, [bookingDetails.bookingDate, bookingDetails.bookingStatus]);

  const handleDownload = useReactToPrint({
    contentRef: bookingRef,
    documentTitle: `${bookingDetails.movieName} tickets`,
    pageStyle: `@page { size: A4; margin: 10mm; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: #0c0708; } }`,
  });

  const s = STATUS[status];
  const cancelled = status === 'CANCELLED';
  const facts = [
    { icon: CalendarDays, label: 'Date', value: formatDate(bookingDetails.showDate) },
    { icon: Clock, label: 'Time', value: formatTime(bookingDetails.time) },
    { icon: MapPin, label: 'Hall', value: `Hall ${bookingDetails.hallNumber}` },
    { icon: Ticket, label: 'Seats', value: bookingDetails.tickets.map((t) => t.seatNumber).join(', ') },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0c0708] px-4 pb-20 pt-28 text-white md:pt-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.14),transparent_65%)]" />
      <div className="relative mx-auto max-w-3xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/profile" className="text-sm text-white/55 transition hover:text-white">
            ← My bookings
          </Link>
          <button
            onClick={() => handleDownload()}
            disabled={cancelled}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>

        {expiredNotice && (
          <div className="mb-4 flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/10 p-4 text-sm print:hidden" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            This booking was cancelled because payment wasn&apos;t completed within 30 minutes.
          </div>
        )}

        <div ref={bookingRef} className={cn('overflow-hidden rounded-3xl border border-white/10 bg-[#15151b]', cancelled && 'opacity-80')}>
          {/* Film header */}
          <div className="relative">
            {bookingDetails.backdropUrl && <Image src={bookingDetails.backdropUrl} alt="" fill sizes="768px" className="object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-r from-[#15151b] via-[#15151b]/85 to-[#15151b]/40" />
            <div className="relative flex gap-5 p-6 md:p-8">
              {bookingDetails.posterUrl && (
                <div className="relative hidden h-36 w-24 shrink-0 overflow-hidden rounded-lg shadow-xl sm:block">
                  <Image src={bookingDetails.posterUrl} alt="" fill sizes="96px" className="object-cover" />
                </div>
              )}
              <div className="min-w-0 self-end">
                <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold', s.badge)}>
                  <s.icon className="h-3.5 w-3.5" />
                  {s.label}
                </span>
                <h1 className="mt-3 text-3xl font-black tracking-tight md:text-4xl">{bookingDetails.movieName}</h1>
                <p className="mt-1 text-sm text-white/55">Booking {bookingDetails.id}</p>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-px bg-white/5 md:grid-cols-4">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-[#15151b] p-5">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-white/45">
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </dt>
                <dd className="mt-1 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Perforation, like a paper ticket */}
          <div className="relative h-0 border-t border-dashed border-white/15">
            <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#0c0708]" />
            <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#0c0708]" />
          </div>

          <div className="grid gap-8 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:p-8">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-white/45">Tickets</h2>
              <ul className="mt-3 space-y-2">
                {bookingDetails.tickets.map((t) => (
                  <li key={t.ticketId}>
                    <Link
                      href={`/ticket/${t.ticketId}`}
                      className={cn('group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 transition hover:border-white/20 hover:bg-white/[0.06]', cancelled && 'pointer-events-none')}
                    >
                      <span>
                        <span className="font-semibold">Seat {t.seatNumber}</span>
                        <span className="ml-2 text-sm capitalize text-white/50">{t.seatCategory}</span>
                      </span>
                      <span className="flex items-center gap-1 text-sm font-semibold">
                        {npr(t.price)}
                        <ChevronRight className="h-4 w-4 text-white/35 transition group-hover:translate-x-0.5 group-hover:text-white" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-5 space-y-2 text-sm">
                <div className="flex justify-between text-white/60">
                  <span>Subtotal</span>
                  <span>{npr(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5" />
                      Discount{discountPct ? ` (${discountPct}%)` : ''}
                    </span>
                    <span>−{npr(discount)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between border-t border-white/10 pt-3">
                  <span className="font-semibold">{status === 'CONFIRMED' ? 'Paid' : 'Total'}</span>
                  <span className="text-2xl font-black tracking-tight">{npr(bookingDetails.totalPrice)}</span>
                </div>
              </div>
            </div>

            {!cancelled && (
              <div className="flex flex-col items-center gap-2 md:pt-8">
                <div className="rounded-2xl bg-white p-3">{bookingDetails.id && <QRCode Id={bookingDetails.id} />}</div>
                <p className="text-xs text-white/45">Scan at the counter</p>
              </div>
            )}
          </div>

          <p className="flex items-start gap-2 border-t border-white/5 bg-white/[0.02] px-6 py-4 text-sm text-white/60 md:px-8">
            <s.icon className="mt-0.5 h-4 w-4 shrink-0" />
            {s.note}
          </p>
        </div>
      </div>
    </div>
  );
};

export default BookingPage;
