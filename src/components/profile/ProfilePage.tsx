'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Film, UserRound } from 'lucide-react';
import { isDemoAccount } from '@/lib/demo';
import type { userDetails as UserDetails } from '@/types/user';
import BookingsTab from './BookingsTab';

export default function ProfilePage({ userDetails }: { userDetails: UserDetails }) {
  const [tab, setTab] = useState<'bookings' | 'profile'>('bookings');
  const demo = isDemoAccount(userDetails.email);
  return (
    <main className="cinema-wrap min-h-[65vh] py-10 sm:py-14">
      <h1 className="display-type text-6xl leading-none">My account</h1>
      <p className="mt-3 text-muted">{demo ? 'Demo visitor' : userDetails.fullName}</p>
      <div className="my-6 flex gap-2" aria-label="Account sections">
        <button type="button" className="cinema-option" aria-pressed={tab === 'bookings'} onClick={() => setTab('bookings')}>My bookings</button>
        <button type="button" className="cinema-option" aria-pressed={tab === 'profile'} onClick={() => setTab('profile')}>Profile</button>
      </div>
      {tab === 'bookings' ? <BookingsTab bookings={userDetails.bookings} /> : (
        <section className="cinema-panel max-w-xl p-5 sm:p-7">
          <h2 className="display-type flex items-center gap-2 text-3xl"><UserRound size={21} className="text-primary" /> Profile details</h2>
          <dl className="my-5 grid grid-cols-[80px_1fr] gap-4 border-y border-line py-5 text-sm">
            <dt className="text-muted">Name</dt><dd>{userDetails.fullName}</dd>
            {!demo && <><dt className="text-muted">Email</dt><dd className="break-all">{userDetails.email}</dd><dt className="text-muted">Phone</dt><dd>{userDetails.contactNumber || '—'}</dd></>}
          </dl>
          <Link href="/home#movies" className="inline-flex items-center gap-2 text-sm font-bold text-primary"><Film size={16} /> Browse movies <ArrowUpRight size={16} /></Link>
        </section>
      )}
    </main>
  );
}
