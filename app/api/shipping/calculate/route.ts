import { NextResponse } from 'next/server';
import { calculateShipping } from '@/services/shippingService';

/**
 * Calculate shipping rates for an address
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { shippingAddress, cartSubtotal, cartWeight } = body;

    if (!shippingAddress || cartSubtotal === undefined || cartSubtotal === null) {
      return NextResponse.json(
        { error: 'Shipping address and cart subtotal required' },
        { status: 400 }
      );
    }

    const shipping = await calculateShipping(
      shippingAddress,
      cartSubtotal,
      cartWeight
    );

    return NextResponse.json({ shipping });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
