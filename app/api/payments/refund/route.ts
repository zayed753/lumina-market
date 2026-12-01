import { NextRequest, NextResponse } from 'next/server';
import { createRefund as createStripeRefund } from '@/lib/stripe/server';
import { refundCapture as refundPayPalCapture } from '@/lib/paypal/server';
import { createRefund as createRazorpayRefund } from '@/lib/razorpay/server';
import {
  getOrderPayments,
  updatePaymentStatus,
  updateOrderStatus,
  calculateRefundAmount,
} from '@/lib/utils/payment';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/utils/auth';

export async function POST(req: NextRequest) {
  try {
    // Require admin access
    await requireAdmin();

    const body = await req.json();
    const { orderId, amount, percentage, reason } = body;

    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    // Get order details
    const supabase = await createClient();
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Check if order is paid
    if ((order as any).payment_status !== 'paid') {
      return NextResponse.json(
        { error: 'Order is not paid' },
        { status: 400 }
      );
    }

    // Get payment transactions for this order
    const payments = await getOrderPayments(orderId);

    if (!payments || payments.length === 0) {
      return NextResponse.json(
        { error: 'No payment transactions found for this order' },
        { status: 404 }
      );
    }

    // Get the successful payment transaction
    const successfulPayment = payments.find((p: any) => p.status === 'succeeded');

    if (!successfulPayment) {
      return NextResponse.json(
        { error: 'No successful payment found for this order' },
        { status: 404 }
      );
    }

    // Calculate refund amount
    let refundAmount = amount;
    if (percentage) {
      refundAmount = calculateRefundAmount((successfulPayment as any).amount, percentage);
    } else if (!refundAmount) {
      refundAmount = (successfulPayment as any).amount; // Full refund
    }

    // Validate refund amount
    if (refundAmount > (successfulPayment as any).amount) {
      return NextResponse.json(
        { error: 'Refund amount cannot exceed payment amount' },
        { status: 400 }
      );
    }

    // Process refund based on gateway
    let refundResult: any;
    const isPartialRefund = refundAmount < (successfulPayment as any).amount;

    try {
      switch ((successfulPayment as any).gateway) {
        case 'stripe':
          refundResult = await createStripeRefund(
            (successfulPayment as any).gateway_transaction_id,
            refundAmount
          );
          break;

        case 'paypal':
          // For PayPal, we need the capture ID from metadata
          const captureId = (successfulPayment as any).metadata?.capture_id;
          if (!captureId) {
            throw new Error('PayPal capture ID not found');
          }
          refundResult = await refundPayPalCapture(
            captureId,
            refundAmount,
            (successfulPayment as any).currency
          );
          break;

        case 'razorpay':
          // For Razorpay, we need the payment ID from metadata
          const paymentId = (successfulPayment as any).metadata?.payment_id;
          if (!paymentId) {
            throw new Error('Razorpay payment ID not found');
          }
          refundResult = await createRazorpayRefund(
            paymentId,
            refundAmount,
            { reason }
          );
          break;

        default:
          throw new Error(`Unsupported payment gateway: ${(successfulPayment as any).gateway}`);
      }
    } catch (error: any) {
      console.error('Refund processing error:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to process refund' },
        { status: 500 }
      );
    }

    // Update payment status
    const refundStatus = isPartialRefund ? 'partially_refunded' : 'refunded';
    await updatePaymentStatus(
      (successfulPayment as any).gateway_transaction_id,
      refundStatus,
      {
        refund_amount: refundAmount,
        refund_id: refundResult.id,
        refund_reason: reason,
      }
    );

    // Update order status
    await updateOrderStatus(orderId, refundStatus);

    return NextResponse.json({
      success: true,
      refundId: refundResult.id,
      amount: refundAmount,
      currency: (successfulPayment as any).currency,
      status: refundStatus,
      gateway: (successfulPayment as any).gateway,
    });
  } catch (error: any) {
    console.error('Refund API error:', error);

    // Handle auth errors
    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Failed to process refund' },
      { status: 500 }
    );
  }
}
