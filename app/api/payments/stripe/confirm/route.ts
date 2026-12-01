import { NextRequest, NextResponse } from 'next/server';
import { retrievePaymentIntent } from '@/lib/stripe/server';
import {
  updatePaymentStatus,
  updateOrderStatus,
  mapStripeStatus
} from '@/lib/utils/payment';
import { finalizePaidOrder } from '@/lib/payments/finalize-order';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { paymentIntentId } = body;

    if (!paymentIntentId) {
      return NextResponse.json(
        { error: 'Payment Intent ID is required' },
        { status: 400 }
      );
    }

    // Retrieve payment intent from Stripe
    const paymentIntent = await retrievePaymentIntent(paymentIntentId);

    if (!paymentIntent) {
      return NextResponse.json(
        { error: 'Payment intent not found' },
        { status: 404 }
      );
    }

    const orderId = paymentIntent.metadata?.orderId;
    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID not found in payment intent' },
        { status: 400 }
      );
    }

    // Map Stripe status to our standard status
    const paymentStatus = mapStripeStatus(paymentIntent.status);

    // Update payment transaction
    await updatePaymentStatus(
      paymentIntent.id,
      paymentStatus,
      {
        stripe_status: paymentIntent.status,
        amount_received: paymentIntent.amount_received,
      }
    );

    // Update order status
    await updateOrderStatus(orderId, paymentStatus);

    if (paymentStatus === 'succeeded') {
      await finalizePaidOrder(orderId, {
        stripeCustomerId: typeof paymentIntent.customer === 'string' ? paymentIntent.customer : null,
        stripePaymentMethodId: typeof paymentIntent.payment_method === 'string' ? paymentIntent.payment_method : null,
      });
    }

    return NextResponse.json({
      status: paymentIntent.status,
      paymentStatus,
      orderId,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency,
    });
  } catch (error: any) {
    console.error('Stripe confirm error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to confirm payment' },
      { status: 500 }
    );
  }
}
