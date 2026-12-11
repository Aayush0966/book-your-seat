import axios from 'axios';
import { esewaMethod } from '@/lib/constants';
import { createHmac } from 'node:crypto';

export async function verifyEsewaPayment(orderId: string, amount: number) {
  const { data } = await axios.get<{
    transaction_uuid: string;
    product_code: string;
    total_amount: string | number;
    status: string;
    ref_id: string;
  }>(esewaMethod.verifyUrl, {
    timeout: 10_000,
    params: { transaction_uuid: orderId, total_amount: amount, product_code: esewaMethod.merchantId },
  });

  if (data.status !== 'COMPLETE' || data.transaction_uuid !== orderId ||
      data.product_code !== esewaMethod.merchantId || Number(String(data.total_amount).replaceAll(',', '')) !== amount ||
      !data.ref_id) return null;
  return data.ref_id;
}

export function getPaymentUrl(amount: number, orderId: string) {
  const { merchantId, secretKey, paymentUrl, successUrl, failureUrl } = esewaMethod;
  if (!merchantId || !secretKey) throw new Error('eSewa checkout is not configured');
  const url = new URL(paymentUrl);
  if (url.protocol !== 'https:') throw new Error('Invalid eSewa checkout URL');
  const signedData = `total_amount=${amount},transaction_uuid=${orderId},product_code=${merchantId}`;

  return {
    url: url.href,
    fields: {
      amount: String(amount),
      total_amount: String(amount),
      transaction_uuid: orderId,
      product_code: merchantId,
      tax_amount: '0',
      product_delivery_charge: '0',
      product_service_charge: '0',
      signed_field_names: 'total_amount,transaction_uuid,product_code',
      signature: createHmac('sha256', secretKey).update(signedData).digest('base64'),
      success_url: successUrl,
      failure_url: failureUrl,
    },
  };
}
