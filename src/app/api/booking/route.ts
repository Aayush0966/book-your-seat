import { NextResponse } from 'next/server';
import { z } from 'zod';
import { bookShow } from '@/services/showServices';
import { getPaymentUrl } from '@/services/esewaService';
import { getKhaltiPaymentUrl } from '@/services/khaltiService';
import { cancelPendingBooking } from '@/database/shows/queries';
import prisma from '@/lib/prisma';

const requestSchema = z.object({
  showId: z.number().int().positive().max(2_147_483_647),
  showDate: z.number().int().positive().max(2_147_483_647),
  seatsBooked: z.array(z.object({ seat: z.string().max(24), price: z.number().optional() })).min(1).max(800),
  totalPrice: z.number().finite().nonnegative().optional(),
  paymentMethod: z.enum(['ESEWA', 'KHALTI', 'DEMO']),
  couponCode: z.string().trim().min(3).max(20).optional(),
});

export async function POST(request: Request) {
  const data = requestSchema.safeParse(await request.json().catch(() => null));
  if (!data.success) return NextResponse.json({ error: 'Check your booking details and try again.' }, { status: 400 });

  const details = data.data;
  let pendingId: string | undefined;
  try {
    const result = await bookShow(details);
    if (!('booked' in result) || !result.booked) return NextResponse.json({ error: result.error }, { status: 409 });

    const { id, orderId, totalPrice } = result.booked;
    if (details.paymentMethod === 'DEMO') {
      return NextResponse.json({ paymentUrl: `/booking/${id}` });
    }

    pendingId = id;
    if (details.paymentMethod === 'ESEWA') {
      const payment = getPaymentUrl(totalPrice, orderId);
      return NextResponse.json({ paymentUrl: payment.url, fields: payment.fields });
    }

    const payment = await getKhaltiPaymentUrl(totalPrice, orderId);
    if (!payment.success || !payment.data.payment_url || !payment.data.pidx) throw new Error('Khalti is unavailable');
    const checkoutUrl = new URL(payment.data.payment_url);
    if (checkoutUrl.protocol !== 'https:' || !/(^|\.)khalti\.com$/.test(checkoutUrl.hostname)) throw new Error('Invalid Khalti checkout URL');
    await prisma.booking.update({ where: { id }, data: { paymentRef: payment.data.pidx } });
    return NextResponse.json({ paymentUrl: checkoutUrl.href });
  } catch (error) {
    if (pendingId) {
      await cancelPendingBooking(pendingId).catch((cleanupError) => console.error('Unable to release payment hold', cleanupError));
    }
    console.error('Unable to start checkout', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: pendingId ? 'The payment provider is unavailable. Try another method or try again shortly.' : 'Unable to start checkout. Please try again.' }, { status: pendingId ? 503 : 500 });
  }
}
