import { getSeedOrdersForCustomer } from '@/lib/demo/seed/extras';
import { getSeedProducts } from '@/lib/demo/seed/catalog';

export function getSeedSupportTickets() {
  const now = Date.now();
  return [
    {
      id: 'tkt-1',
      subject: 'Where is my order?',
      description: 'I placed order LM-20250608-C3D4 three days ago and tracking has not updated.',
      status: 'in_progress',
      priority: 'normal',
      category: 'shipping',
      created_at: new Date(now - 2 * 86400000).toISOString(),
      assigned_admin_name: 'Taylor Reed',
      ticket_messages: [{ count: 3 }],
    },
    {
      id: 'tkt-2',
      subject: 'Wrong item received',
      description: 'Received a different color than ordered. Would like to exchange.',
      status: 'waiting_customer',
      priority: 'high',
      category: 'product',
      created_at: new Date(now - 5 * 86400000).toISOString(),
      assigned_admin_name: 'Support Team',
      ticket_messages: [{ count: 2 }],
    },
    {
      id: 'tkt-3',
      subject: 'Billing question',
      description: 'I was charged twice for the same subscription.',
      status: 'resolved',
      priority: 'low',
      category: 'billing',
      created_at: new Date(now - 12 * 86400000).toISOString(),
      assigned_admin_name: 'Taylor Reed',
      ticket_messages: [{ count: 4 }],
    },
  ];
}

export function getSeedTicketMessages(ticketId: string) {
  const base = new Date(Date.now() - 86400000);
  const threads: Record<string, Array<{ message: string; is_customer: boolean; created_at: string }>> = {
    'tkt-1': [
      { message: 'Hi, my tracking number has not updated in 48 hours.', is_customer: true, created_at: base.toISOString() },
      { message: 'Thanks for reaching out! I have escalated this to our carrier partner.', is_customer: false, created_at: new Date(base.getTime() + 3600000).toISOString() },
      { message: 'Great, please keep me posted.', is_customer: true, created_at: new Date(base.getTime() + 7200000).toISOString() },
    ],
    'tkt-2': [
      { message: 'I ordered Midnight Blue but received Graphite Gray.', is_customer: true, created_at: base.toISOString() },
      { message: 'Sorry about that! Can you share a photo of the item label?', is_customer: false, created_at: new Date(base.getTime() + 1800000).toISOString() },
    ],
    'tkt-3': [
      { message: 'I see duplicate charges on my card.', is_customer: true, created_at: base.toISOString() },
      { message: 'We issued a refund for the duplicate. It should appear in 3–5 days.', is_customer: false, created_at: new Date(base.getTime() + 86400000).toISOString() },
    ],
  };
  return threads[ticketId] ?? [
    { message: 'Thanks for contacting Lumina Market support.', is_customer: false, created_at: new Date().toISOString() },
  ];
}

export function getSeedReturns() {
  const orders = getSeedOrdersForCustomer();
  return [
    {
      id: 'ret-1',
      status: 'approved',
      reason: 'Item did not fit as expected',
      refund_amount: 74.5,
      notes: 'Return label sent via email',
      created_at: new Date(Date.now() - 6 * 86400000).toISOString(),
      orders: { order_number: orders[1]?.order_number ?? 'LM-DEMO' },
    },
    {
      id: 'ret-2',
      status: 'requested',
      reason: 'Changed my mind',
      refund_amount: null,
      notes: null,
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
      orders: { order_number: orders[0]?.order_number ?? 'LM-DEMO' },
    },
  ];
}

export function getSeedSubscriptions() {
  const coffee = getSeedProducts().find((p) => p.slug.includes('coffee')) ?? getSeedProducts()[0];
  const beans = getSeedProducts().find((p) => p.product_type === 'physical') ?? getSeedProducts()[1];
  const now = Date.now();
  return [
    {
      id: 'sub-1',
      status: 'active',
      plan: 'monthly',
      product: { id: beans.id, name: beans.name, slug: beans.slug },
      price_amount: 24.99,
      currency: 'USD',
      next_billing_date: new Date(now + 18 * 86400000).toISOString(),
      billing_history: [
        { id: 'bh-1', billed_at: new Date(now - 12 * 86400000).toISOString(), status: 'paid', amount: 24.99, currency: 'USD' },
        { id: 'bh-2', billed_at: new Date(now - 42 * 86400000).toISOString(), status: 'paid', amount: 24.99, currency: 'USD' },
      ],
    },
    {
      id: 'sub-2',
      status: 'paused',
      plan: 'annual',
      product: { id: coffee.id, name: 'Wellness Box Subscription', slug: coffee.slug },
      price_amount: 199.0,
      currency: 'USD',
      next_billing_date: new Date(now + 120 * 86400000).toISOString(),
      billing_history: [
        { id: 'bh-3', billed_at: new Date(now - 90 * 86400000).toISOString(), status: 'paid', amount: 199.0, currency: 'USD' },
      ],
    },
  ];
}

export function getSeedStoreCreditTransactions() {
  const now = Date.now();
  return [
    { id: 'sc-1', amount: 15.0, reason: 'referral', order_id: null, created_at: new Date(now - 20 * 86400000).toISOString() },
    { id: 'sc-2', amount: 10.0, reason: 'promotion', order_id: null, created_at: new Date(now - 10 * 86400000).toISOString() },
    { id: 'sc-3', amount: -5.0, reason: 'order_payment', order_id: 'ord-demo-001', created_at: new Date(now - 3 * 86400000).toISOString() },
  ];
}

export function getSeedLoyaltyTransactions() {
  const now = Date.now();
  return [
    { id: 'lt-1', event_type: 'purchase', points_delta: 189, description: 'Order LM-20250601-A1B2', order_id: 'ord-demo-001', created_at: new Date(now - 14 * 86400000).toISOString() },
    { id: 'lt-2', event_type: 'review', points_delta: 50, description: 'Product review bonus', order_id: null, created_at: new Date(now - 10 * 86400000).toISOString() },
    { id: 'lt-3', event_type: 'referral', points_delta: 200, description: 'Friend first purchase', order_id: null, created_at: new Date(now - 7 * 86400000).toISOString() },
    { id: 'lt-4', event_type: 'signup', points_delta: 100, description: 'Welcome bonus', order_id: null, created_at: new Date(now - 60 * 86400000).toISOString() },
    { id: 'lt-5', event_type: 'redeem', points_delta: -100, description: 'Redeemed for store credit', order_id: null, created_at: new Date(now - 2 * 86400000).toISOString() },
  ];
}

export function getSeedReferralUses() {
  return [
    { id: 'ru-1', bonus_awarded: true, created_at: new Date(Date.now() - 12 * 86400000).toISOString() },
    { id: 'ru-2', bonus_awarded: true, created_at: new Date(Date.now() - 25 * 86400000).toISOString() },
    { id: 'ru-3', bonus_awarded: false, created_at: new Date(Date.now() - 2 * 86400000).toISOString() },
  ];
}

export const LOYALTY_TIERS = {
  bronze: { min: 0, max: 999, perks: ['1 pt per $1', 'Birthday coupon'] },
  silver: { min: 1000, max: 2499, perks: ['1.25 pts per $1', 'Free shipping twice a year'] },
  gold: { min: 2500, max: 4999, perks: ['1.5 pts per $1', 'Early access to sales'] },
  platinum: { min: 5000, max: null, perks: ['2 pts per $1', 'Dedicated support line'] },
};

export const DEFAULT_NOTIFICATION_PREFS = {
  email_orders: true,
  email_promotions: true,
  email_reviews: true,
  email_loyalty: true,
  email_support: true,
  push_orders: true,
  push_promotions: false,
  sms_orders: false,
  sms_promotions: false,
};

export function getDefaultAddresses() {
  return [
    {
      id: 'addr-1',
      label: 'Home',
      full_name: 'Alex Morgan',
      phone: '+1 (555) 014-2001',
      address_line1: '742 Lumina Boulevard',
      address_line2: 'Apt 4B',
      city: 'San Francisco',
      state: 'CA',
      postal_code: '94102',
      country: 'US',
      is_default: true,
    },
    {
      id: 'addr-2',
      label: 'Work',
      full_name: 'Alex Morgan',
      phone: '+1 (555) 014-2001',
      address_line1: '100 Market Street',
      address_line2: 'Suite 300',
      city: 'San Francisco',
      state: 'CA',
      postal_code: '94105',
      country: 'US',
      is_default: false,
    },
  ];
}
