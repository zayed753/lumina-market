import { createClient } from '@/lib/supabase/server';

export interface Order {
  id: string;
  customer_id: string;
  status: string;
  subtotal: number;
  tax: number;
  shipping_cost: number;
  discount: number;
  total: number;
  payment_status: string;
  payment_method: string | null;
  shipping_address: any;
  billing_address: any;
  created_at: string;
  updated_at: string;
}

export interface OrderSearchParams {
  status?: string;
  paymentStatus?: string;
  customerId?: string;
  startDate?: string;
  endDate?: string;
  minTotal?: number;
  maxTotal?: number;
  searchTerm?: string;
  limit?: number;
  offset?: number;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export const ORDER_STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};

// Validate order status transition
export function canTransitionStatus(
  currentStatus: OrderStatus,
  newStatus: OrderStatus
): boolean {
  const allowedTransitions = ORDER_STATUS_FLOW[currentStatus];
  return allowedTransitions.includes(newStatus);
}

// Get order by ID
export async function getOrder(orderId: string): Promise<Order | null> {
  const supabase = await createClient();
  const { data, error } = await (supabase as any)
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .single();

  if (error) {
    console.error('Failed to get order:', error);
    return null;
  }

  return data;
}

// Get order with full details (items, customer, etc)
export async function getOrderWithDetails(orderId: string): Promise<any> {
  const supabase = await createClient();
  const { data, error } = await (supabase as any)
    .from('orders')
    .select(`
      *,
      customer:profiles!orders_customer_id_fkey(id, full_name, email, phone),
      items:order_items(
        id,
        product_id,
        variant_id,
        quantity,
        price,
        product:products(id, name, sku),
        variant:product_variants(id, name, sku)
      )
    `)
    .eq('id', orderId)
    .single();

  if (error) {
    console.error('Failed to get order with details:', error);
    return null;
  }

  return data;
}

// Search and filter orders
export async function searchOrders(params: OrderSearchParams): Promise<{
  orders: any[];
  total: number;
}> {
  const supabase = await createClient();
  const limit = params.limit || 50;
  const offset = params.offset || 0;

  let query = (supabase as any)
    .from('orders')
    .select(
      `
      *,
      customer:profiles!orders_customer_id_fkey(id, full_name, email)
    `,
      { count: 'exact' }
    );

  // Apply filters
  if (params.status) {
    query = query.eq('status', params.status);
  }

  if (params.paymentStatus) {
    query = query.eq('payment_status', params.paymentStatus);
  }

  if (params.customerId) {
    query = query.eq('customer_id', params.customerId);
  }

  if (params.startDate) {
    query = query.gte('created_at', params.startDate);
  }

  if (params.endDate) {
    query = query.lte('created_at', params.endDate);
  }

  if (params.minTotal) {
    query = query.gte('total', params.minTotal);
  }

  if (params.maxTotal) {
    query = query.lte('total', params.maxTotal);
  }

  // Add pagination
  query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    console.error('Failed to search orders:', error);
    return { orders: [], total: 0 };
  }

  return { orders: data || [], total: count || 0 };
}

// Update order status
export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  notes?: string
): Promise<Order> {
  const supabase = await createClient();

  // Get current order
  const currentOrder = await getOrder(orderId);
  if (!currentOrder) {
    throw new Error('Order not found');
  }

  // Validate status transition
  if (!canTransitionStatus(currentOrder.status as OrderStatus, newStatus)) {
    throw new Error(
      `Cannot transition from ${currentOrder.status} to ${newStatus}`
    );
  }

  // Update order
  const updateData: any = {
    status: newStatus,
    updated_at: new Date().toISOString(),
  };

  // Add status-specific updates
  if (newStatus === 'shipped') {
    updateData.shipped_at = new Date().toISOString();
  } else if (newStatus === 'delivered') {
    updateData.delivered_at = new Date().toISOString();
  } else if (newStatus === 'cancelled') {
    updateData.cancelled_at = new Date().toISOString();
  }

  const { data, error } = await (supabase as any)
    .from('orders')
    .update(updateData)
    .eq('id', orderId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update order status: ${error.message}`);
  }

  return data;
}

// Get analytics data
export async function getAnalytics(params: {
  startDate?: string;
  endDate?: string;
}): Promise<{
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  ordersByStatus: Record<string, number>;
  revenueByDay: Array<{ date: string; revenue: number }>;
}> {
  const supabase = await createClient();

  let query = (supabase as any).from('orders').select('*');

  if (params.startDate) {
    query = query.gte('created_at', params.startDate);
  }

  if (params.endDate) {
    query = query.lte('created_at', params.endDate);
  }

  const { data: orders, error } = await query;

  if (error) {
    console.error('Failed to get analytics:', error);
    return {
      totalRevenue: 0,
      totalOrders: 0,
      averageOrderValue: 0,
      ordersByStatus: {},
      revenueByDay: [],
    };
  }

  // Calculate metrics
  const totalRevenue = orders.reduce((sum: number, order: any) => sum + order.total, 0);
  const totalOrders = orders.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // Orders by status
  const ordersByStatus: Record<string, number> = {};
  orders.forEach((order: any) => {
    ordersByStatus[order.status] = (ordersByStatus[order.status] || 0) + 1;
  });

  // Revenue by day
  const revenueByDayMap: Record<string, number> = {};
  orders.forEach((order: any) => {
    const date = order.created_at.split('T')[0];
    revenueByDayMap[date] = (revenueByDayMap[date] || 0) + order.total;
  });

  const revenueByDay = Object.entries(revenueByDayMap)
    .map(([date, revenue]) => ({ date, revenue }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    totalRevenue,
    totalOrders,
    averageOrderValue,
    ordersByStatus,
    revenueByDay,
  };
}

// Get top products
export async function getTopProducts(params: {
  startDate?: string;
  endDate?: string;
  limit?: number;
}): Promise<Array<{
  productId: string;
  productName: string;
  totalQuantity: number;
  totalRevenue: number;
}>> {
  const supabase = await createClient();
  const limit = params.limit || 10;

  let query = (supabase as any)
    .from('order_items')
    .select(
      `
      product_id,
      quantity,
      price,
      order:orders!inner(created_at),
      product:products(id, name)
    `
    );

  if (params.startDate) {
    query = query.gte('order.created_at', params.startDate);
  }

  if (params.endDate) {
    query = query.lte('order.created_at', params.endDate);
  }

  const { data: items, error } = await query;

  if (error) {
    console.error('Failed to get top products:', error);
    return [];
  }

  // Aggregate by product
  const productMap: Record<
    string,
    { name: string; quantity: number; revenue: number }
  > = {};

  items.forEach((item: any) => {
    const productId = item.product_id;
    if (!productMap[productId]) {
      productMap[productId] = {
        name: item.product?.name || 'Unknown',
        quantity: 0,
        revenue: 0,
      };
    }
    productMap[productId].quantity += item.quantity;
    productMap[productId].revenue += item.quantity * item.price;
  });

  // Convert to array and sort
  const topProducts = Object.entries(productMap)
    .map(([productId, data]) => ({
      productId,
      productName: data.name,
      totalQuantity: data.quantity,
      totalRevenue: data.revenue,
    }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, limit);

  return topProducts;
}

// Get customer stats
export async function getCustomerStats(customerId: string): Promise<{
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  lastOrderDate: string | null;
}> {
  const supabase = await createClient();

  const { data: orders, error } = await (supabase as any)
    .from('orders')
    .select('*')
    .eq('customer_id', customerId);

  if (error) {
    console.error('Failed to get customer stats:', error);
    return {
      totalOrders: 0,
      totalSpent: 0,
      averageOrderValue: 0,
      lastOrderDate: null,
    };
  }

  const totalOrders = orders.length;
  const totalSpent = orders.reduce((sum: number, order: any) => sum + order.total, 0);
  const averageOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;
  const lastOrderDate =
    totalOrders > 0
      ? orders.sort((a: any, b: any) => b.created_at.localeCompare(a.created_at))[0]
        .created_at
      : null;

  return {
    totalOrders,
    totalSpent,
    averageOrderValue,
    lastOrderDate,
  };
}

// Bulk update order statuses
export async function bulkUpdateOrderStatus(
  orderIds: string[],
  newStatus: OrderStatus
): Promise<{ success: number; failed: number; errors: string[] }> {
  const results = {
    success: 0,
    failed: 0,
    errors: [] as string[],
  };

  for (const orderId of orderIds) {
    try {
      await updateOrderStatus(orderId, newStatus);
      results.success++;
    } catch (error: any) {
      results.failed++;
      results.errors.push(`Order ${orderId}: ${error.message}`);
    }
  }

  return results;
}
