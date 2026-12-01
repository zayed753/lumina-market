import { createClient } from '@/lib/supabase/server';
import { requireSeller } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const period = searchParams.get('period') ?? '30d';
  const days = period === '7d' ? 7 : period === '90d' ? 90 : period === '1y' ? 365 : 30;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const supabase = await createClient();

  // Revenue and order items for period
  const { data: items } = await supabase
    .from('order_items')
    .select('total_price, seller_earnings, quantity, products(name), orders(created_at, status, payment_status)')
    .eq('seller_id', user.id)
    .gte('orders.created_at', since);

  const paidItems = (items ?? []).filter(i => (i.orders as any)?.payment_status === 'paid');
  const revenue = paidItems.reduce((sum, i) => sum + (i.total_price ?? 0), 0);
  const orderCount = paidItems.length;

  // Top products
  const productMap = new Map<string, { productName: string; revenue: number; quantity: number }>();
  for (const item of paidItems) {
    const name = (item.products as any)?.name ?? 'Unknown';
    const existing = productMap.get(name) ?? { productName: name, revenue: 0, quantity: 0 };
    productMap.set(name, {
      ...existing,
      revenue: existing.revenue + (item.total_price ?? 0),
      quantity: existing.quantity + (item.quantity ?? 0),
    });
  }
  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // Daily revenue chart
  const dailyMap = new Map<string, { date: string; orders: number; revenue: number }>();
  for (const item of paidItems) {
    const date = (item.orders as any)?.created_at?.split('T')[0];
    if (!date) continue;
    const existing = dailyMap.get(date) ?? { date, orders: 0, revenue: 0 };
    dailyMap.set(date, {
      ...existing,
      orders: existing.orders + 1,
      revenue: existing.revenue + (item.total_price ?? 0),
    });
  }
  const dailyRevenue = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  // Earnings breakdown (seller_earnings vs platform fee)
  const totalEarnings = paidItems.reduce((sum, i) => sum + (i.seller_earnings ?? i.total_price ?? 0), 0);
  const platformFee = revenue - totalEarnings;

  // Average rating from seller profile
  const { data: profileRating } = await supabase
    .from('seller_profiles')
    .select('rating, total_reviews')
    .eq('id', user.id)
    .single();

  // Reviews over time
  const { data: reviewsRaw } = await supabase
    .from('reviews')
    .select('rating, created_at, products!inner(seller_id)')
    .eq('products.seller_id', user.id)
    .gte('created_at', since)
    .order('created_at', { ascending: true });

  const reviewsByDay = new Map<string, { date: string; count: number; avgRating: number; total: number }>();
  for (const r of reviewsRaw ?? []) {
    const date = r.created_at.split('T')[0];
    const ex = reviewsByDay.get(date) ?? { date, count: 0, avgRating: 0, total: 0 };
    reviewsByDay.set(date, { date, count: ex.count + 1, total: ex.total + r.rating, avgRating: 0 });
  }
  const reviewTrend = Array.from(reviewsByDay.values())
    .map(d => ({ ...d, avgRating: d.count > 0 ? Math.round((d.total / d.count) * 10) / 10 : 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Payout history
  const { data: payouts } = await supabase
    .from('seller_payouts')
    .select('amount, status, created_at, payout_date')
    .eq('seller_id', user.id)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(10);

  const totalPaidOut = (payouts ?? [])
    .filter(p => p.status === 'completed')
    .reduce((s, p) => s + (p.amount ?? 0), 0);

  const payoutByDay = new Map<string, number>();
  for (const p of payouts ?? []) {
    if (p.status !== 'completed') continue;
    const date = p.created_at.split('T')[0];
    payoutByDay.set(date, (payoutByDay.get(date) ?? 0) + (p.amount ?? 0));
  }
  const payoutChart = Array.from(payoutByDay.entries())
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return NextResponse.json({
    revenue,
    orderCount,
    earnings: { net: totalEarnings, platformFee },
    avgRating: profileRating?.rating ?? 0,
    totalReviews: profileRating?.total_reviews ?? 0,
    topProducts,
    dailyRevenue,
    reviewTrend,
    payouts: {
      recent: payouts ?? [],
      totalPaidOut,
      chart: payoutChart,
    },
  });
}
