import Razorpay from 'razorpay';
import crypto from 'crypto';

let razorpayInstance: Razorpay | null = null;

function getRazorpay() {
  if (!razorpayInstance) {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be defined');
    }

    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpayInstance;
}

export interface CreateOrderParams {
  amount: number;
  currency?: string;
  orderId: string;
  notes?: Record<string, string>;
}

export async function createOrder({
  amount,
  currency = 'INR',
  orderId,
  notes = {},
}: CreateOrderParams) {
  const razorpay = getRazorpay();
  const order = await razorpay.orders.create({
    amount: Math.round(amount * 100), // Amount in paise
    currency,
    receipt: orderId,
    notes: {
      orderId,
      ...notes,
    },
  });

  return order;
}

export async function fetchOrder(razorpayOrderId: string) {
  const razorpay = getRazorpay();
  const order = await razorpay.orders.fetch(razorpayOrderId);
  return order;
}

export async function fetchPayment(razorpayPaymentId: string) {
  const razorpay = getRazorpay();
  const payment = await razorpay.payments.fetch(razorpayPaymentId);
  return payment;
}

export interface VerifyPaymentParams {
  orderId: string;
  paymentId: string;
  signature: string;
}

export function verifyPaymentSignature({
  orderId,
  paymentId,
  signature,
}: VerifyPaymentParams): boolean {
  const text = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(text)
    .digest('hex');

  return expectedSignature === signature;
}

export async function createRefund(
  paymentId: string,
  amount?: number,
  notes?: Record<string, string>
) {
  const razorpay = getRazorpay();
  const refundData: any = {
    notes,
  };

  if (amount) {
    refundData.amount = Math.round(amount * 100); // Amount in paise
  }

  const refund = await razorpay.payments.refund(paymentId, refundData);
  return refund;
}

export function verifyWebhookSignature(
  payload: string,
  signature: string
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error('RAZORPAY_WEBHOOK_SECRET is not defined');
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(payload)
    .digest('hex');

  return expectedSignature === signature;
}
