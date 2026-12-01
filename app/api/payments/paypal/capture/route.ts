import { NextRequest, NextResponse } from 'next/server';
import { captureOrder } from '@/lib/paypal/server';
import {
  updatePaymentStatus,
  updateOrderStatus,
  mapPayPalStatus
} from '@/lib/utils/payment';
import { finalizePaidOrder } from '@/lib/payments/finalize-order';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { paypalOrderId } = body;

    if (!paypalOrderId) {
      return NextResponse.json(
        { error: 'PayPal Order ID is required' },
        { status: 400 }
      );
    }

    // Capture PayPal order
    const captureData = await captureOrder(paypalOrderId);

    if (!captureData) {
      return NextResponse.json(
        { error: 'Failed to capture PayPal order' },
        { status: 400 }
      );
    }

    // Get order ID from purchase units
    const orderId = captureData.purchase_units?.[0]?.reference_id;
    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID not found in PayPal order' },
        { status: 400 }
      );
    }

    // Map PayPal status to our standard status
    const paymentStatus = mapPayPalStatus(captureData.status);

    // Get capture details
    const capture = captureData.purchase_units?.[0]?.payments?.captures?.[0];
    const amount = parseFloat(capture?.amount?.value || '0');
    const currency = capture?.amount?.currency_code || 'USD';

    // Update payment transaction
    await updatePaymentStatus(
      paypalOrderId,
      paymentStatus,
      {
        paypal_status: captureData.status,
        capture_id: capture?.id,
        amount_captured: amount,
      }
    );

    // Update order status
    await updateOrderStatus(orderId, paymentStatus);

    if (paymentStatus === 'succeeded') {
      await finalizePaidOrder(orderId);
    }

    return NextResponse.json({
      status: captureData.status,
      paymentStatus,
      orderId,
      amount,
      currency,
      captureId: capture?.id,
    });
  } catch (error: any) {
    console.error('PayPal capture error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to capture PayPal payment' },
      { status: 500 }
    );
  }
}
