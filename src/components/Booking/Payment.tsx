import React, { useState, useEffect } from 'react';
import { useBooking } from "@/context/bookingContext";
import { 
  Clock, 
  CalendarDays, 
  ChevronLeft, 
  Lock, 
  Shield, 
  CheckCircle,
  RefreshCw,
  Tag,
  Timer,
  X
} from "lucide-react";
import { formatCurrency, getScreenTypeDisplayName } from "@/lib/utils";
import { BookingRequest, MovieWithShows } from "@/types/movie";
import { formatCinemaDate, formatCinemaTime } from "@/lib/cinemaTime";
import { pricesForShow, seatPrice, TIER_LABEL } from "@/lib/pricing";
import axios from 'axios';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import BookingSteps from './BookingSteps';

const Payment = ({ movie }: { movie: MovieWithShows }) => {
  const { selectedShow, selectedSeats, setStep, selectedDate, clearDraft } = useBooking();
  const [selectedMethod, setSelectedMethod] = useState<'ESEWA' | 'KHALTI' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [couponCode, setCouponCode] = useState<string>('');
  const [discount, setDiscount] = useState<number>(0);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState('');
  const [bookingError, setBookingError] = useState('');

  const seatPrices = pricesForShow(selectedShow);
  const originalAmount = selectedSeats.reduce((t, seat) => t + seatPrice(seat, seatPrices), 0);
  const totalAmount = originalAmount - discount;
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleCouponApply = async () => {
    const code = couponCode.trim();
    if (!code) {
      setCouponError('Enter a coupon code first.');
      return;
    }

    setIsApplyingCoupon(true);
    setCouponError('');
    try {
      const response = await axios.get(`/api/coupons/validate?code=${encodeURIComponent(code)}`);
      const percent = Number(response.data?.discount);
      if (!Number.isFinite(percent) || percent <= 0) throw new Error('bad response');
      setDiscount(Math.floor(originalAmount * (percent / 100)));
      setAppliedCoupon(code.toUpperCase());
      toast.success(`Coupon applied: ${percent}% off`);
    } catch (error) {
      // Shown under the field, where you're looking, not only as a toast.
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      const serverMessage = axios.isAxiosError(error) ? error.response?.data?.error : undefined;
      setCouponError(
        status === 404
          ? serverMessage === 'Coupon has expired'
            ? `${code.toUpperCase()} has expired.`
            : `${code.toUpperCase()} isn't a valid coupon code.`
          : status === 401
            ? 'Your session has ended. Sign in again to use a coupon.'
            : 'We couldn’t check that coupon right now. Please try again.',
      );
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setDiscount(0);
    setAppliedCoupon(null);
    setCouponCode('');
    toast.success("Coupon removed");
  };

  const handleBooking = async () => {
    if (!selectedMethod) return;
    
    setIsProcessing(true);
    try {
      setBookingError('');
      const seatsWithPrices = selectedSeats.map((seat) => ({ seat, price: seatPrice(seat, seatPrices) }));

      const bookingDetails: BookingRequest = {
        showId: selectedShow!.id,
        selectedTime: selectedShow?.showTime!,
        seatsBooked: seatsWithPrices,
        showDate: Math.floor(selectedDate!.getTime() / 1000),
        bookingDate: Math.floor(Date.now() / 1000),
        totalPrice: totalAmount,
        paymentMethod: selectedMethod,
        couponCode: appliedCoupon || undefined,
        discount: discount || undefined
      };

      const response = await axios.post('/api/booking', bookingDetails);
      if (response.status === 200 && response.data.paymentUrl) {
        clearDraft();
        window.location.href = response.data.paymentUrl;
        return; // keep the button busy while the provider's page loads
      }
      setBookingError('We couldn’t start the payment. Please try again.');
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.error : null;
      setBookingError(message || 'We couldn’t start the payment. Please try again.');
    }
    setIsProcessing(false);
  };

  if (!mounted) return null;

  const methods = [
    { id: 'ESEWA' as const, name: 'eSewa', logo: '/esewa.png', note: 'Wallet, bank or card' },
    { id: 'KHALTI' as const, name: 'Khalti', logo: '/khalti.png', note: 'Wallet, bank or card' },
  ];
  const tierTone: Record<string, string> = { gold: '#e7b56f', platinum: '#94affb', silver: '#b9bacb' };

  return (
    <div className="mx-auto w-full max-w-6xl">
      <BookingSteps current={2} onStep={(i) => setStep(i === 0 ? 'DateBook' : 'SeatBook')} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:gap-8">
        <div className="min-w-0 space-y-5">
          <section className="rounded-3xl border border-white/10 bg-[#15151b]/90 p-5 backdrop-blur sm:p-7">
            <h1 className="text-xl font-bold">How would you like to pay?</h1>
            <p className="mt-1 text-sm text-white/55">You&apos;ll finish paying on the provider&apos;s page, then come straight back here.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
              {methods.map((m) => {
                const active = selectedMethod === m.id;
                return (
                  <button
                    key={m.id}
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedMethod(m.id)}
                    className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition ${
                      active ? 'border-primary bg-primary/10 ring-1 ring-primary' : 'border-white/10 bg-white/[0.04] hover:border-white/25'
                    }`}
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white">
                      <Image src={m.logo} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{m.name}</span>
                      <span className="block text-xs text-white/50">{m.note}</span>
                    </span>
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${active ? 'border-primary bg-primary' : 'border-white/25'}`}>
                      {active && <CheckCircle className="h-3.5 w-3.5 text-white" />}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-white/[0.03] p-3 text-xs leading-relaxed text-white/55">
              <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              We never see your wallet or card details. On this demo both providers run in test mode, so no real money moves.
            </p>
          </section>

          <section className="rounded-3xl border border-white/10 bg-[#15151b]/90 p-5 backdrop-blur sm:p-7">
            <h2 className="flex items-center gap-2 font-bold">
              <Tag className="h-4 w-4 text-primary" />
              Have a coupon?
            </h2>
            {appliedCoupon ? (
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200">
                <span>
                  <b className="font-semibold">{appliedCoupon.toUpperCase()}</b> applied · {formatCurrency(discount)} off
                </span>
                <button onClick={removeCoupon} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10" aria-label="Remove coupon">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <form
                className="mt-4 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCouponApply();
                }}
              >
                <input
                  type="text"
                  placeholder="e.g. WELCOME10"
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value);
                    if (couponError) setCouponError('');
                  }}
                  aria-label="Coupon code"
                  aria-invalid={!!couponError}
                  aria-describedby={couponError ? 'coupon-error' : undefined}
                  className="h-11 min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm uppercase aria-[invalid=true]:border-primary text-white outline-none transition placeholder:normal-case placeholder:text-white/30 focus:border-primary/70 focus:ring-4 focus:ring-primary/15"
                />
                <button
                  type="submit"
                  disabled={isApplyingCoupon || !couponCode.trim()}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-5 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-40"
                >
                  {isApplyingCoupon && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  Apply
                </button>
              </form>
            )}
            {couponError && (
              <p id="coupon-error" role="alert" className="mt-2 pl-4 text-sm text-[#ff8a7d]">
                {couponError}
              </p>
            )}
          </section>
        </div>

        <aside className="self-start rounded-3xl border border-white/10 bg-[#15151b]/95 p-5 backdrop-blur sm:p-6 lg:sticky lg:top-28">
          <div className="flex gap-4">
            {movie.posterUrl && (
              <div className="relative h-[104px] w-[72px] shrink-0 overflow-hidden rounded-lg">
                <Image src={movie.posterUrl} alt="" fill sizes="72px" className="object-cover" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-xl font-bold leading-tight">{movie?.title}</h2>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-white/60">
                <CalendarDays className="h-3.5 w-3.5" />
                {selectedDate && formatCinemaDate(Math.floor(selectedDate.getTime() / 1000), { withYear: true })}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-white/60">
                <Clock className="h-3.5 w-3.5" />
                {selectedShow && `${formatCinemaTime(selectedShow.showTime)} · Hall ${selectedShow.screen?.screenNumber ?? ''}`}
              </p>
              {selectedShow?.screen?.type && (
                <span className="mt-2 inline-block rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-white/80">
                  {getScreenTypeDisplayName(selectedShow.screen.type)}
                </span>
              )}
            </div>
          </div>

          <ul className="mt-5 space-y-2 border-t border-white/10 pt-5 text-sm">
            {selectedSeats.map((seat) => {
              const [category, seatNumber] = seat.split('/');
              const price = seatPrice(seat, seatPrices);
              return (
                <li key={seat} className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <i className="h-2.5 w-2.5 rounded-sm" style={{ background: tierTone[category] }} />
                    {`Seat ${seatNumber.replace('-', '')}`}
                    <span className="text-white/45">{TIER_LABEL[category as keyof typeof TIER_LABEL] ?? category}</span>
                  </span>
                  {formatCurrency(price)}
                </li>
              );
            })}
          </ul>

          <div className="mt-4 space-y-2 border-t border-dashed border-white/20 pt-4 text-sm">
            <div className="flex justify-between text-white/60">
              <span>{`Tickets (${selectedSeats.length})`}</span>
              {formatCurrency(originalAmount)}
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-300">
                <span>{`Coupon ${appliedCoupon ?? ''}`}</span>−{formatCurrency(discount)}
              </div>
            )}
            <div className="flex justify-between text-white/60">
              <span>Booking fee</span>
              {formatCurrency(0)}
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span>
                Total
                <span className="block text-xs text-white/45">Includes all taxes</span>
              </span>
              <b className="text-2xl tracking-tight">{formatCurrency(totalAmount)}</b>
            </div>
          </div>

          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-white/[0.03] p-3 text-xs leading-relaxed text-white/55">
            <Timer className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            When you press Pay, these seats are held for you for 30 minutes while you finish on the provider&apos;s page.
          </p>

          {bookingError && (
            <p id="booking-error" role="alert" className="mt-4 rounded-2xl border border-primary/30 bg-primary/10 p-3 text-sm text-[#ffb3aa]">
              {bookingError}
            </p>
          )}

          <button
            onClick={() => handleBooking()}
            disabled={!selectedMethod || isProcessing}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 font-semibold text-white shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 hover:bg-dark-primary disabled:translate-y-0 disabled:opacity-40"
          >
            {isProcessing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {isProcessing ? 'Opening payment…' : selectedMethod ? `Pay ${formatCurrency(totalAmount)} with ${selectedMethod === 'ESEWA' ? 'eSewa' : 'Khalti'}` : 'Choose how to pay'}
          </button>
          <button
            onClick={() => setStep('SeatBook')}
            disabled={isProcessing}
            className="mt-2 flex w-full items-center justify-center gap-1 rounded-full py-2.5 text-sm text-white/55 transition hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
            Change seats
          </button>
        </aside>
      </div>
    </div>
  );
};

export default Payment;