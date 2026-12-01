import { createClient } from '@/lib/supabase/server';

export type PaymentGateway = 'stripe' | 'paypal' | 'razorpay';
export type PaymentStatus =
  | 'pending'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'partially_refunded';

export interface PaymentTransaction {
  id?: string;
  order_id: string;
  gateway: PaymentGateway;
  gateway_transaction_id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  metadata?: Record<string, any>;
  created_at?: string;
  updated_at?: string;
}

/**
 * Log a payment transaction to the database
 */
export async function logPaymentTransaction(transaction: PaymentTransaction) {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('payment_transactions')
    .insert({
      order_id: transaction.order_id,
      gateway: transaction.gateway,
      gateway_transaction_id: transaction.gateway_transaction_id,
      amount: transaction.amount,
      currency: transaction.currency,
      status: transaction.status,
      metadata: transaction.metadata || {},
    })
    .select()
    .single();

  if (error) {
    console.error('Failed to log payment transaction:', error);
    throw error;
  }

  return data;
}

/**
 * Update payment transaction status
 */
export async function updatePaymentStatus(
  gatewayTransactionId: string,
  status: PaymentStatus,
  metadata?: Record<string, any>
) {
  const supabase = await createClient();

  const updateData: any = {
    status,
    updated_at: new Date().toISOString(),
  };

  if (metadata) {
    updateData.metadata = metadata;
  }

  const { data, error } = await (supabase as any)
    .from('payment_transactions')
    .update(updateData)
    .eq('gateway_transaction_id', gatewayTransactionId)
    .select()
    .single();

  if (error) {
    console.error('Failed to update payment status:', error);
    throw error;
  }

  return data;
}

/**
 * Update order status based on payment status
 */
export async function updateOrderStatus(
  orderId: string,
  paymentStatus: PaymentStatus
) {
  const supabase = await createClient();

  let orderStatus: 'pending' | 'processing' | 'cancelled' | 'refunded';

  switch (paymentStatus) {
    case 'succeeded':
      orderStatus = 'processing';
      break;
    case 'processing':
      orderStatus = 'processing';
      break;
    case 'failed':
    case 'cancelled':
      orderStatus = 'cancelled';
      break;
    case 'refunded':
    case 'partially_refunded':
      orderStatus = 'refunded';
      break;
    default:
      orderStatus = 'pending';
  }

  const { data, error } = await (supabase as any)
    .from('orders')
    .update({
      status: orderStatus,
      payment_status: paymentStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)
    .select()
    .single();

  if (error) {
    console.error('Failed to update order status:', error);
    throw error;
  }

  return data;
}

/**
 * Get payment transaction by gateway transaction ID
 */
export async function getPaymentTransaction(gatewayTransactionId: string) {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('payment_transactions')
    .select('*')
    .eq('gateway_transaction_id', gatewayTransactionId)
    .single();

  if (error) {
    console.error('Failed to get payment transaction:', error);
    return null;
  }

  return data;
}

/**
 * Get all payment transactions for an order
 */
export async function getOrderPayments(orderId: string) {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('payment_transactions')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to get order payments:', error);
    return [];
  }

  return data;
}

/**
 * Map Stripe payment status to our standard status
 */
export function mapStripeStatus(stripeStatus: string): PaymentStatus {
  switch (stripeStatus) {
    case 'succeeded':
      return 'succeeded';
    case 'processing':
      return 'processing';
    case 'requires_payment_method':
    case 'requires_confirmation':
    case 'requires_action':
      return 'pending';
    case 'canceled':
      return 'cancelled';
    default:
      return 'failed';
  }
}

/**
 * Map PayPal payment status to our standard status
 */
export function mapPayPalStatus(paypalStatus: string): PaymentStatus {
  switch (paypalStatus) {
    case 'COMPLETED':
      return 'succeeded';
    case 'APPROVED':
      return 'processing';
    case 'CREATED':
    case 'SAVED':
      return 'pending';
    case 'VOIDED':
      return 'cancelled';
    case 'REFUNDED':
      return 'refunded';
    default:
      return 'failed';
  }
}

/**
 * Map Razorpay payment status to our standard status
 */
export function mapRazorpayStatus(razorpayStatus: string): PaymentStatus {
  switch (razorpayStatus) {
    case 'captured':
    case 'authorized':
      return 'succeeded';
    case 'created':
      return 'pending';
    case 'failed':
      return 'failed';
    case 'refunded':
      return 'refunded';
    default:
      return 'pending';
  }
}

/**
 * Calculate refund amount based on partial refund percentage
 */
export function calculateRefundAmount(
  originalAmount: number,
  percentage: number = 100
): number {
  if (percentage <= 0 || percentage > 100) {
    throw new Error('Refund percentage must be between 1 and 100');
  }
  return (originalAmount * percentage) / 100;
}

/**
 * Validate payment amount
 */
export function validatePaymentAmount(amount: number, currency: string): boolean {
  if (amount <= 0) {
    return false;
  }

  // Minimum amounts per currency (in major units)
  const minimums: Record<string, number> = {
    USD: 0.50,
    EUR: 0.50,
    GBP: 0.30,
    INR: 1.00,
  };

  const minimum = minimums[currency.toUpperCase()] || 0.50;
  return amount >= minimum;
}
