'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function PaymentProcessor({ paymentMethod }: { paymentMethod: 'ESEWA' | 'KHALTI' }) {
  const search = useSearchParams();
  const router = useRouter();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const esewaData = search.get('data');
  const pidx = search.get('pidx');
  const purchaseOrderId = search.get('purchase_order_id');
  const status = search.get('status');

  useEffect(() => {
    const controller = new AbortController();
    if (paymentMethod === 'KHALTI' && status && status !== 'Completed') {
      router.replace('/paymentFailure');
      return;
    }

    async function verify() {
      try {
        const data = paymentMethod === 'ESEWA' ? esewaData : { pidx, purchaseOrderId };
        const response = await fetch('/api/payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data, paymentMethod }),
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not verify payment.');
        router.replace(result.url);
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not verify payment.');
      }
    }

    void verify();
    return () => controller.abort();
  }, [attempt, esewaData, paymentMethod, pidx, purchaseOrderId, router, status]);

  return (
    <main className="cinema-wrap grid min-h-[65vh] place-items-center py-10">
      <div className="cinema-panel w-full max-w-lg p-6 sm:p-8">
        <h1 className="display-type mb-3 text-5xl">{error ? 'Payment needs attention' : 'Verifying payment'}</h1>
        {error ? (
          <>
            <p role="alert" className="text-sm text-muted">{error}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button className="cinema-button cinema-button-primary" onClick={() => { setError(''); setAttempt(attempt + 1); }}>Retry verification</button>
              <Link href="/profile" className="cinema-button cinema-button-outline">My bookings</Link>
            </div>
          </>
        ) : (
          <p role="status" className="flex items-center gap-2 text-sm text-muted"><Loader2 size={18} className="animate-spin text-primary" /> Checking with {paymentMethod === 'ESEWA' ? 'eSewa' : 'Khalti'}…</p>
        )}
      </div>
    </main>
  );
}
