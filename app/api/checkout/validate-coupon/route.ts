import { NextResponse } from 'next/server';
import { validateCoupon } from '@/services/checkoutService';

/**
 * Validate a coupon code
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, subtotal } = body;

    if (!code || subtotal === undefined) {
      return NextResponse.json(
        { error: 'Code and subtotal required' },
        { status: 400 }
      );
    }

    const result = await validateCoupon(code, subtotal);

    if (!result.valid) {
      return NextResponse.json({ valid: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ valid: true, coupon: result.coupon });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
