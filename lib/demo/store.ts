'use client';

import { DEMO_STORAGE_KEY, DEMO_USERS, type DemoRole } from '@/lib/demo/config';
import {
  getDefaultAddresses,
  getSeedLoyaltyTransactions,
  getSeedReferralUses,
  getSeedReturns,
  getSeedStoreCreditTransactions,
  getSeedSubscriptions,
  getSeedSupportTickets,
  DEFAULT_NOTIFICATION_PREFS,
} from '@/lib/demo/seed/account';
import {
  getSeedBookingsForCustomer,
  getSeedNotifications,
  getSeedOrdersForCustomer,
} from '@/lib/demo/seed/extras';
import {
  getAdminBookings,
  getAdminCustomers,
  getAdminInventory,
  getAdminOrders,
  getAdminReturns,
  getAdminSellers,
  getAdminSupportTickets,
  getDefaultFlashSales,
  getDefaultHeroSlides,
} from '@/lib/demo/seed/admin';
import { getDefaultSellerProfile } from '@/lib/demo/seed/seller';
import { getSeedProducts, type DemoProduct } from '@/lib/demo/seed/catalog';

export interface DemoCartItem {
  id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  product?: DemoProduct;
}

export interface DemoSession {
  user: (typeof DEMO_USERS)[DemoRole] | null;
  cart: DemoCartItem[];
  wishlist: string[];
  orders: ReturnType<typeof getSeedOrdersForCustomer>;
  bookings: ReturnType<typeof getSeedBookingsForCustomer>;
  notifications: ReturnType<typeof getSeedNotifications>;
  recentlyViewed: string[];
  addresses: Array<{
    id: string;
    label: string;
    full_name: string;
    phone?: string;
    address_line1: string;
    address_line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    is_default: boolean;
  }>;
  loyalty: { points_balance: number; lifetime_earned: number; tier: string };
  loyaltyTransactions: ReturnType<typeof getSeedLoyaltyTransactions>;
  storeCredit: number;
  storeCreditTransactions: ReturnType<typeof getSeedStoreCreditTransactions>;
  returns: ReturnType<typeof getSeedReturns>;
  supportTickets: ReturnType<typeof getSeedSupportTickets>;
  ticketMessages: Record<string, Array<{ id: string; message: string; is_customer: boolean; created_at: string }>>;
  subscriptions: ReturnType<typeof getSeedSubscriptions>;
  referralUses: ReturnType<typeof getSeedReferralUses>;
  notificationPrefs: typeof DEFAULT_NOTIFICATION_PREFS;
  twoFactorEnabled: boolean;
  sellerProducts: DemoProduct[];
  sellerProfile: ReturnType<typeof getDefaultSellerProfile>;
  heroSlides: ReturnType<typeof getDefaultHeroSlides>;
  flashSales: ReturnType<typeof getDefaultFlashSales>;
  adminSellers: ReturnType<typeof getAdminSellers>;
  adminReturns: ReturnType<typeof getAdminReturns>;
  adminOrders: ReturnType<typeof getAdminOrders>;
  adminBookings: ReturnType<typeof getAdminBookings>;
  adminSupportTickets: ReturnType<typeof getAdminSupportTickets>;
  adminInventory: ReturnType<typeof getAdminInventory>;
  adminCustomers: ReturnType<typeof getAdminCustomers>;
}

function defaultSession(): DemoSession {
  const customerId = DEMO_USERS.customer.id;
  return {
    user: null,
    cart: [],
    wishlist: getSeedProducts()
      .filter((p) => p.is_featured)
      .slice(0, 5)
      .map((p) => p.id),
    orders: getSeedOrdersForCustomer(),
    bookings: getSeedBookingsForCustomer(),
    notifications: getSeedNotifications(customerId),
    recentlyViewed: [],
    addresses: getDefaultAddresses(),
    loyalty: { points_balance: 2450, lifetime_earned: 5200, tier: 'gold' },
    loyaltyTransactions: getSeedLoyaltyTransactions(),
    storeCredit: 25.0,
    storeCreditTransactions: getSeedStoreCreditTransactions(),
    returns: getSeedReturns(),
    supportTickets: getSeedSupportTickets(),
    ticketMessages: {},
    subscriptions: getSeedSubscriptions(),
    referralUses: getSeedReferralUses(),
    notificationPrefs: { ...DEFAULT_NOTIFICATION_PREFS },
    twoFactorEnabled: false,
    sellerProducts: getSeedProducts().filter((p) => p.seller_id === DEMO_USERS.seller.id).slice(0, 12),
    sellerProfile: getDefaultSellerProfile(),
    heroSlides: getDefaultHeroSlides(),
    flashSales: getDefaultFlashSales(),
    adminSellers: getAdminSellers(),
    adminReturns: getAdminReturns(),
    adminOrders: getAdminOrders(),
    adminBookings: getAdminBookings(),
    adminSupportTickets: getAdminSupportTickets(),
    adminInventory: getAdminInventory(),
    adminCustomers: getAdminCustomers(),
  };
}

export function loadDemoSession(): DemoSession {
  if (typeof window === 'undefined') return defaultSession();
  try {
    const raw = sessionStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return defaultSession();
    const parsed = JSON.parse(raw) as DemoSession;
    return { ...defaultSession(), ...parsed };
  } catch {
    return defaultSession();
  }
}

export function saveDemoSession(session: DemoSession): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(session));
  window.dispatchEvent(new CustomEvent('lumina-demo-session'));
}

export function resetDemoSession(): DemoSession {
  const session = defaultSession();
  saveDemoSession(session);
  return session;
}

export function enterDemoRole(session: DemoSession, role: DemoRole): DemoSession {
  const user = { ...DEMO_USERS[role] };
  const next: DemoSession = {
    ...session,
    user,
    notifications: getSeedNotifications(user.id),
  };
  saveDemoSession(next);
  return next;
}

export function exitDemoUser(session: DemoSession): DemoSession {
  const next: DemoSession = { ...session, user: null };
  saveDemoSession(next);
  return next;
}

export function enrichCart(cart: DemoCartItem[]): DemoCartItem[] {
  return cart.map((item) => ({
    ...item,
    product: getSeedProductByIdSafe(item.product_id),
  }));
}

function getSeedProductByIdSafe(id: string): DemoProduct | undefined {
  return getSeedProducts().find((p) => p.id === id);
}

export function cartItemCount(session: DemoSession): number {
  return session.cart.reduce((sum, i) => sum + i.quantity, 0);
}
