import { NextRequest, NextResponse } from 'next/server';
import { createOrder } from '@/lib/paypal/server';
import { logPaymentTransaction, validatePaymentAmount } from '@/lib/utils/payment';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, amount, currency = 'USD' } = body;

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

    // Create PayPal Order
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const paypalOrder = await createOrder({
      amount,
      currency,
      orderId,
      returnUrl: `${appUrl}/checkout/success?orderId=${orderId}`,
      cancelUrl: `${appUrl}/checkout?orderId=${orderId}`,
    });

    // Log transaction
    await logPaymentTransaction({
      order_id: orderId,
      gateway: 'paypal',
      gateway_transaction_id: paypalOrder.id,
      amount,
      currency: currency.toUpperCase(),
      status: 'pending',
      metadata: {
        paypal_status: paypalOrder.status,
      },
    });

    // Get approval URL
    const approvalUrl = paypalOrder.links?.find(
      (link: any) => link.rel === 'approve'
    )?.href;

    return NextResponse.json({
      orderId: paypalOrder.id,
      approvalUrl,
      status: paypalOrder.status,
    });
  } catch (error: any) {
    console.error('PayPal create order error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create PayPal order' },
      { status: 500 }
    );
  }
}
