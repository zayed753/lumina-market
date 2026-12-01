import { NextResponse } from 'next/server';
import { getCart, addToCart, updateCartItem, removeFromCart, clearCart } from '@/services/cartService';
import { getUser } from '@/lib/utils/auth';
import { cookies } from 'next/headers';

/**
 * Get user's cart
 */
export async function GET() {
  try {
    const user = await getUser();
    const userId = user?.id as string | undefined;
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('session_id')?.value;

    const cart = await getCart(userId, sessionId);

    return NextResponse.json({ cart });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * Add item to cart
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, variantId, quantity = 1 } = body;

    if (!productId) {
      return NextResponse.json({ error: 'Product ID required' }, { status: 400 });
    }

    const user = await getUser();
    const userId = user?.id as string | undefined;
    const cookieStore = await cookies();
    let sessionId = cookieStore.get('session_id')?.value;

    // Create session ID for guest users
    if (!user && !sessionId) {
      sessionId = `guest-${Date.now()}-${Math.random().toString(36).substring(7)}`;
      const response = NextResponse.json({ message: 'Item added to cart' });
      response.cookies.set('session_id', sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 30, // 30 days
      });

      await addToCart(productId, quantity, userId, sessionId, variantId);
      return response;
    }

    await addToCart(productId, quantity, userId, sessionId, variantId);

    return NextResponse.json({ message: 'Item added to cart' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * Update cart item quantity
 */
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { itemId, quantity } = body;

    if (!itemId || quantity === undefined) {
      return NextResponse.json(
        { error: 'Item ID and quantity required' },
        { status: 400 }
      );
    }

    await updateCartItem(itemId, quantity);

    return NextResponse.json({ message: 'Cart updated' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * Clear entire cart or remove specific item
 */
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get('itemId');

    if (itemId) {
      await removeFromCart(itemId);
      return NextResponse.json({ message: 'Item removed' });
    }

    const user = await getUser();
    const userId = user?.id as string | undefined;
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('session_id')?.value;

    await clearCart(userId, sessionId);

    return NextResponse.json({ message: 'Cart cleared' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
