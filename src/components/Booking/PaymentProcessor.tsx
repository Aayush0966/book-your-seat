'use client'

import { PaymentMethod } from '@/types/movie';
import axios from 'axios';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

const NAMES: Record<string, string> = { ESEWA: 'eSewa', KHALTI: 'Khalti' };

const PaymentProcessor = ({ paymentMethod }: { paymentMethod: PaymentMethod }) => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<'working' | 'done' | 'failed'>('working');
  const [error, setError] = useState('');
  const started = useRef(false);
  const name = NAMES[paymentMethod] ?? paymentMethod;

  useEffect(() => {
    // Confirm once, even if React runs effects twice in development.
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const paymentData =
          paymentMethod === 'ESEWA'
            ? { data: searchParams.get('data'), paymentMethod }
            : { data: { pidx: searchParams.get('pidx'), purchaseOrderId: searchParams.get('purchase_order_id') }, paymentMethod };
        const result = await axios.post('/api/payment', paymentData);
        if (result.data?.url) {
          // The API answers with an absolute URL; stay on this site's origin.
          const url = new URL(result.data.url, window.location.origin);
          router.replace(url.pathname);
        } else setState('done');
      } catch (err) {
        const message = axios.isAxiosError(err) ? err.response?.data?.error : null;
        setError(message || 'We could not confirm this payment.');
        setState('failed');
      }
    })();
  }, [paymentMethod, router, searchParams]);

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-[#0c0708] px-4 pb-16 pt-28 text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.16),transparent_65%)]" />
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur" role="status" aria-live="polite">
        {state === 'working' && (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
            <h1 className="mt-5 text-2xl font-bold">Confirming your {name} payment</h1>
            <p className="mt-2 text-white/60">This takes a few seconds. Please keep this page open.</p>
          </>
        )}
        {state === 'done' && (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
            <h1 className="mt-5 text-2xl font-bold">Payment received</h1>
            <p className="mt-2 text-white/60">Your seats are booked. Your tickets are in your account.</p>
            <Link href="/profile" className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold shadow-lg shadow-primary/30 transition hover:bg-dark-primary">
              See my bookings
            </Link>
          </>
        )}
        {state === 'failed' && (
          <>
            <XCircle className="mx-auto h-12 w-12 text-primary" />
            <h1 className="mt-5 text-2xl font-bold">Payment not confirmed</h1>
            <p className="mt-2 text-white/60">{error} If money left your account, it will be refunded by {name}.</p>
            <div className="mt-6 flex justify-center gap-2.5">
              <Link href="/home" className="rounded-full bg-primary px-5 py-3 text-sm font-semibold shadow-lg shadow-primary/30 transition hover:bg-dark-primary">
                Back to movies
              </Link>
              <Link href="/profile" className="rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold transition hover:bg-white/10">
                My bookings
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentProcessor;
