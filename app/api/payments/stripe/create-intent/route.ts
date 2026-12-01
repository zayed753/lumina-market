import { NextRequest, NextResponse } from 'next/server';
import { createPaymentIntent } from '@/lib/stripe/server';
import { logPaymentTransaction, validatePaymentAmount } from '@/lib/utils/payment';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, amount, currency = 'usd' } = body;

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

    // Create Stripe Payment Intent
    const paymentIntent = await createPaymentIntent({
      amount,
      currency,
      orderId,
      customerEmail: (order as any).customer_email,
      metadata: {
        orderId,
        customerEmail: (order as any).customer_email,
      },
    });

    // Log transaction
    await logPaymentTransaction({
      order_id: orderId,
      gateway: 'stripe',
      gateway_transaction_id: paymentIntent.id,
      amount,
      currency: currency.toUpperCase(),
      status: 'pending',
      metadata: {
        client_secret: paymentIntent.client_secret,
      },
    });

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error: any) {
    console.error('Stripe create intent error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create payment intent' },
      { status: 500 }
    );
  }
}
