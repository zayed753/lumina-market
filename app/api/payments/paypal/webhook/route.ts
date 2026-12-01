import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhookSignature } from '@/lib/paypal/server';
import {
  updatePaymentStatus,
  updateOrderStatus,
  mapPayPalStatus
} from '@/lib/utils/payment';
import { finalizePaidOrder } from '@/lib/payments/finalize-order';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const headers: Record<string, string> = {};

    // Extract PayPal webhook headers
    req.headers.forEach((value, key) => {
      if (key.toLowerCase().startsWith('paypal-')) {
        headers[key.toLowerCase()] = value;
      }
    });

    // Verify webhook signature
    const webhookId = process.env.PAYPAL_WEBHOOK_ID || '';
    const isValid = verifyWebhookSignature(webhookId, headers, body);

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    const event = JSON.parse(body);
    const eventType = event.event_type;

    // Handle different event types
    switch (eventType) {
      case 'PAYMENT.CAPTURE.COMPLETED': {
        const resource = event.resource;
        const orderId = resource.purchase_units?.[0]?.reference_id;
        const paypalOrderId = resource.supplementary_data?.related_ids?.order_id;

        if (orderId && paypalOrderId) {
          const paymentStatus = mapPayPalStatus('COMPLETED');

          await updatePaymentStatus(
            paypalOrderId,
            paymentStatus,
            {
              paypal_status: 'COMPLETED',
              capture_id: resource.id,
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

          console.log(`PayPal payment completed for order ${orderId}`);
        }
        break;
      }

      case 'PAYMENT.CAPTURE.DENIED':
      case 'PAYMENT.CAPTURE.DECLINED': {
        const resource = event.resource;
        const orderId = resource.purchase_units?.[0]?.reference_id;
        const paypalOrderId = resource.supplementary_data?.related_ids?.order_id;

        if (orderId && paypalOrderId) {
          await updatePaymentStatus(
            paypalOrderId,
            'failed',
            {
              paypal_status: eventType === 'PAYMENT.CAPTURE.DENIED' ? 'DENIED' : 'DECLINED',
              failure_reason: resource.status_details?.reason,
            }
          );

          await updateOrderStatus(orderId, 'failed');

          console.log(`PayPal payment failed for order ${orderId}`);
        }
        break;
      }

      case 'PAYMENT.CAPTURE.REFUNDED': {
        const resource = event.resource;
        const captureId = resource.id;

        // Note: We need to fetch the original capture to get the order ID
        // For now, we'll log the refund by capture ID
        const refundAmount = parseFloat(resource.amount?.value || '0');

        // This is a simplified version - in production, you'd need to:
        // 1. Fetch the original capture to get the PayPal order ID
        // 2. Then update the payment transaction and order status

        console.log(`PayPal refund processed for capture ${captureId}, amount: ${refundAmount}`);
        break;
      }

      case 'CHECKOUT.ORDER.APPROVED': {
        const resource = event.resource;
        const orderId = resource.purchase_units?.[0]?.reference_id;
        const paypalOrderId = resource.id;

        if (orderId && paypalOrderId) {
          const paymentStatus = mapPayPalStatus('APPROVED');

          await updatePaymentStatus(
            paypalOrderId,
            paymentStatus,
            {
              paypal_status: 'APPROVED',
            }
          );

          await updateOrderStatus(orderId, paymentStatus);

          console.log(`PayPal order approved for order ${orderId}`);
        }
        break;
      }

      default:
        console.log(`Unhandled PayPal event type: ${eventType}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('PayPal webhook error:', error);
    return NextResponse.json(
      { error: error.message || 'Webhook handler failed' },
      { status: 400 }
    );
  }
}
