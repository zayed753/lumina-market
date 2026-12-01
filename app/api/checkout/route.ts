import { NextResponse } from 'next/server';
import { createOrder } from '@/services/checkoutService';
import { getUser } from '@/lib/utils/auth';
import { cookies } from 'next/headers';

/**
 * Create order from checkout data
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      shippingAddress,
      billingAddress,
      shippingMethodId,
      couponCode,
      paymentMethod,
      displayCurrency,
      exchangeRate,
      b2bDetails,
      subscriptionSelection,
    } = body;

    if (!shippingAddress || !shippingMethodId) {
      return NextResponse.json(
        { error: 'Shipping address and method required' },
        { status: 400 }
      );
    }

    const user = await getUser();
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('session_id')?.value;

    const order = await createOrder({
      userId: user?.id,
      sessionId,
      shippingAddress,
      billingAddress,
      shippingMethodId,
      couponCode,
      paymentMethod,
      displayCurrency,
      exchangeRate,
      b2bDetails,
      subscriptionSelection,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
