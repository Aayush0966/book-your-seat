import axios from 'axios';
import { khaltiMethod } from '@/lib/constants';

function requestOptions() {
  const secret = process.env.KHALTI_SECRET_KEY || process.env.KHALTI_LIVE_SECRET_KEY;
  if (!secret) throw new Error('Khalti checkout is not configured');
  return { timeout: 10_000, headers: { Authorization: `key ${secret}` } };
}

export async function getKhaltiPaymentUrl(amount: number, orderId: string) {
  const response = await axios.post<{ payment_url: string; pidx: string }>(khaltiMethod.paymentUrl, {
    return_url: khaltiMethod.successUrl,
    website_url: process.env.NEXTAUTH_URL,
    amount: Math.round(amount * 100),
    purchase_order_id: orderId,
    purchase_order_name: 'Movie tickets',
  }, requestOptions());
  return { success: response.status === 200, data: response.data };
}

export async function verifyKhaltiPayment(pidx: string, amount: number) {
  const { data } = await axios.post<{ pidx: string; status: string; total_amount: number }>(
    khaltiMethod.verifyUrl, { pidx }, requestOptions(),
  );
  return data.status === 'Completed' && data.pidx === pidx && data.total_amount === Math.round(amount * 100) ? pidx : null;
}
