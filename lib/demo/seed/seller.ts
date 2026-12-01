import { HERO_IMAGES } from '@/lib/demo/images';
import { DEMO_USERS } from '@/lib/demo/config';
import { getSeedProducts, type DemoProduct } from '@/lib/demo/seed/catalog';
import { getSeedBookingsForCustomer, getSeedOrdersForCustomer } from '@/lib/demo/seed/extras';

const COMMISSION_RATE = 12;

export function getDefaultSellerProfile() {
  return {
    id: DEMO_USERS.seller.id,
    business_name: 'Blake & Co. Essentials',
    slug: 'blake-co',
    bio: 'Premium home and lifestyle products with fast shipping.',
    website_url: 'https://blake-co.demo.lumina.market',
    logo_url: 'https://i.pravatar.cc/100?u=blake-co',
    banner_url: HERO_IMAGES[0],
    status: 'approved' as const,
    rating: 4.8,
    review_count: 1240,
    total_sales: 89420,
    pending_balance: 3240.5,
    commission_rate: COMMISSION_RATE,
    bank_account_name: 'Jordan Blake',
    bank_account_number: '****4521',
    bank_routing_number: '****0021',
    payout_schedule: 'weekly',
    tax_id: '**-***6789',
    rejection_reason: null as string | null,
  };
}

export function getSeedSellerOrderItems() {
  const orders = getSeedOrdersForCustomer();
  const sellerProducts = getSeedProducts().filter((p) => p.seller_id === DEMO_USERS.seller.id);
  const items: Array<{
    id: string;
    quantity: number;
    total_price: number;
    seller_earnings: number;
    products: { name: string };
    orders: {
      order_number: string;
      status: string;
      created_at: string;
      profiles: { full_name: string; email: string };
    };
  }> = [];

  orders.forEach((order, oi) => {
    order.items?.forEach((item, ii) => {
      const product = sellerProducts.find((p) => p.id === item.product_id) ?? item.product;
      if (!product && !item.product_name) return;
      const total = (item.unit_price ?? 0) * (item.quantity ?? 1);
      const earnings = Math.round(total * (1 - COMMISSION_RATE / 100) * 100) / 100;
      items.push({
        id: `soi-${oi}-${ii}`,
        quantity: item.quantity ?? 1,
        total_price: total,
        seller_earnings: earnings,
        products: { name: item.product_name ?? product?.name ?? 'Product' },
        orders: {
          order_number: order.order_number,
          status: order.status === 'delivered' ? 'completed' : order.status,
          created_at: order.created_at,
          profiles: {
            full_name: DEMO_USERS.customer.full_name,
            email: DEMO_USERS.customer.email,
          },
        },
      });
    });
  });

  // Pad with extra demo line items if catalog overlap is thin
  if (items.length < 6) {
    sellerProducts.slice(0, 6 - items.length).forEach((p, i) => {
      const total = p.base_price * 2;
      items.push({
        id: `soi-pad-${i}`,
        quantity: 2,
        total_price: total,
        seller_earnings: Math.round(total * (1 - COMMISSION_RATE / 100) * 100) / 100,
        products: { name: p.name },
        orders: {
          order_number: `LM-SO-${1000 + i}-${p.sku ?? i}`,
          status: ['pending', 'processing', 'shipped', 'completed'][i % 4],
          created_at: new Date(Date.now() - (i + 1) * 2 * 86400000).toISOString(),
          profiles: {
            full_name: ['Alex Morgan', 'Sam Rivera', 'Jamie Chen'][i % 3],
            email: 'customer@demo.lumina.market',
          },
        },
      });
    });
  }

  return items;
}

export function getSeedSellerBookings() {
  const raw = getSeedBookingsForCustomer();
  return raw.map((b) => {
    const start = new Date(b.booking_slot.start_time);
    return {
      id: b.id,
      status: b.status,
      total_amount: b.booking_slot.price ?? b.product?.base_price ?? 0,
      booking_date: start.toISOString(),
      start_time: start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      services: { name: b.product?.name ?? 'Service' },
      profiles: { full_name: DEMO_USERS.customer.full_name },
      customer_email: DEMO_USERS.customer.email,
    };
  });
}

export function getSeedSellerPayouts() {
  const now = Date.now();
  return [
    {
      id: 'pay-1',
      amount: 2100,
      currency: 'USD',
      payout_method: 'bank_transfer',
      status: 'paid',
      period_start: new Date(now - 21 * 86400000).toISOString(),
      period_end: new Date(now - 14 * 86400000).toISOString(),
      created_at: new Date(now - 14 * 86400000).toISOString(),
      paid_at: new Date(now - 13 * 86400000).toISOString(),
    },
    {
      id: 'pay-2',
      amount: 1850,
      currency: 'USD',
      payout_method: 'bank_transfer',
      status: 'paid',
      period_start: new Date(now - 35 * 86400000).toISOString(),
      period_end: new Date(now - 28 * 86400000).toISOString(),
      created_at: new Date(now - 28 * 86400000).toISOString(),
      paid_at: new Date(now - 27 * 86400000).toISOString(),
    },
    {
      id: 'pay-3',
      amount: 3240.5,
      currency: 'USD',
      payout_method: 'bank_transfer',
      status: 'pending',
      period_start: new Date(now - 7 * 86400000).toISOString(),
      period_end: new Date(now).toISOString(),
      created_at: new Date(now - 1 * 86400000).toISOString(),
      paid_at: null as string | null,
    },
  ];
}

function daysForPeriod(period: string): number {
  if (period === '7d') return 7;
  if (period === '90d') return 90;
  if (period === '1y') return 365;
  return 30;
}

export function getSeedSellerAnalytics(period = '30d') {
  const days = daysForPeriod(period);
  const dailyRevenue: Array<{ date: string; revenue: number; orders: number }> = [];
  let totalRevenue = 0;
  let totalOrders = 0;

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const revenue = Math.round((800 + Math.random() * 2200) * 100) / 100;
    const orders = Math.floor(3 + Math.random() * 12);
    totalRevenue += revenue;
    totalOrders += orders;
    dailyRevenue.push({
      date: d.toISOString().split('T')[0],
      revenue,
      orders,
    });
  }

  const platformFee = Math.round(totalRevenue * (COMMISSION_RATE / 100) * 100) / 100;
  const products = getSeedProducts().filter((p) => p.seller_id === DEMO_USERS.seller.id);

  const reviewTrend = dailyRevenue
    .filter((_, i) => i % Math.max(1, Math.floor(days / 14)) === 0)
    .map((d) => ({
      date: d.date,
      count: Math.floor(Math.random() * 5) + 1,
      avgRating: (4.2 + Math.random() * 0.7).toFixed(1),
    }));

  const payouts = getSeedSellerPayouts();
  const paidPayouts = payouts.filter((p) => p.status === 'paid');

  return {
    revenue: Math.round(totalRevenue * 100) / 100,
    earnings: {
      net: Math.round((totalRevenue - platformFee) * 100) / 100,
      platformFee,
    },
    orderCount: totalOrders,
    avgRating: 4.8,
    totalReviews: 1240,
    dailyRevenue,
    topProducts: products.slice(0, 5).map((p, i) => ({
      productName: p.name,
      revenue: Math.round((1200 - i * 180 + Math.random() * 200) * 100) / 100,
      quantity: 40 - i * 6,
    })),
    reviewTrend,
    payouts: {
      totalPaidOut: paidPayouts.reduce((s, p) => s + p.amount, 0),
      recent: payouts.slice(0, 5),
      chart: paidPayouts.map((p) => ({
        date: p.created_at.split('T')[0],
        amount: p.amount,
      })),
    },
    period,
  };
}

export function getSellerStats(session: { sellerProducts: DemoProduct[]; sellerProfile: ReturnType<typeof getDefaultSellerProfile> }) {
  const items = getSeedSellerOrderItems();
  const pendingOrders = items.filter((i) => ['pending', 'processing'].includes(i.orders.status)).length;
  return {
    totalRevenue: session.sellerProfile.total_sales,
    totalOrders: items.length + 280,
    pendingOrders,
    activeProducts: session.sellerProducts.filter((p) => p.is_active !== false).length,
    pendingBalance: session.sellerProfile.pending_balance,
    averageRating: session.sellerProfile.rating,
    reviewCount: session.sellerProfile.review_count,
  };
}
