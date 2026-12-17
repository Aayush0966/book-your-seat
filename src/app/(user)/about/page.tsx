import Link from 'next/link';
import { Metadata } from 'next';
import InfoPage, { InfoSection } from '@/components/InfoPage';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About - Book Your Seat',
  description: 'What Book Your Seat is, who built it and how the demo works.',
};

export default function AboutPage() {
  return (
    <InfoPage
      current="/about"
      eyebrow="About"
      title="A cinema booking site, built end to end"
      intro={
        <p>
          Book Your Seat is a full-stack movie ticket booking project: browse films, pick a showtime, choose seats on a live map, check the
          view from any seat in 3D, and pay with eSewa or Khalti in test mode.
        </p>
      }
    >
      <InfoSection title="Is this a real cinema?">
        <p>
          No. It is a working demo built by Aayush, a developer based in {SITE.location}. The booking flow, seat map, payments and tickets are
          real code talking to a real database, but there is no physical theatre and payments run in the providers&apos; test mode, so no
          money ever moves.
        </p>
      </InfoSection>
      <InfoSection title="The halls">
        <p>The demo models three halls, each showing every film in one format:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Hall 1 · Standard, 100 seats</li>
          <li>Hall 2 · 3D, 80 seats</li>
          <li>Hall 3 · IMAX, 120 seats</li>
        </ul>
        <p>
          Choosing a format on a film&apos;s page picks the hall. Prices for each seat tier are on the{' '}
          <Link href="/ticket-rate" className="font-medium text-primary hover:underline">ticket rates</Link> page.
        </p>
      </InfoSection>
      <InfoSection title="Where the films come from">
        <p>
          Film titles, posters, cast and release dates come from TMDB. This product uses the TMDB API but is not endorsed or certified by
          TMDB.
        </p>
      </InfoSection>
      <InfoSection title="Built with">
        <p>Next.js, TypeScript, Prisma and PostgreSQL, NextAuth, Tailwind CSS and Three.js for the view-from-seat preview.</p>
        <p>
          The source is on{' '}
          <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">GitHub</a>.
          Questions or feedback: <a href={`mailto:${SITE.email}`} className="font-medium text-primary hover:underline">{SITE.email}</a>.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
