import { NextRequest, NextResponse } from 'next/server';
import { verifyPaymentSignature, fetchPayment } from '@/lib/razorpay/server';
import {
  updatePaymentStatus,
  updateOrderStatus,
  mapRazorpayStatus
} from '@/lib/utils/payment';
import { finalizePaidOrder } from '@/lib/payments/finalize-order';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = body;

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { error: 'Order ID, Payment ID, and Signature are required' },
        { status: 400 }
      );
    }

    // Verify payment signature
    const isValid = verifyPaymentSignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid payment signature' },
        { status: 400 }
      );
    }

    // Fetch payment details from Razorpay
    const payment = await fetchPayment(razorpayPaymentId);

    if (!payment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      );
    }

    // Map Razorpay status to our standard status
    const paymentStatus = mapRazorpayStatus(payment.status);

    // Update payment transaction
    await updatePaymentStatus(
      razorpayOrderId,
      paymentStatus,
      {
        razorpay_status: payment.status,
        payment_id: razorpayPaymentId,
        amount_captured: (payment as any).amount / 100,
      }
    );

    // Update order status
    if (orderId) {
      await updateOrderStatus(orderId, paymentStatus);
      if (paymentStatus === 'succeeded') {
        await finalizePaidOrder(orderId);
      }
    }

    return NextResponse.json({
      status: payment.status,
      paymentStatus,
      orderId,
      amount: (payment as any).amount / 100,
      currency: (payment as any).currency,
      verified: true,
    });
  } catch (error: any) {
    console.error('Razorpay verify error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to verify Razorpay payment' },
      { status: 500 }
    );
  }
}
