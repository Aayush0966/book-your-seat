import { Metadata } from 'next';
import InfoPage, { InfoSection } from '@/components/InfoPage';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Accessibility - Book Your Seat',
  description: 'How Book Your Seat supports keyboard, screen reader and reduced-motion users.',
};

export default function AccessibilityPage() {
  return (
    <InfoPage current="/accessibility" eyebrow="Accessibility" title="Booking should work for everyone">
      <InfoSection title="What we aim for">
        <p>We aim to meet WCAG 2.2 level AA across the booking flow.</p>
      </InfoSection>
      <InfoSection title="What works today">
        <ul className="list-disc space-y-1 pl-5">
          <li>The seat map is keyboard friendly: Tab into it and use the arrow keys to move between free seats, Enter or Space to pick one.</li>
          <li>Every seat has a label with its row, number, tier and price for screen readers.</li>
          <li>The 3D view from a seat is optional. Everything it shows is also in the seat map and the seat&apos;s view score.</li>
          <li>Animations are toned down when your device asks for reduced motion.</li>
        </ul>
      </InfoSection>
      <InfoSection title="Known gaps">
        <p>The 3D hall preview can&apos;t be explored with a screen reader. Use the seat map instead; it has the same information.</p>
      </InfoSection>
      <InfoSection title="Found a problem?">
        <p>
          Email <a href={`mailto:${SITE.email}`} className="font-medium text-primary hover:underline">{SITE.email}</a> with the page and what
          went wrong. Accessibility reports are fixed first.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
