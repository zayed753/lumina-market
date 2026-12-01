import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';

function periodDates(period: string): { startDate: string; endDate: string } {
  const now = new Date();
  const endDate = now.toISOString();
  const days =
    period === '7d' ? 7 :
      period === '30d' ? 30 :
        period === '90d' ? 90 :
          period === '1y' ? 365 : 30;
  const start = new Date(now);
  start.setDate(start.getDate() - days);
  return { startDate: start.toISOString(), endDate };
}

// GET /api/admin/analytics?period=30d|7d|90d|1y
// Optional override: startDate and endDate query params
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const period = sp.get('period') ?? '30d';
  const { startDate: defaultStart, endDate: defaultEnd } = periodDates(period);
  const startDate = sp.get('startDate') ?? defaultStart;
  const endDate = sp.get('endDate') ?? defaultEnd;

  const supabase = await createClient();

  // --- Orders ---
  const { data: orders } = await supabase
    .from('orders')
    .select('id, total, status, payment_status, fulfillment_status, customer_id, created_at, coupon_code')
    .gte('created_at', startDate)
    .lte('created_at', endDate);

  type OrderRow = {
    payment_status: string;
    total?: number | null;
    status: string;
    created_at: string;
    customer_id?: string | null;
    coupon_code?: string | null;
  };
  const safeOrders = (orders ?? []) as OrderRow[];

  const totalRevenue = safeOrders
    .filter((o) => o.payment_status === 'paid')
    .reduce((s, o) => s + (o.total ?? 0), 0);
  const totalOrders = safeOrders.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / safeOrders.filter((o) => o.payment_status === 'paid').length || 0 : 0;

  const ordersByStatus: Record<string, number> = {};
  for (const o of safeOrders) {
    ordersByStatus[o.status] = (ordersByStatus[o.status] ?? 0) + 1;
  }

  const fulfillmentRate = totalOrders > 0
    ? Math.round(((ordersByStatus['delivered'] ?? 0) / totalOrders) * 100)
    : 0;
  const returnRate = totalOrders > 0
    ? Math.round(((ordersByStatus['refunded'] ?? 0) / totalOrders) * 100)
    : 0;

  // Revenue by day
  const revenueByDayMap = new Map<string, number>();
  const ordersByDayMap = new Map<string, number>();
  for (const o of safeOrders) {
    const date = o.created_at.split('T')[0];
    if (o.payment_status === 'paid') {
      revenueByDayMap.set(date, (revenueByDayMap.get(date) ?? 0) + (o.total ?? 0));
    }
    ordersByDayMap.set(date, (ordersByDayMap.get(date) ?? 0) + 1);
  }
  const revenueByDay = Array.from(revenueByDayMap.entries())
    .map(([date, revenue]) => ({ date, revenue, orders: ordersByDayMap.get(date) ?? 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Coupon usage
  const couponCount = safeOrders.filter(o => o.coupon_code).length;
  const couponRate = totalOrders > 0 ? Math.round((couponCount / totalOrders) * 100) : 0;

  // --- Customers ---
  // All time unique customers (for new vs returning within period)
  const { count: totalCustomers } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'customer');

  const { count: newCustomers } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'customer')
    .gte('created_at', startDate)
    .lte('created_at', endDate);

  // --- Top Products ---
  const { data: orderItems } = await supabase
    .from('order_items')
    .select('product_id, product_name, quantity, total_price, orders!inner(created_at, payment_status)')
    .gte('orders.created_at', startDate)
    .lte('orders.created_at', endDate);

  const productMap = new Map<string, { productName: string; revenue: number; quantity: number }>();
  for (const item of orderItems ?? []) {
    const order = item.orders as any;
    if (order?.payment_status !== 'paid') continue;
    const key = item.product_id ?? item.product_name;
    const existing = productMap.get(key) ?? { productName: item.product_name, revenue: 0, quantity: 0 };
    productMap.set(key, {
      productName: item.product_name,
      revenue: existing.revenue + (item.total_price ?? 0),
      quantity: existing.quantity + (item.quantity ?? 0),
    });
  }
  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  // --- Low Stock ---
  const { data: lowStockItems } = await supabase
    .from('inventory')
    .select('product_id, quantity, low_stock_threshold, products(name)')
    .filter('quantity', 'lte', 5);
  // Fallback: just fetch low stock manually
  const { data: inventoryRaw } = await supabase
    .from('inventory')
    .select('product_id, quantity, low_stock_threshold, products(name)')
    .lte('quantity', 10);
  const lowStock = ((inventoryRaw ?? []) as Array<{ quantity: number; low_stock_threshold?: number; products?: { name?: string } }>)
    .filter((i) => i.quantity <= (i.low_stock_threshold ?? 5))
    .map((i) => ({ productName: i.products?.name ?? 'Unknown', quantity: i.quantity, threshold: i.low_stock_threshold }))
    .slice(0, 10);

  // --- Bookings ---
  const { data: bookings } = await supabase
    .from('bookings')
    .select('id, status, total_price, created_at')
    .gte('created_at', startDate)
    .lte('created_at', endDate);

  type BookingRow = { status: string; total_price?: number | null };
  const safeBookings = (bookings ?? []) as BookingRow[];
  const bookingRevenue = safeBookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((s, b) => s + (b.total_price ?? 0), 0);
  const bookingsByStatus: Record<string, number> = {};
  for (const b of safeBookings) {
    bookingsByStatus[b.status] = (bookingsByStatus[b.status] ?? 0) + 1;
  }
  const bookingCancellationRate = safeBookings.length > 0
    ? Math.round(((bookingsByStatus['cancelled'] ?? 0) / safeBookings.length) * 100)
    : 0;

  // --- Referrals ---
  const { count: referralConversions } = await supabase
    .from('referral_uses')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', startDate)
    .lte('created_at', endDate);

  // --- Recent orders for live feed ---
  const { data: recentOrders } = await supabase
    .from('orders')
    .select('id, order_number, customer_name, customer_email, total, status, payment_status, created_at')
    .order('created_at', { ascending: false })
    .limit(10);

  return NextResponse.json({
    period: { startDate, endDate, label: period },
    revenue: {
      total: totalRevenue,
      avgOrderValue: Math.round(avgOrderValue * 100) / 100,
      byDay: revenueByDay,
      couponUsageRate: couponRate,
      couponOrderCount: couponCount,
    },
    orders: {
      total: totalOrders,
      byStatus: ordersByStatus,
      fulfillmentRate,
      returnRate,
    },
    customers: {
      total: totalCustomers ?? 0,
      newInPeriod: newCustomers ?? 0,
      returningInPeriod: Math.max(0, totalOrders - (newCustomers ?? 0)),
    },
    products: {
      topSellers: topProducts,
      lowStock,
    },
    bookings: {
      total: safeBookings.length,
      revenue: bookingRevenue,
      byStatus: bookingsByStatus,
      cancellationRate: bookingCancellationRate,
    },
    marketing: {
      referralConversions: referralConversions ?? 0,
      couponUsageRate: couponRate,
    },
    recentOrders: recentOrders ?? [],
  });
}
