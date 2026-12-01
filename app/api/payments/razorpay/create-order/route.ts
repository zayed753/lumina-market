import { NextRequest, NextResponse } from 'next/server';
import { createOrder } from '@/lib/razorpay/server';
import { logPaymentTransaction, validatePaymentAmount } from '@/lib/utils/payment';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, amount, currency = 'INR' } = body;

    if (!orderId || !amount) {
      return NextResponse.json(
        { error: 'Order ID and amount are required' },
        { status: 400 }
      );
    }

    // Validate amount
    if (!validatePaymentAmount(amount, currency)) {
      return NextResponse.json(
        { error: 'Invalid payment amount' },
        { status: 400 }
      );
    }

    // Verify order exists and is not already paid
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

    if ((order as any).payment_status === 'paid') {
      return NextResponse.json(
        { error: 'Order already paid' },
        { status: 400 }
      );
    }

    // Create Razorpay Order
    const razorpayOrder = await createOrder({
      amount,
      currency,
      orderId,
      notes: {
        customerEmail: (order as any).customer_email,
      },
    });

    // Log transaction
    await logPaymentTransaction({
      order_id: orderId,
      gateway: 'razorpay',
      gateway_transaction_id: razorpayOrder.id,
      amount,
      currency: currency.toUpperCase(),
      status: 'pending',
      metadata: {
        razorpay_status: razorpayOrder.status,
      },
    });

    return NextResponse.json({
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error: any) {
    console.error('Razorpay create order error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create Razorpay order' },
      { status: 500 }
    );
  }
}
