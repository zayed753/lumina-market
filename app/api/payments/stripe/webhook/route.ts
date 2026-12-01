import { NextRequest, NextResponse } from 'next/server';
import { constructWebhookEvent } from '@/lib/stripe/server';
import {
  updatePaymentStatus,
  updateOrderStatus,
  mapStripeStatus
} from '@/lib/utils/payment';
import { finalizePaidOrder } from '@/lib/payments/finalize-order';
import { createClient } from '@/lib/supabase/server';
import Stripe from 'stripe';

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get('stripe-signature');

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing stripe-signature header' },
        { status: 400 }
      );
    }

    // Verify webhook signature and construct event
    const event = await constructWebhookEvent(body, signature);

    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const orderId = paymentIntent.metadata?.orderId;

        if (orderId) {
          const paymentStatus = mapStripeStatus(paymentIntent.status);

          await updatePaymentStatus(
            paymentIntent.id,
            paymentStatus,
            {
              stripe_status: paymentIntent.status,
              amount_received: paymentIntent.amount_received,
            }
          );

          const order = await updateOrderStatus(orderId, paymentStatus);
          await finalizePaidOrder(orderId, {
            stripeCustomerId: typeof paymentIntent.customer === 'string' ? paymentIntent.customer : null,
            stripePaymentMethodId: typeof paymentIntent.payment_method === 'string' ? paymentIntent.payment_method : null,
          });

          // Award loyalty points + referral bonus on successful payment
          if (order?.user_id && order?.total_amount) {
            try {
              const supabase = await createClient();
              await (supabase as any).rpc('award_loyalty_points', {
                p_user_id:     order.user_id,
                p_event_type:  'purchase',
                p_points:      Math.floor(order.total_amount * 10),
                p_order_id:    orderId,
                p_description: `Earned for order #${orderId.slice(0, 8).toUpperCase()}`,
              });
              // Award referral bonus if this is the referred user's first order
              await (supabase as any).rpc('award_referral_bonus', {
                p_referred_id: order.user_id,
                p_order_id:    orderId,
              });
            } catch (loyaltyErr) {
              console.error('Loyalty/referral award failed:', loyaltyErr);
            }
          }

          console.log(`Payment succeeded for order ${orderId}`);
        }
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const orderId = paymentIntent.metadata?.orderId;

        if (orderId) {
          await updatePaymentStatus(
            paymentIntent.id,
            'failed',
            {
              stripe_status: paymentIntent.status,
              last_payment_error: paymentIntent.last_payment_error,
            }
          );

          await updateOrderStatus(orderId, 'failed');

          console.log(`Payment failed for order ${orderId}`);
        }
        break;
      }

      case 'payment_intent.canceled': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const orderId = paymentIntent.metadata?.orderId;

        if (orderId) {
          await updatePaymentStatus(
            paymentIntent.id,
            'cancelled',
            {
              stripe_status: paymentIntent.status,
            }
          );

          await updateOrderStatus(orderId, 'cancelled');

          console.log(`Payment cancelled for order ${orderId}`);
        }
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntentId = charge.payment_intent as string;

        if (paymentIntentId) {
          const isPartialRefund = charge.amount_refunded < charge.amount;
          const refundStatus = isPartialRefund ? 'partially_refunded' : 'refunded';

          await updatePaymentStatus(
            paymentIntentId,
            refundStatus,
            {
              amount_refunded: charge.amount_refunded,
              refund_reason: charge.refunds?.data[0]?.reason,
            }
          );

          // Get order ID from payment intent metadata
          const paymentIntent = await fetch(
            `https://api.stripe.com/v1/payment_intents/${paymentIntentId}`,
            {
              headers: {
                Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
              },
            }
          ).then(res => res.json());

          const orderId = paymentIntent.metadata?.orderId;
          if (orderId) {
            await updateOrderStatus(orderId, refundStatus);
            console.log(`Refund processed for order ${orderId}`);
          }
        }
        break;
      }

      case 'charge.dispute.created': {
        const dispute = event.data.object as Stripe.Dispute;
        const paymentIntentId = dispute.payment_intent as string;

        if (paymentIntentId) {
          await updatePaymentStatus(
            paymentIntentId,
            'failed',
            {
              dispute_id: dispute.id,
              dispute_reason: dispute.reason,
              dispute_status: dispute.status,
            }
          );

          console.log(`Dispute created for payment intent ${paymentIntentId}`);
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Stripe webhook error:', error);
    return NextResponse.json(
      { error: error.message || 'Webhook handler failed' },
      { status: 400 }
    );
  }
}
