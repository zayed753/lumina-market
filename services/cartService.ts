import { createClient } from '@/lib/supabase/server';

export interface CartItem {
  id: string;
  productId: string;
  variantId?: string;
  quantity: number;
  product?: any;
  variant?: any;
}

export interface Cart {
  id: string;
  userId?: string;
  sessionId?: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
}

/**
 * Get cart for authenticated user or guest session
 */
export async function getCart(userId?: string, sessionId?: string): Promise<Cart | null> {
  const supabase = await createClient();

  let query = supabase
    .from('cart_items')
    .select(`
      id,
      product_id,
      variant_id,
      quantity,
      products (
        id,
        name,
        slug,
        base_price,
        is_subscription,
        subscription_plans,
        product_images (image_url, is_primary)
      ),
      product_variants (
        id,
        name,
        price,
        sku
      )
    `);

  if (userId) {
    query = query.eq('user_id', userId);
  } else if (sessionId) {
    query = query.eq('session_id', sessionId);
  } else {
    return null;
  }

  const { data: items, error } = await query;

  if (error) throw error;
  if (!items || items.length === 0) return null;

  const normalizedItems = (items as any[]).map((item) => ({
    ...item,
    product: item.products,
    variant: item.product_variants,
  }));

  // Calculate totals
  let subtotal = 0;
  normalizedItems.forEach((item: any) => {
    const price = item.variant?.price || item.products?.base_price || 0;
    subtotal += price * item.quantity;
  });

  return {
    id: userId || sessionId || '',
    userId,
    sessionId,
    items: normalizedItems as any,
    subtotal,
    tax: 0, // Will be calculated in checkout
    shipping: 0, // Will be calculated in checkout
    total: subtotal,
  };
}

/**
 * Add item to cart
 */
export async function addToCart(
  productId: string,
  quantity: number,
  userId?: string,
  sessionId?: string,
  variantId?: string
) {
  const supabase = await createClient();

  // Check if item already exists in cart
  let existingQuery = supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('product_id', productId);

  if (userId) {
    existingQuery = existingQuery.eq('user_id', userId);
  } else if (sessionId) {
    existingQuery = existingQuery.eq('session_id', sessionId);
  }

  if (variantId) {
    existingQuery = existingQuery.eq('variant_id', variantId);
  }

  const { data: existing } = await existingQuery.maybeSingle();

  if (existing) {
    // Update quantity
    const existingQuantity = (existing as any).quantity;
    const { data, error } = await (supabase as any)
      .from('cart_items')
      .update({ quantity: existingQuantity + quantity })
      .eq('id', (existing as any).id)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    // Insert new item
    const { data, error } = await (supabase as any)
      .from('cart_items')
      .insert({
        product_id: productId,
        variant_id: variantId,
        quantity,
        user_id: userId,
        session_id: sessionId,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

/**
 * Update cart item quantity
 */
export async function updateCartItem(itemId: string, quantity: number) {
  const supabase = await createClient();

  if (quantity <= 0) {
    return removeFromCart(itemId);
  }

  const { data, error } = await (supabase as any)
    .from('cart_items')
    .update({ quantity })
    .eq('id', itemId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Remove item from cart
 */
export async function removeFromCart(itemId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', itemId);

  if (error) throw error;
  return { success: true };
}

/**
 * Clear entire cart
 */
export async function clearCart(userId?: string, sessionId?: string) {
  const supabase = await createClient();

  let query = supabase.from('cart_items').delete();

  if (userId) {
    query = query.eq('user_id', userId);
  } else if (sessionId) {
    query = query.eq('session_id', sessionId);
  }

  const { error } = await query;
  if (error) throw error;

  return { success: true };
}

/**
 * Merge guest cart into user cart on login
 */
export async function mergeGuestCart(userId: string, sessionId: string) {
  const supabase = await createClient();

  // Get guest cart items
  const { data: guestItems } = await supabase
    .from('cart_items')
    .select('*')
    .eq('session_id', sessionId);

  if (!guestItems || guestItems.length === 0) return;

  // Update session items to user items
  for (const item of guestItems) {
    const itemAny = item as any;
    // Check if user already has this item
    const { data: userItem } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', userId)
      .eq('product_id', itemAny.product_id)
      .eq('variant_id', itemAny.variant_id || null)
      .single();

    if (userItem) {
      const userItemAny = userItem as any;
      // Merge quantities
      await (supabase as any)
        .from('cart_items')
        .update({ quantity: userItemAny.quantity + itemAny.quantity })
        .eq('id', userItemAny.id);

      // Delete guest item
      await supabase.from('cart_items').delete().eq('id', itemAny.id);
    } else {
      // Convert guest item to user item
      await (supabase as any)
        .from('cart_items')
        .update({ user_id: userId, session_id: null })
        .eq('id', itemAny.id);
    }
  }
}
