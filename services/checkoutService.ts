import { createClient } from '@/lib/supabase/server';
import { calculateTax } from './taxService';
import { calculateShipping } from './shippingService';

export interface CheckoutData {
  userId?: string;
  sessionId?: string;
  shippingAddress: {
    firstName?: string;
    lastName?: string;
    fullName?: string;
    email?: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    country: string;
    postalCode?: string;
    zip?: string;
    phone?: string;
  };
  billingAddress?: {
    firstName?: string;
    lastName?: string;
    fullName?: string;
    email?: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    country: string;
    postalCode?: string;
    zip?: string;
    phone?: string;
  };
  shippingMethodId: string;
  couponCode?: string;
  paymentMethod?: string;
  displayCurrency?: string;
  exchangeRate?: number;
  b2bDetails?: {
    companyName?: string;
    taxId?: string;
    vatNumber?: string;
    gstNumber?: string;
  };
  subscriptionSelection?: {
    enabled: boolean;
    productId: string;
    planId: string;
    planSnapshot?: Record<string, any>;
  } | null;
}

export interface OrderSummary {
  items: any[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  shippingMethod?: any;
  taxZone?: any;
  coupon?: any;
}

/**
 * Calculate complete order summary with tax and shipping
 */
export async function calculateOrderSummary(
  userId?: string,
  sessionId?: string,
  shippingAddress?: CheckoutData['shippingAddress'],
  shippingMethodId?: string,
  couponCode?: string
): Promise<OrderSummary> {
  const supabase = await createClient();

  // Get cart items
  let cartQuery = supabase
    .from('cart_items')
    .select(`
      id,
      quantity,
      product_id,
      variant_id,
      products (
        id,
        name,
        base_price,
        weight,
        is_subscription,
        subscription_plans
      ),
      product_variants (
        id,
        name,
        price
      )
    `);

  if (userId) {
    cartQuery = cartQuery.eq('user_id', userId);
  } else if (sessionId) {
    cartQuery = cartQuery.eq('session_id', sessionId);
  }

  const { data: items, error: cartError } = await cartQuery;
  if (cartError) throw cartError;
  if (!items || items.length === 0) {
    throw new Error('Cart is empty');
  }

  // Calculate subtotal and weight
  let subtotal = 0;
  let totalWeight = 0;

  items.forEach((item: any) => {
    const price = item.product_variants?.price || item.products?.base_price || 0;
    subtotal += price * item.quantity;
    totalWeight += (item.products?.weight || 0) * item.quantity;
  });

  // Apply coupon discount if provided
  let discount = 0;
  let coupon = null;

  if (couponCode) {
    const { data: couponData } = await supabase
      .from('coupons')
      .select('*')
      .eq('code', couponCode.toUpperCase())
      .eq('is_active', true)
      .single();

    if (couponData) {
      const coupon = couponData as any;
      // Check if coupon is still valid
      const now = new Date();
      const validFrom = coupon.valid_from ? new Date(coupon.valid_from) : null;
      const validUntil = coupon.valid_until ? new Date(coupon.valid_until) : null;

      if (
        (!validFrom || now >= validFrom) &&
        (!validUntil || now <= validUntil) &&
        (!coupon.min_purchase_amount || subtotal >= coupon.min_purchase_amount)
      ) {
        if (coupon.discount_type === 'percentage') {
          discount = (subtotal * coupon.discount_value) / 100;
          if (coupon.max_discount_amount && discount > coupon.max_discount_amount) {
            discount = coupon.max_discount_amount;
          }
        } else {
          discount = coupon.discount_value;
        }

        discount = Math.round(discount * 100) / 100;
      }
    }
  }

  const subtotalAfterDiscount = subtotal - discount;

  // Calculate shipping if address provided
  let shipping = 0;
  let shippingMethod: { id?: string; rate?: number } | null = null;

  if (shippingAddress && shippingMethodId) {
    const shippingCalc = await calculateShipping(
      shippingAddress,
      subtotalAfterDiscount,
      totalWeight
    );

    shippingMethod = shippingCalc.methods.find((m: any) => m.id === shippingMethodId) ?? null;
    shipping = shippingMethod?.rate || 0;
  }

  // Calculate tax if address provided
  let tax = 0;
  let taxZone: { id?: string; name?: string } | null = null;

  if (shippingAddress) {
    const taxCalc = await calculateTax(subtotalAfterDiscount + shipping, shippingAddress);
    tax = taxCalc.taxAmount;
    taxZone = taxCalc.taxZone ?? null;
  }

  const total = subtotalAfterDiscount + shipping + tax;

  return {
    items,
    subtotal,
    discount,
    shipping,
    tax,
    total: Math.round(total * 100) / 100,
    shippingMethod,
    taxZone,
    coupon,
  };
}

/**
 * Create order from checkout data
 */
export async function createOrder(checkoutData: CheckoutData): Promise<any> {
  const supabase = await createClient();
  const displayCurrency = checkoutData.displayCurrency?.toUpperCase() || 'USD';
  const exchangeRate = checkoutData.exchangeRate && checkoutData.exchangeRate > 0 ? checkoutData.exchangeRate : 1;

  // Calculate final order summary
  const summary = await calculateOrderSummary(
    checkoutData.userId,
    checkoutData.sessionId,
    checkoutData.shippingAddress,
    checkoutData.shippingMethodId,
    checkoutData.couponCode
  );

  const shippingAddress = {
    ...checkoutData.shippingAddress,
    fullName:
      checkoutData.shippingAddress.fullName ||
      [checkoutData.shippingAddress.firstName, checkoutData.shippingAddress.lastName].filter(Boolean).join(' ').trim(),
    postalCode: checkoutData.shippingAddress.postalCode || checkoutData.shippingAddress.zip || '',
  };

  const billingAddress = checkoutData.billingAddress
    ? {
        ...checkoutData.billingAddress,
        fullName:
          checkoutData.billingAddress.fullName ||
          [checkoutData.billingAddress.firstName, checkoutData.billingAddress.lastName].filter(Boolean).join(' ').trim(),
        postalCode: checkoutData.billingAddress.postalCode || checkoutData.billingAddress.zip || '',
      }
    : shippingAddress;

  let customerEmail = shippingAddress.email || '';
  let customerName = shippingAddress.fullName || 'Guest Customer';
  let customerPhone = shippingAddress.phone || null;

  if (checkoutData.userId) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('email, full_name, phone')
      .eq('id', checkoutData.userId)
      .single();

    customerEmail = customerEmail || (profile as any)?.email || '';
    customerName = shippingAddress.fullName || (profile as any)?.full_name || customerName;
    customerPhone = customerPhone || (profile as any)?.phone || null;
  }

  if (!customerEmail) {
    customerEmail = 'guest@example.com';
  }

  const displaySubtotal = Math.round(summary.subtotal * exchangeRate * 100) / 100;
  const displayDiscount = Math.round(summary.discount * exchangeRate * 100) / 100;
  const displayShipping = Math.round(summary.shipping * exchangeRate * 100) / 100;
  const displayTax = Math.round(summary.tax * exchangeRate * 100) / 100;
  const displayTotal = Math.round(summary.total * exchangeRate * 100) / 100;

  // Create order record
  const { data: order, error: orderError } = await (supabase as any)
    .from('orders')
    .insert({
      customer_id: checkoutData.userId,
      user_id: checkoutData.userId,
      session_id: checkoutData.sessionId,
      order_number: `ORD-${Date.now()}`, // Simple order number generation
      status: 'pending',
      payment_status: 'pending',
      payment_method: checkoutData.paymentMethod || null,
      payment_gateway: checkoutData.paymentMethod || null,
      customer_email: customerEmail,
      customer_name: customerName,
      customer_phone: customerPhone,
      subtotal: summary.subtotal,
      shipping_total: summary.shipping,
      tax_total: summary.tax,
      discount_total: summary.discount,
      total: summary.total,
      discount_amount: summary.discount,
      shipping_amount: summary.shipping,
      tax_amount: summary.tax,
      total_amount: summary.total,
      shipping_address: shippingAddress,
      billing_address: billingAddress,
      shipping_address_line1: shippingAddress.addressLine1,
      shipping_address_line2: shippingAddress.addressLine2,
      shipping_city: shippingAddress.city,
      shipping_state: shippingAddress.state,
      shipping_zip: shippingAddress.postalCode,
      shipping_country: shippingAddress.country,
      billing_address_line1: billingAddress.addressLine1,
      billing_address_line2: billingAddress.addressLine2,
      billing_city: billingAddress.city,
      billing_state: billingAddress.state,
      billing_zip: billingAddress.postalCode,
      billing_country: billingAddress.country,
      coupon_code: checkoutData.couponCode,
      shipping_method_id: checkoutData.shippingMethodId,
      shipping_method: checkoutData.shippingMethodId,
      base_currency: 'USD',
      display_currency: displayCurrency,
      exchange_rate: exchangeRate,
      display_subtotal: displaySubtotal,
      display_discount_amount: displayDiscount,
      display_shipping_amount: displayShipping,
      display_tax_amount: displayTax,
      display_total_amount: displayTotal,
      b2b_company_name: checkoutData.b2bDetails?.companyName || null,
      b2b_tax_id: checkoutData.b2bDetails?.taxId || null,
      vat_number: checkoutData.b2bDetails?.vatNumber || null,
      gst_number: checkoutData.b2bDetails?.gstNumber || null,
      subscription_metadata: checkoutData.subscriptionSelection?.enabled
        ? {
            enabled: true,
            productId: checkoutData.subscriptionSelection.productId,
            planId: checkoutData.subscriptionSelection.planId,
            planSnapshot: checkoutData.subscriptionSelection.planSnapshot ?? null,
          }
        : {},
    })
    .select()
    .single();

  if (orderError) throw orderError;

  // Create order items
  const orderItems = summary.items.map((item: any) => ({
    order_id: order.id,
    product_id: item.product_id,
    variant_id: item.variant_id,
    quantity: item.quantity,
    product_name: item.products?.name || 'Product',
    variant_title: item.product_variants?.name || null,
    unit_price: item.product_variants?.price || item.products?.base_price || 0,
    total_price: (item.product_variants?.price || item.products?.base_price || 0) * item.quantity,
    subtotal: (item.product_variants?.price || item.products?.base_price || 0) * item.quantity,
  }));

  const { error: itemsError } = await (supabase as any)
    .from('order_items')
    .insert(orderItems);

  if (itemsError) throw itemsError;

  // Reserve inventory (reduce available quantity)
  for (const item of summary.items) {
    let inventoryQuery = supabase.from('inventory').select('*');
    if (item.variant_id) {
      inventoryQuery = inventoryQuery.eq('variant_id', item.variant_id);
    } else {
      inventoryQuery = inventoryQuery.eq('product_id', item.product_id).is('variant_id', null);
    }

    const { data: inventoryRow } = await inventoryQuery.single();
    const currentInventory = inventoryRow as any;
    if (!currentInventory) {
      continue;
    }

    if (typeof currentInventory.available_quantity === 'number') {
      await (supabase as any)
        .from('inventory')
        .update({
          available_quantity: Math.max(0, currentInventory.available_quantity - item.quantity),
        })
        .eq('id', currentInventory.id);
    } else if (typeof currentInventory.quantity === 'number') {
      await (supabase as any)
        .from('inventory')
        .update({
          quantity: Math.max(0, currentInventory.quantity - item.quantity),
        })
        .eq('id', currentInventory.id);
    }
  }

  // Clear cart after order creation
  if (checkoutData.userId) {
    await supabase.from('cart_items').delete().eq('user_id', checkoutData.userId);
  } else if (checkoutData.sessionId) {
    await supabase.from('cart_items').delete().eq('session_id', checkoutData.sessionId);
  }

  return order;
}

/**
 * Validate coupon code
 */
export async function validateCoupon(code: string, subtotal: number) {
  const supabase = await createClient();

  const { data: coupon, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('code', code.toUpperCase())
    .eq('is_active', true)
    .single();

  if (error || !coupon) {
    return { valid: false, error: 'Invalid coupon code' };
  }

  const couponAny = coupon as any;
  const now = new Date();
  const validFrom = couponAny.valid_from ? new Date(couponAny.valid_from) : null;
  const validUntil = couponAny.valid_until ? new Date(couponAny.valid_until) : null;

  if (validFrom && now < validFrom) {
    return { valid: false, error: 'Coupon not yet valid' };
  }

  if (validUntil && now > validUntil) {
    return { valid: false, error: 'Coupon expired' };
  }

  if (couponAny.min_purchase_amount && subtotal < couponAny.min_purchase_amount) {
    return {
      valid: false,
      error: `Minimum purchase amount of $${couponAny.min_purchase_amount} required`,
    };
  }

  return { valid: true, coupon };
}
