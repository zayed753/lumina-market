import { DEMO_USERS } from '@/lib/demo/config';
import { getSeedProducts } from '@/lib/demo/seed/catalog';
import {
  getSeedBookingsForCustomer,
  getSeedHeroSlides,
  getSeedOrdersForCustomer,
  getSeedSellers,
} from '@/lib/demo/seed/extras';
import { getSeedReturns, getSeedSupportTickets } from '@/lib/demo/seed/account';

function daysForPeriod(period: string): number {
  if (period === '7d') return 7;
  if (period === '90d') return 90;
  if (period === '1y') return 365;
  return 30;
}

export function getDefaultFlashSales() {
  const now = Date.now();
  return [
    {
      id: 'fs-1',
      name: 'Electronics Flash Sale',
      description: '25% off select electronics — limited time',
      discount_type: 'percentage' as const,
      discount_value: 25,
      starts_at: new Date(now - 86400000).toISOString(),
      ends_at: new Date(now + 3 * 86400000).toISOString(),
      is_active: true,
      max_uses: 500,
      uses_count: 142,
    },
    {
      id: 'fs-2',
      name: 'Weekend Wellness',
      description: '$15 off beauty & wellness services',
      discount_type: 'fixed' as const,
      discount_value: 15,
      starts_at: new Date(now + 2 * 86400000).toISOString(),
      ends_at: new Date(now + 5 * 86400000).toISOString(),
      is_active: true,
      max_uses: null,
      uses_count: 0,
    },
  ];
}

export function getAdminSellers() {
  const profileMap: Record<string, { full_name: string; email: string }> = {
    'demo-seller-001': { full_name: 'Jordan Blake', email: DEMO_USERS.seller.email },
    'demo-seller-002': { full_name: 'Nova Tech Team', email: 'nova@demo.lumina.market' },
    'demo-seller-003': { full_name: 'Verdant Wellness', email: 'wellness@demo.lumina.market' },
    'demo-seller-004': { full_name: 'Pending Crafts', email: 'crafts@demo.lumina.market' },
  };
  return getSeedSellers().map((s) => ({
    ...s,
    profiles: profileMap[s.id] ?? { full_name: s.business_name, email: 'seller@demo.lumina.market' },
  }));
}

export function getAdminReturns() {
  return getSeedReturns().map((r) => ({
    ...r,
    profiles: {
      full_name: DEMO_USERS.customer.full_name,
      email: DEMO_USERS.customer.email,
    },
    orders: {
      order_number: r.orders.order_number,
      total_amount: r.refund_amount ?? 74.5,
    },
  }));
}

export function getAdminCustomers() {
  const now = Date.now();
  return [
    {
      id: DEMO_USERS.customer.id,
      full_name: DEMO_USERS.customer.full_name,
      email: DEMO_USERS.customer.email,
      phone: DEMO_USERS.customer.phone,
      created_at: new Date(now - 180 * 86400000).toISOString(),
      stats: { totalOrders: 12, totalSpent: 1240 },
    },
    {
      id: 'cust-2',
      full_name: 'Sam Rivera',
      email: 'sam@example.com',
      phone: '+1 (555) 014-3301',
      created_at: new Date(now - 90 * 86400000).toISOString(),
      stats: { totalOrders: 5, totalSpent: 420 },
    },
    {
      id: 'cust-3',
      full_name: 'Jamie Chen',
      email: 'jamie@example.com',
      phone: '+1 (555) 014-3302',
      created_at: new Date(now - 240 * 86400000).toISOString(),
      stats: { totalOrders: 18, totalSpent: 2890 },
    },
    {
      id: 'cust-4',
      full_name: 'Riley Brooks',
      email: 'riley@example.com',
      phone: null,
      created_at: new Date(now - 14 * 86400000).toISOString(),
      stats: { totalOrders: 2, totalSpent: 156 },
    },
    {
      id: 'cust-5',
      full_name: 'Morgan Lee',
      email: 'morgan@example.com',
      phone: '+1 (555) 014-3303',
      created_at: new Date(now - 60 * 86400000).toISOString(),
      stats: { totalOrders: 8, totalSpent: 890 },
    },
  ];
}

export function getAdminOrders() {
  return getSeedOrdersForCustomer().map((o) => ({
    id: o.id,
    order_number: o.order_number,
    status: o.status,
    payment_status: o.payment_status,
    total: o.total_amount,
    created_at: o.created_at,
    customer: {
      full_name: DEMO_USERS.customer.full_name,
      email: DEMO_USERS.customer.email,
    },
  }));
}

export function getAdminBookings() {
  return getSeedBookingsForCustomer().map((b) => ({
    id: b.id,
    status: b.status,
    start_time: b.booking_slot.start_time,
    end_time: b.booking_slot.end_time,
    customer: {
      full_name: DEMO_USERS.customer.full_name,
      email: DEMO_USERS.customer.email,
    },
    slot: { name: b.product?.name ?? 'Service' },
  }));
}

export function getAdminSupportTickets() {
  return getSeedSupportTickets().map((t) => ({
    ...t,
    profiles: {
      full_name: DEMO_USERS.customer.full_name,
      email: DEMO_USERS.customer.email,
    },
  }));
}

export function getAdminInventory() {
  return getSeedProducts()
    .filter((p) => p.product_type === 'physical')
    .slice(0, 20)
    .map((p, i) => ({
      id: `inv-${p.id}`,
      quantity: p.stock_quantity,
      low_stock_threshold: 15,
      product: { name: p.name, sku: p.sku },
      variant: i % 4 === 0 ? { name: 'Default', sku: p.sku } : null,
    }));
}

export function getSeedAdminAnalytics(period = '30d') {
  const days = daysForPeriod(period);
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);

  const byDay: Array<{ date: string; revenue: number; orders: number }> = [];
  let totalRevenue = 0;
  let totalOrders = 0;

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const revenue = Math.round((12000 + Math.random() * 8000) * 100) / 100;
    const orders = Math.floor(40 + Math.random() * 30);
    totalRevenue += revenue;
    totalOrders += orders;
    byDay.push({ date: d.toISOString().split('T')[0], revenue, orders });
  }

  const products = getSeedProducts();
  const lowStock = products
    .filter((p) => p.stock_quantity < 20)
    .slice(0, 6)
    .map((p) => ({
      productName: p.name,
      quantity: p.stock_quantity,
      threshold: 15,
    }));

  const recentOrders = getAdminOrders().map((o) => ({
    id: o.id,
    order_number: o.order_number,
    customer_name: o.customer.full_name,
    customer_email: o.customer.email,
    total: o.total,
    status: o.status,
    payment_status: o.payment_status,
    created_at: o.created_at,
  }));

  return {
    period: {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      label: period,
    },
    revenue: {
      total: Math.round(totalRevenue * 100) / 100,
      avgOrderValue: totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0,
      byDay,
      couponUsageRate: 18.4,
      couponOrderCount: Math.floor(totalOrders * 0.18),
    },
    orders: {
      total: totalOrders,
      byStatus: {
        pending: Math.floor(totalOrders * 0.08),
        processing: Math.floor(totalOrders * 0.15),
        shipped: Math.floor(totalOrders * 0.22),
        delivered: Math.floor(totalOrders * 0.48),
        cancelled: Math.floor(totalOrders * 0.05),
        refunded: Math.floor(totalOrders * 0.02),
      },
      fulfillmentRate: 92,
      returnRate: 4.2,
    },
    customers: {
      total: 6420,
      newInPeriod: Math.floor(days * 4.5),
      returningInPeriod: Math.floor(days * 12),
    },
    products: {
      topSellers: products.slice(0, 8).map((p, i) => ({
        productName: p.name,
        revenue: Math.round((15000 - i * 1200 + Math.random() * 500) * 100) / 100,
        quantity: 120 - i * 10,
      })),
      lowStock,
    },
    bookings: {
      total: 186,
      revenue: 24850,
      byStatus: { confirmed: 72, completed: 98, pending: 12, cancelled: 4 },
      cancellationRate: 2.1,
    },
    marketing: {
      referralConversions: 84,
      couponUsageRate: 18.4,
    },
    recentOrders,
  };
}

export function getDefaultHeroSlides() {
  return getSeedHeroSlides();
}
