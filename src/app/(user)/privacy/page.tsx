import { Metadata } from 'next';
import InfoPage, { InfoSection } from '@/components/InfoPage';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy Policy - Book Your Seat',
  description: 'What Book Your Seat stores about you, and why.',
};

export default function PrivacyPage() {
  return (
    <InfoPage current="/privacy" eyebrow="Legal" title="Privacy Policy" updated="18 December 2026">
      <InfoSection title="What we store">
        <ul className="list-disc space-y-1 pl-5">
          <li>Your account: name, email, phone number and a hashed password (never the password itself).</li>
          <li>Your bookings: film, showtime, seats, price and payment reference.</li>
          <li>Messages you send through the contact form.</li>
        </ul>
      </InfoSection>
      <InfoSection title="What we don't see">
        <p>
          Payments happen on eSewa&apos;s or Khalti&apos;s own pages. We never see your wallet PIN, card or bank details, and on this demo
          both run in test mode.
        </p>
      </InfoSection>
      <InfoSection title="Emails">
        <p>
          While this is a demo, emails the site generates (welcome emails, password reset codes) are sent to the site owner&apos;s inbox
          rather than to you, so we never email anyone who signed up with someone else&apos;s address.
        </p>
      </InfoSection>
      <InfoSection id="cookies" title="Cookies and local storage">
        <p>We only use what the site needs to work:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>A sign-in cookie that keeps you logged in.</li>
          <li>Your watchlist, saved in your own browser&apos;s local storage. It never leaves your device.</li>
        </ul>
        <p>
          Visits are counted with Vercel Web Analytics, which doesn&apos;t use cookies or track you across sites. There are no advertising
          or third-party tracking cookies, so there is nothing to opt out of.
        </p>
      </InfoSection>
      <InfoSection title="Deleting your data">
        <p>
          Email <a href={`mailto:${SITE.email}`} className="font-medium text-primary hover:underline">{SITE.email}</a> from the address on your
          account and your account and bookings will be deleted.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
