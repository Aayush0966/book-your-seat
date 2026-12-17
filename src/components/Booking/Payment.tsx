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
  X
} from "lucide-react";
import { formatCurrency, formatTime, getTotalPrice } from "@/lib/utils";
import { BookingRequest, Coupon, MovieWithShows, Price } from "@/types/movie";
import axios from 'axios';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import BookingSteps from './BookingSteps';

const Payment = ({ movie }: { movie: MovieWithShows }) => {
  const { selectedShow, selectedSeats, setStep, selectedDate } = useBooking();
  const [selectedMethod, setSelectedMethod] = useState<'ESEWA' | 'KHALTI' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [couponCode, setCouponCode] = useState<string>('');
  const [discount, setDiscount] = useState<number>(0);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  
  const seatPrices = Array.isArray(selectedShow?.pricing) 
    ? (selectedShow.pricing as Price[]).find((price: Price) => price.screenId === selectedShow.screenId)?.prices 
    : null;
  const originalAmount = seatPrices ? getTotalPrice(selectedSeats, seatPrices) : 0;
  const totalAmount = originalAmount - discount;
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleCouponApply = async () => {
    if (!couponCode.trim()) {
      toast.error("Please enter a coupon code");
      return;
    }

    setIsApplyingCoupon(true);
    try {
      const response = await axios.get(`/api/coupons/validate?code=${encodeURIComponent(couponCode.trim())}`)
      if (response.status == 200) {
        const discount  = response.data.discount;
        const discountAmount = Math.floor(originalAmount * (discount / 100));
        setDiscount(discountAmount)
        setAppliedCoupon(couponCode)
        toast.success("Coupon applied!");
      } else {
        toast.error("Invalid coupon code. Please try again.");
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
      toast.error(error.response?.data.error || "Error validating coupon. Please try again.");
      } else {
      toast.error("Internal Server Error. Please try again later.");
      }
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
      const seatsWithPrices = selectedSeats.map((seat) => {
        const [category, seatNumber] = seat.split('/');
        const seatPrice = seatPrices && seatPrices[category as keyof typeof seatPrices] || 0;
        return { seat, price: seatPrice };
      });
      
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
      if (response.status === 200) {
        window.location.href = response.data.paymentUrl;
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast.error(error.response?.data.error || "Error processing payment");
      } else {
        toast.error("Internal Server Error. Please try again later.");
      }
    } finally {
      setIsProcessing(false);
    }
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
                  onChange={(e) => setCouponCode(e.target.value)}
                  aria-label="Coupon code"
                  className="h-11 min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm uppercase text-white outline-none transition placeholder:normal-case placeholder:text-white/30 focus:border-primary/70 focus:ring-4 focus:ring-primary/15"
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
                {selectedDate?.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-white/60">
                <Clock className="h-3.5 w-3.5" />
                {selectedShow && formatTime(selectedShow.showTime)} · Hall {selectedShow?.screen?.screenNumber ?? ''}
              </p>
            </div>
          </div>

          <ul className="mt-5 space-y-2 border-t border-white/10 pt-5 text-sm">
            {selectedSeats.map((seat) => {
              const [category, seatNumber] = seat.split('/');
              const price = (seatPrices && seatPrices[category as keyof typeof seatPrices]) || 0;
              return (
                <li key={seat} className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <i className="h-2.5 w-2.5 rounded-sm" style={{ background: tierTone[category] }} />
                    Seat {seatNumber.replace('-', '')}
                    <span className="capitalize text-white/45">{category}</span>
                  </span>
                  {formatCurrency(price)}
                </li>
              );
            })}
          </ul>

          <div className="mt-4 space-y-2 border-t border-dashed border-white/20 pt-4 text-sm">
            {discount > 0 && (
              <>
                <div className="flex justify-between text-white/60">
                  <span>Subtotal</span>
                  {formatCurrency(originalAmount)}
                </div>
                <div className="flex justify-between text-emerald-300">
                  <span>Discount</span>−{formatCurrency(discount)}
                </div>
              </>
            )}
            <div className="flex items-baseline justify-between">
              <span>Total</span>
              <b className="text-2xl tracking-tight">{formatCurrency(totalAmount)}</b>
            </div>
          </div>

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