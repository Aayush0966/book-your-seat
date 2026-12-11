import { useState } from 'react';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { ArrowLeft, ArrowRight, FlaskConical, Loader2, Wallet } from 'lucide-react';
import { useBooking } from '@/context/bookingContext';
import { isDemoAccount } from '@/lib/demo';
import { screenPrices } from '@/lib/seating';
import { formatCurrency, formatDate, formatTime } from '@/lib/utils';
import type { MovieWithShows, PaymentMethod, SeatType } from '@/types/movie';

const methods = [
  { id: 'ESEWA', label: 'eSewa', logo: '/esewa.png' },
  { id: 'KHALTI', label: 'Khalti', logo: '/khalti.png' },
] as const;

export default function Payment({ movie }: { movie: MovieWithShows }) {
  const { selectedShow, selectedDate, selectedSeats, setStep } = useBooking();
  const { data: session, status } = useSession();
  const demo = isDemoAccount(session?.user?.email);
  const [method, setMethod] = useState<PaymentMethod>();
  const [code, setCode] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; discount: number }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'coupon' | 'checkout'>();
  const prices = selectedShow && screenPrices(selectedShow.pricing, selectedShow.screenId);
  const day = selectedDate ? selectedDate.getTime() / 1000 : 0;
  const paymentMethod = demo ? 'DEMO' : method;

  if (!selectedShow || !prices || !day || !selectedSeats.length) {
    return <div className="cinema-wrap py-12"><button className="cinema-button cinema-button-outline" onClick={() => setStep('DateBook')}>Choose a showtime</button></div>;
  }

  const seats = selectedSeats.map((seat) => {
    const [category, label] = seat.split('/');
    return { seat, category, label, price: prices[category as SeatType] };
  });
  const subtotal = seats.reduce((total, seat) => total + seat.price, 0);
  const discount = Math.floor(subtotal * ((coupon?.discount ?? 0) / 100));
  const total = subtotal - discount;

  async function applyCoupon(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!normalized || busy) return;
    setBusy('coupon');
    setError('');
    try {
      const response = await fetch(`/api/coupons/validate?code=${encodeURIComponent(normalized)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'This coupon could not be applied.');
      setCoupon({ code: normalized, discount: Number(data.discount) });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'This coupon could not be applied.');
    } finally {
      setBusy(undefined);
    }
  }

  async function checkout() {
    if (!paymentMethod || !selectedShow || busy) return;
    setBusy('checkout');
    setError('');
    try {
      const response = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          showId: selectedShow.id,
          showDate: day,
          seatsBooked: seats.map(({ seat }) => ({ seat })),
          paymentMethod,
          totalPrice: total,
          couponCode: coupon?.code,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Checkout could not start.');
      if (data.fields) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = data.paymentUrl;
        for (const [name, value] of Object.entries(data.fields)) {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = name;
          input.value = String(value);
          form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
      } else {
        window.location.assign(data.paymentUrl);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Checkout could not start.');
      setBusy(undefined);
    }
  }

  return (
    <div className="cinema-wrap py-8 sm:py-11">
      <button type="button" disabled={busy === 'checkout'} onClick={() => setStep('SeatBook')} className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} /> Back to seats</button>
      <h1 className="display-type my-7 text-6xl leading-none">Checkout</h1>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_390px] lg:gap-7">
        <section className="cinema-panel self-start p-5 sm:p-7" aria-labelledby="payment-heading">
          <h2 id="payment-heading" className="display-type flex items-center gap-3 text-3xl"><Wallet className="text-primary" size={24} /> Payment</h2>
          {demo ? (
            <div className="mt-5 flex gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
              <FlaskConical className="mt-1 shrink-0 text-primary" size={19} />
              <div><p className="font-bold">Demo checkout</p><p className="mt-1 text-sm text-muted">You’ll get a sample ticket. No payment will be collected.</p></div>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-3">
              {methods.map(({ id, label, logo }) => (
                <button type="button" key={id} aria-pressed={method === id} onClick={() => setMethod(id)} className="cinema-option flex min-h-14 items-center justify-center gap-2" disabled={!!busy}>
                  <Image src={logo} width={26} height={26} alt="" className="size-6 object-contain" /> {label}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={applyCoupon} className="mt-6 border-t border-line pt-5">
            <label htmlFor="coupon" className="text-sm font-bold">Coupon code</label>
            {demo && <p className="mt-1 text-xs text-muted">Try WELCOME10 for 10% off.</p>}
            <div className="mt-2 flex gap-2">
              <input id="coupon" className="cinema-field min-w-0" value={code} maxLength={20} onChange={(event) => setCode(event.target.value)} placeholder="Enter code" disabled={!!busy || !!coupon} />
              {coupon ? (
                <button type="button" className="cinema-button cinema-button-outline" disabled={!!busy} onClick={() => { setCoupon(undefined); setCode(''); setError(''); }}>Remove</button>
              ) : (
                <button className="cinema-button cinema-button-outline" disabled={!!busy || !code.trim()}>Apply</button>
              )}
            </div>
            {coupon && <p className="mt-2 text-sm text-primary" role="status">{coupon.code} applied</p>}
          </form>
          {error && <p className="mt-4 rounded-md border border-primary/35 bg-primary/5 p-3 text-sm text-primary" role="alert">{error}</p>}
        </section>
        <aside className="cinema-panel self-start p-5 sm:p-6">
          <h2 className="display-type text-3xl">Order summary</h2>
          <p className="mt-3 font-bold">{movie.title}</p>
          <p className="mt-1 text-sm text-muted">{formatDate(day)} · {formatTime(selectedShow.showTime)} UTC</p>
          <ul className="my-4 space-y-2 border-y border-line py-4 text-sm">
            {seats.map(({ seat, label, price, category }) => (
              <li key={seat} className="flex justify-between gap-3"><span>Seat {label} <span className="ml-1 capitalize text-muted">· {category}</span></span><span>{formatCurrency(price)}</span></li>
            ))}
            {coupon && <li className="flex justify-between gap-3 text-primary"><span>{coupon.code}</span><span>−{formatCurrency(discount)}</span></li>}
          </ul>
          <p className="mb-4 flex justify-between gap-3 font-bold"><span>{demo ? 'Sample total' : 'Total'}</span><span>{formatCurrency(total)}</span></p>
          <button type="button" disabled={!paymentMethod || !!busy || status !== 'authenticated'} onClick={checkout} className="cinema-button cinema-button-primary w-full justify-between">
            {busy === 'checkout' ? 'Opening checkout…' : demo ? 'Get demo tickets' : 'Continue to payment'}
            {busy === 'checkout' ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
          </button>
        </aside>
      </div>
    </div>
  );
}
