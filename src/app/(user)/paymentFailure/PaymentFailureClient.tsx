'use client'
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { XCircle } from 'lucide-react';

/** Where eSewa/Khalti send you when a payment is cancelled or declined. */
const PaymentFailureClient = () => {
  const router = useRouter();
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-[#0c0708] px-4 pb-16 pt-28 text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.16),transparent_65%)]" />
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur">
        <XCircle className="mx-auto h-12 w-12 text-primary" />
        <h1 className="mt-5 text-2xl font-bold">Payment didn&apos;t go through</h1>
        <p className="mt-2 text-white/60">
          The payment was cancelled or declined, so no seats were booked and no money was taken. Unpaid holds are released after 30 minutes.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <button
            onClick={() => router.back()}
            className="rounded-full bg-primary px-5 py-3 text-sm font-semibold shadow-lg shadow-primary/30 transition hover:bg-dark-primary"
          >
            Try again
          </button>
          <Link href="/home" className="rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold transition hover:bg-white/10">
            Back to movies
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PaymentFailureClient;
