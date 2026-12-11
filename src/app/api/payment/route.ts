import { auth } from '@/auth';
import { confirmBooking, fetchBookingByOrderId } from '@/database/shows/queries';
import { verifyEsewaPayment } from '@/services/esewaService';
import { verifyKhaltiPayment } from '@/services/khaltiService';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Sign in to verify your booking.' }, { status: 401 });

  let paymentMethod: unknown;
  let orderId: unknown;
  let pidx: unknown;
  try {
    const body = await request.json();
    paymentMethod = body.paymentMethod;
    if (paymentMethod === 'ESEWA' && typeof body.data === 'string') {
      orderId = JSON.parse(Buffer.from(body.data, 'base64').toString('utf8')).transaction_uuid;
    } else if (paymentMethod === 'KHALTI') {
      orderId = body.data?.purchaseOrderId;
      pidx = body.data?.pidx;
    }
  } catch {
    return NextResponse.json({ error: 'Invalid payment response.' }, { status: 400 });
  }

  if (typeof orderId !== 'string' || !orderId || (paymentMethod !== 'ESEWA' && paymentMethod !== 'KHALTI')) {
    return NextResponse.json({ error: 'Payment details are missing.' }, { status: 400 });
  }

  try {
    const booking = await fetchBookingByOrderId(orderId);
    if (!booking || booking.userId !== Number(session.user.id) || booking.paymentMethod !== paymentMethod) {
      return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
    }

    const url = `/booking/${booking.id}`;
    if (booking.bookingStatus === 'CONFIRMED') return NextResponse.json({ url }, { status: 201 });
    if (booking.bookingStatus !== 'PENDING') return NextResponse.json({ error: 'This reservation has expired.' }, { status: 409 });

    const ref = paymentMethod === 'ESEWA'
      ? await verifyEsewaPayment(orderId, booking.totalPrice)
      : typeof pidx === 'string' && booking.paymentRef === pidx ? await verifyKhaltiPayment(pidx, booking.totalPrice) : null;

    if (!ref) return NextResponse.json({ error: 'The provider could not confirm this payment.' }, { status: 400 });
    if (!await confirmBooking(orderId, ref)) {
      return NextResponse.json({ error: 'This reservation has expired. Contact support if you were charged.' }, { status: 409 });
    }
    return NextResponse.json({ url }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Payment verification is temporarily unavailable. Please try again.' }, { status: 503 });
  }
}
