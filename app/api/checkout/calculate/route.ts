import { NextResponse } from 'next/server';
import { calculateOrderSummary } from '@/services/checkoutService';
import { getUser } from '@/lib/utils/auth';
import { cookies } from 'next/headers';

/**
 * Calculate order summary with tax and shipping
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { shippingAddress, shippingMethodId, couponCode } = body;

    const user = await getUser();
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('session_id')?.value;

    const summary = await calculateOrderSummary(
      user?.id,
      sessionId,
      shippingAddress,
      shippingMethodId,
      couponCode
    );

    return NextResponse.json({ summary });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
