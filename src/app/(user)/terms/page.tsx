import { Metadata } from 'next';
import InfoPage, { InfoSection } from '@/components/InfoPage';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Terms & Conditions - Book Your Seat',
  description: 'The terms for using the Book Your Seat demo.',
};

export default function TermsPage() {
  return (
    <InfoPage current="/terms" eyebrow="Legal" title="Terms & Conditions" updated="18 December 2026">
      <InfoSection title="1. What this site is">
        <p>
          Book Your Seat is a demonstration project. Bookings, tickets and payments work end to end, but they do not admit you to a real
          cinema, and payments are processed in eSewa and Khalti test mode only.
        </p>
      </InfoSection>
      <InfoSection title="2. Your account">
        <p>
          Give accurate details when you sign up and keep your password to yourself. The shared demo account is public: anyone can sign in
          to it, so don&apos;t store anything personal there.
        </p>
      </InfoSection>
      <InfoSection title="3. Bookings">
        <p>
          A booking holds your seats while you pay. Unpaid bookings are cancelled automatically and the seats released. Prices shown on the
          seat map and at checkout are the prices charged; there are no extra fees.
        </p>
      </InfoSection>
      <InfoSection title="4. Acceptable use">
        <p>Please don&apos;t try to disrupt the service, scrape it heavily, or book seats you don&apos;t intend to use to block others.</p>
      </InfoSection>
      <InfoSection title="5. Film information">
        <p>
          Film details and artwork come from TMDB and belong to their owners. This product uses the TMDB API but is not endorsed or
          certified by TMDB.
        </p>
      </InfoSection>
      <InfoSection title="6. No warranty">
        <p>The site is provided as is, without any guarantee that it will be available or free of errors.</p>
      </InfoSection>
      <InfoSection title="7. Contact">
        <p>
          Questions about these terms: <a href={`mailto:${SITE.email}`} className="font-medium text-primary hover:underline">{SITE.email}</a>.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
