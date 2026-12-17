import Link from 'next/link';
import { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'FAQs - Book Your Seat',
  description: 'Answers to common questions about booking, paying and tickets on Book Your Seat.',
};

const FAQS: { q: string; a: React.ReactNode }[] = [
  {
    q: 'Do I need an account to book?',
    a: (
      <>
        You can browse films and showtimes without one. Choosing seats needs an account: sign up, or use the demo account on the{' '}
        <Link href="/auth" className="font-medium text-primary hover:underline">sign-in page</Link>. Whatever you had picked is kept while you sign in.
      </>
    ),
  },
  {
    q: 'Will I be charged?',
    a: 'No. eSewa and Khalti both run in test mode on this demo, so no real money moves. Use the test wallet details from the provider’s page.',
  },
  {
    q: 'How long are my seats held?',
    a: 'Your seats are held for 30 minutes from the moment you press Pay, while you finish on eSewa or Khalti. If the payment isn’t completed in that time, the booking is cancelled and the seats are released.',
  },
  {
    q: 'What do the seat tiers mean?',
    a: (
      <>
        Every hall has Platinum, Gold and Silver seats. Prices depend on the tier and the format (Standard, 3D or IMAX) and are listed on the{' '}
        <Link href="/ticket-rate" className="font-medium text-primary hover:underline">ticket rates</Link> page. The price you see on the seat map is the price you pay.
      </>
    ),
  },
  {
    q: 'Can I use a coupon?',
    a: 'Yes. Enter it on the payment step. The demo coupon WELCOME10 takes 10% off.',
  },
  {
    q: 'Where are my tickets?',
    a: (
      <>
        After paying you get a QR ticket you can download. Every booking is also listed under{' '}
        <Link href="/profile" className="font-medium text-primary hover:underline">My bookings</Link>.
      </>
    ),
  },
  {
    q: 'Can I cancel or get a refund?',
    a: 'Not online yet. As this is a demo with test payments, there is nothing to refund.',
  },
  {
    q: 'How do I get in touch?',
    a: (
      <>
        Use the <Link href="/contact" className="font-medium text-primary hover:underline">contact form</Link> or email{' '}
        <a href={`mailto:${SITE.email}`} className="font-medium text-primary hover:underline">{SITE.email}</a>.
      </>
    ),
  },
];

export default function FaqsPage() {
  return (
    <InfoPage current="/faqs" eyebrow="Help" title="Frequently asked questions">
      <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
        {FAQS.map(({ q, a }) => (
          <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">
              {q}
              <span aria-hidden className="text-xl leading-none text-white/40 transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-white/70">{a}</p>
          </details>
        ))}
      </div>
    </InfoPage>
  );
}
