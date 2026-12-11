import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PaymentProcessor from '@/components/Booking/PaymentProcessor';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Verify payment | BookYourSeat', robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ paymentMethod: string }> }) {
  const { paymentMethod } = await params;
  if (paymentMethod !== 'ESEWA' && paymentMethod !== 'KHALTI') notFound();
  return <PaymentProcessor paymentMethod={paymentMethod} />;
}
