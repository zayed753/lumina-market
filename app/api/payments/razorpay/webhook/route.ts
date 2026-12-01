import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhookSignature } from '@/lib/razorpay/server';
import {
  updatePaymentStatus,
  updateOrderStatus,
  mapRazorpayStatus
} from '@/lib/utils/payment';
import { finalizePaidOrder } from '@/lib/payments/finalize-order';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get('x-razorpay-signature');

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing x-razorpay-signature header' },
        { status: 400 }
      );
    }

    // Verify webhook signature
    const isValid = verifyWebhookSignature(body, signature);

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    const event = JSON.parse(body);
    const eventType = event.event;

    // Handle different event types
    switch (eventType) {
      case 'payment.captured': {
        const payment = event.payload.payment.entity;
        const orderId = payment.notes?.orderId;
        const razorpayOrderId = payment.order_id;

        if (orderId && razorpayOrderId) {
          const paymentStatus = mapRazorpayStatus('captured');

          await updatePaymentStatus(
            razorpayOrderId,
            paymentStatus,
            {
              razorpay_status: 'captured',
              payment_id: payment.id,
              amount_captured: payment.amount / 100,
            }
          );

          const order = await updateOrderStatus(orderId, paymentStatus);
          await finalizePaidOrder(orderId);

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
              await (supabase as any).rpc('award_referral_bonus', {
                p_referred_id: order.user_id,
                p_order_id:    orderId,
              });
            } catch (loyaltyErr) {
              console.error('Loyalty/referral award failed:', loyaltyErr);
            }
          }

          console.log(`Razorpay payment captured for order ${orderId}`);
        }
        break;
      }

      case 'payment.failed': {
        const payment = event.payload.payment.entity;
        const orderId = payment.notes?.orderId;
        const razorpayOrderId = payment.order_id;

        if (orderId && razorpayOrderId) {
          await updatePaymentStatus(
            razorpayOrderId,
            'failed',
            {
              razorpay_status: 'failed',
              error_code: payment.error_code,
              error_description: payment.error_description,
            }
          );

          await updateOrderStatus(orderId, 'failed');

          console.log(`Razorpay payment failed for order ${orderId}`);
        }
        break;
      }

      case 'payment.authorized': {
        const payment = event.payload.payment.entity;
        const orderId = payment.notes?.orderId;
        const razorpayOrderId = payment.order_id;

        if (orderId && razorpayOrderId) {
          const paymentStatus = mapRazorpayStatus('authorized');

          await updatePaymentStatus(
            razorpayOrderId,
            paymentStatus,
            {
              razorpay_status: 'authorized',
              payment_id: payment.id,
            }
          );

          await updateOrderStatus(orderId, paymentStatus);

          console.log(`Razorpay payment authorized for order ${orderId}`);
        }
        break;
      }

      case 'refund.created':
      case 'refund.processed': {
        const refund = event.payload.refund.entity;
        const paymentId = refund.payment_id;

        // Note: We need to fetch the payment to get the order ID
        // For now, we'll log the refund by payment ID
        const refundAmount = refund.amount / 100;
        const isPartialRefund = refund.amount < refund.payment.amount;

        console.log(`Razorpay refund ${eventType === 'refund.processed' ? 'processed' : 'created'} for payment ${paymentId}, amount: ${refundAmount}`);

        // In production, you'd:
        // 1. Fetch the payment to get the Razorpay order ID
        // 2. Update the payment transaction status
        // 3. Update the order status if fully refunded
        break;
      }

      case 'order.paid': {
        const order = event.payload.order.entity;
        const orderId = order.notes?.orderId;
        const razorpayOrderId = order.id;

        if (orderId && razorpayOrderId) {
          const paymentStatus = mapRazorpayStatus('captured');

          await updatePaymentStatus(
            razorpayOrderId,
            paymentStatus,
            {
              razorpay_status: 'paid',
            }
          );

          await updateOrderStatus(orderId, paymentStatus);

          console.log(`Razorpay order paid for order ${orderId}`);
        }
        break;
      }

      default:
        console.log(`Unhandled Razorpay event type: ${eventType}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Razorpay webhook error:', error);
    return NextResponse.json(
      { error: error.message || 'Webhook handler failed' },
      { status: 400 }
    );
  }
}
