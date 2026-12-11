'use client';

import { useState } from 'react';
import { ArrowRight, Monitor } from 'lucide-react';
import Link from 'next/link';
import { formatCurrency, getScreenTypeDisplayName } from '@/lib/utils';
import type { Pricing, ScreenType } from '@/types/movie';

const pricing: Record<ScreenType, Pricing> = {
  STANDARD: { silver: 150, gold: 200, platinum: 300 },
  THREED: { silver: 250, gold: 300, platinum: 400 },
  IMAX: { silver: 300, gold: 400, platinum: 600 },
};
const areas = { silver: 'Rear rows', gold: 'Front rows', platinum: 'Middle rows' };
const seatTypes = ['silver', 'gold', 'platinum'] as const;

export default function TicketPricingPageClient() {
  const [format, setFormat] = useState<ScreenType>('STANDARD');
  return (
    <main className="cinema-wrap min-h-[65vh] py-10 sm:py-14">
      <h1 className="display-type text-6xl leading-none sm:text-7xl">Ticket prices</h1>
      <p className="mt-4 max-w-xl text-muted">Typical prices per seat, in Nepalese rupees. Your exact price appears on the seat map for your showtime.</p>
      <section aria-label="Prices by screen format" className="cinema-panel my-8 max-w-4xl p-5 sm:p-7">
        <fieldset>
          <legend className="mb-3 flex items-center gap-2 text-sm font-bold"><Monitor size={17} className="text-primary" /> Screen format</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(pricing) as ScreenType[]).map((type) => (
              <button key={type} type="button" aria-pressed={format === type} className="cinema-option min-w-[78px]" onClick={() => setFormat(type)}>{getScreenTypeDisplayName(type)}</button>
            ))}
          </div>
        </fieldset>
        <table className="mt-6 w-full text-left text-sm">
          <caption className="sr-only">{getScreenTypeDisplayName(format)} prices</caption>
          <thead className="border-b border-line text-muted"><tr><th scope="col" className="py-3">Seat</th><th scope="col">Location</th><th scope="col" className="text-right">Price</th></tr></thead>
          <tbody className="divide-y divide-line">
            {seatTypes.map((type) => <tr key={type}><th scope="row" className="py-4 capitalize">{type}</th><td className="text-muted">{areas[type]}</td><td className="text-right font-bold">{formatCurrency(pricing[format][type])}</td></tr>)}
          </tbody>
        </table>
        <Link href="/home#movies" className="cinema-button cinema-button-primary mt-5">Browse movies <ArrowRight size={17} /></Link>
      </section>
    </main>
  );
}
