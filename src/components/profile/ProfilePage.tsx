'use client'
import { FC, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { ArrowRight, CalendarDays, Clock, Film, LogOut, Mail, Phone, Sparkles, Ticket, UserRound } from 'lucide-react';
import type { userDetails } from '@/types/user';
import { cn } from '@/lib/utils';
import { isDemoEmail } from '@/lib/demo';
import { nowSec } from '@/lib/cinemaTime';
import BookingsTab from './BookingsTab';
import { formatShowDate, formatShowTime, isUpcoming, npr, seatLabels, showStart } from './bookingInfo';

type Tab = 'upcoming' | 'past' | 'account';

const secondary =
  'mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/10';

const ProfilePage: FC<{ userDetails: userDetails }> = ({ userDetails }) => {
  const demo = isDemoEmail(userDetails.email);

  const { upcoming, past, tickets, spent } = useMemo(() => {
    const now = nowSec() * 1000;
    const sorted = [...userDetails.bookings].sort((a, b) => showStart(b).getTime() - showStart(a).getTime());
    const live = sorted.filter((b) => b.bookingStatus !== 'CANCELLED');
    return {
      upcoming: sorted.filter((b) => isUpcoming(b, now)).reverse(),
      past: sorted.filter((b) => !isUpcoming(b, now)),
      tickets: live.reduce((n, b) => n + b.seatsCount, 0),
      spent: live.filter((b) => b.bookingStatus === 'CONFIRMED').reduce((n, b) => n + b.totalPrice, 0),
    };
  }, [userDetails.bookings]);

  const [tab, setTab] = useState<Tab>(upcoming.length || !past.length ? 'upcoming' : 'past');
  const next = upcoming[0];
  const initials = userDetails.fullName
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const memberSince = userDetails.createdAt
    ? new Date(userDetails.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : null;

  const stats = [
    { label: 'Bookings', value: userDetails.bookings.length },
    { label: 'Tickets', value: tickets },
    { label: 'Coming up', value: upcoming.length },
    { label: 'Spent', value: npr(spent) },
  ];

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'upcoming', label: 'Upcoming', count: upcoming.length },
    { id: 'past', label: 'Past', count: past.length },
    { id: 'account', label: 'Account' },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0c0708] pb-20 pt-24 text-white md:pt-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.16),transparent_65%)]" />
      <div className="relative mx-auto max-w-6xl px-4 md:px-8">
        {/* Header */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-4 md:gap-6">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-[#7a1d14] text-xl font-black shadow-lg shadow-primary/30 md:h-24 md:w-24 md:text-3xl">
              {initials || <UserRound />}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">My account</p>
              <h1 className="truncate text-3xl font-black tracking-tight md:text-5xl">{userDetails.fullName}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/55">
                <span className="truncate">{userDetails.email}</span>
                {memberSince && <span>{`Member since ${memberSince}`}</span>}
                {demo && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                    <Sparkles className="h-3 w-3" />
                    Demo account
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex gap-2.5">
            <Link
              href="/home#movies"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold shadow-lg shadow-primary/25 transition hover:-translate-y-0.5 hover:bg-dark-primary"
            >
              <Ticket className="h-4 w-4" />
              Book a movie
            </Link>
            <button
              onClick={() => signOut({ callbackUrl: '/home' })}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>

        {/* Stats */}
        <dl className="mt-8 grid grid-cols-2 gap-3 md:mt-10 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 md:p-5">
              <dt className="text-xs font-medium uppercase tracking-wider text-white/45">{s.label}</dt>
              <dd className="mt-1 text-2xl font-black tracking-tight md:text-3xl">{s.value}</dd>
            </div>
          ))}
        </dl>

        {/* Next show */}
        {next && (
          <Link
            href={`/booking/${next.id}`}
            className="group relative mt-6 block overflow-hidden rounded-3xl border border-white/10 md:mt-8"
            aria-label={`Your next show: ${next.show?.movie?.title}`}
          >
            {next.show?.movie?.backdropUrl && (
              <Image src={next.show.movie.backdropUrl} alt="" fill sizes="(min-width: 1152px) 1152px, 100vw" className="object-cover transition duration-700 group-hover:scale-[1.03]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0c0708] via-[#0c0708]/85 to-[#0c0708]/30" />
            <div className="relative flex flex-col gap-5 p-6 md:flex-row md:items-end md:justify-between md:p-8">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 backdrop-blur">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                  Your next show
                </span>
                <h2 className="mt-3 text-3xl font-black tracking-tight md:text-4xl">{next.show?.movie?.title}</h2>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-white/75">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4" />
                    {formatShowDate(showStart(next))}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    {formatShowTime(showStart(next))}
                  </span>
                  <span>Seats {seatLabels(next).join(', ')}</span>
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition group-hover:bg-white/90">
                View tickets
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        )}

        {/* Tabs */}
        <div role="tablist" aria-label="Your bookings" className="mb-6 mt-10 flex w-fit gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition',
                tab === t.id ? 'bg-white/10 text-white shadow-[0_1px_6px_#0006]' : 'text-white/55 hover:text-white',
              )}
            >
              {t.label}
              {t.count !== undefined && <span className="rounded-full bg-white/10 px-1.5 text-[11px] text-white/70">{t.count}</span>}
            </button>
          ))}
        </div>

        {tab === 'upcoming' && <BookingsTab bookings={upcoming} empty="No upcoming shows" />}
        {tab === 'past' && <BookingsTab bookings={past} empty="No past bookings yet" />}
        {tab === 'account' && (
          <section className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <h2 className="text-lg font-bold">Your details</h2>
              <dl className="mt-4 divide-y divide-white/5 text-sm">
                {[
                  { icon: UserRound, label: 'Name', value: userDetails.fullName },
                  { icon: Mail, label: 'Email', value: userDetails.email },
                  { icon: Phone, label: 'Phone', value: userDetails.contactNumber ? String(userDetails.contactNumber) : 'Not added' },
                  { icon: CalendarDays, label: 'Member since', value: memberSince ?? '—' },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-3 py-3">
                    <Icon className="h-4 w-4 shrink-0 text-white/40" />
                    <dt className="w-28 shrink-0 text-white/55">{label}</dt>
                    <dd className="min-w-0 break-all font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <h2 className="text-lg font-bold">{demo ? 'About the demo account' : 'Password & security'}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                {demo
                  ? 'Everyone trying the site shares this account, so its details and password stay fixed. Bookings use eSewa and Khalti test mode. Create your own account to keep your tickets private.'
                  : 'Forgot your password or want a new one? We will email you a 6-digit code to set it.'}
              </p>
              {demo ? (
                <button onClick={() => signOut({ callbackUrl: '/auth?mode=signup' })} className={secondary}>
                  <Film className="h-4 w-4" />
                  Create your own account
                </button>
              ) : (
                <Link href="/auth/forgot-password" className={secondary}>
                  <Mail className="h-4 w-4" />
                  Reset password
                </Link>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
