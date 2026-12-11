'use client';

import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { ArrowRight, Ticket } from 'lucide-react';

export default function DemoBanner() {
  const { status } = useSession();
  if (status !== 'unauthenticated') return null;

  return (
    <section className="cinema-wrap pb-14 sm:pb-20" aria-labelledby="demo-heading">
      <div className="cinema-panel flex flex-wrap items-center justify-between gap-5 p-5 sm:p-7">
        <div className="flex items-center gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Ticket size={22} /></span>
          <div>
            <h2 id="demo-heading" className="font-bold text-ink">Try a demo booking</h2>
            <p className="mt-1 text-sm text-muted">Choose seats, try a coupon and get a sample ticket for free.</p>
          </div>
        </div>
        <Link href="/auth#demo-login" className="cinema-button cinema-button-outline">Open the demo <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
}
