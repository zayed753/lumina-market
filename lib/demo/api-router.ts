'use client';

/**
 * Client-side API router for demo mode.
 * Intercepts fetch('/api/...') and returns mock responses from sessionStorage.
 */

import { DEMO_USERS } from '@/lib/demo/config';
import {
  filterDemoProducts,
  getDemoCategories,
  getDemoHeroSlides,
  getDemoProductBySlug,
} from '@/lib/demo/data';
import { getSeedProducts } from '@/lib/demo/seed/catalog';
import {
  getSeedBookingsForCustomer,
  getSeedOrdersForCustomer,
  getSeedProductQuestions,
  getSeedReviews,
  getSeedSellers,
  getSeedSocialPosts,
} from '@/lib/demo/seed/extras';
import {
  getSeedTicketMessages,
  LOYALTY_TIERS,
} from '@/lib/demo/seed/account';
import {
  getSeedAdminAnalytics,
} from '@/lib/demo/seed/admin';
import {
  getSeedSellerAnalytics,
  getSeedSellerBookings,
  getSeedSellerOrderItems,
  getSeedSellerPayouts,
  getSellerStats,
} from '@/lib/demo/seed/seller';
import {
  cartItemCount,
  enrichCart,
  enterDemoRole,
  exitDemoUser,
  loadDemoSession,
  saveDemoSession,
  type DemoCartItem,
  type DemoSession,
} from '@/lib/demo/store';
import type { DemoRole } from '@/lib/demo/config';
import { getDemoBookingSlots, getDemoShippingMethods } from '@/lib/demo/fallbacks';

function wishlistItems(session: DemoSession) {
  return session.wishlist
    .map((id) => {
      const p = getSeedProducts().find((prod) => prod.id === id);
      if (!p) return null;
      return {
        id: `wl-${p.id}`,
        product_id: p.id,
        products: {
          id: p.id,
          name: p.name,
          slug: p.slug,
          base_price: p.base_price,
          images: p.product_images?.map((img) => img.image_url) ?? [],
          product_categories: p.product_categories,
          review_count: p.review_count,
          average_rating: p.average_rating,
        },
      };
    })
    .filter(Boolean);
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function requireUser(session: DemoSession): Response | null {
  if (!session.user) return json({ error: 'Authentication required' }, 401);
  return null;
}

function requireSeller(session: DemoSession): Response | null {
  if (!session.user) return json({ error: 'Authentication required' }, 401);
  if (session.user.role !== 'seller' && session.user.role !== 'admin') {
    return json({ error: 'Seller access required' }, 403);
  }
  return null;
}

function requireAdmin(session: DemoSession): Response | null {
  if (!session.user) return json({ error: 'Authentication required' }, 401);
  if (session.user.role !== 'admin') return json({ error: 'Admin access required' }, 403);
  return null;
}

function paginate<T>(items: T[], page: number, limit: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    items: items.slice((safePage - 1) * limit, safePage * limit),
    pagination: { page: safePage, totalPages, total },
  };
}

function parseUrl(input: string): { pathname: string; searchParams: URLSearchParams } {
  const url = input.startsWith('http') ? new URL(input) : new URL(input, 'http://localhost');
  return { pathname: url.pathname, searchParams: url.searchParams };
}

function matchPath(pathname: string, pattern: string): Record<string, string> | null {
  const pParts = pattern.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);
  if (pParts.length !== pathParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < pParts.length; i++) {
    if (pParts[i].startsWith(':')) params[pParts[i].slice(1)] = pathParts[i];
    else if (pParts[i] !== pathParts[i]) return null;
  }
  return params;
}

export async function handleDemoApiRequest(
  input: string,
  init?: RequestInit
): Promise<Response | null> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const { pathname, searchParams } = parseUrl(input);

  if (!pathname.startsWith('/api/')) return null;

  let session = loadDemoSession();
  let body: Record<string, unknown> = {};
  if (init?.body && typeof init.body === 'string') {
    try {
      body = JSON.parse(init.body);
    } catch {
      body = {};
    }
  }

  // ── Auth ──────────────────────────────────────────────────────────────────
  if (pathname === '/api/auth/logout' && method === 'POST') {
    session = exitDemoUser(session);
    return json({ message: 'Logged out' });
  }

  if (pathname === '/api/auth/login' || pathname === '/api/auth/signup') {
    return json({ message: 'Use demo buttons to sign in' }, 400);
  }

  // ── Locale / GDPR / currencies ──────────────────────────────────────────────
  if (pathname === '/api/locale') return json({ success: true });
  if (pathname === '/api/gdpr/consent') return json({ success: true });
  if (pathname === '/api/currencies') {
    return json({
      currencies: [
        { code: 'USD', symbol: '$', name: 'US Dollar', rate: 1 },
        { code: 'EUR', symbol: '€', name: 'Euro', rate: 0.92 },
        { code: 'GBP', symbol: '£', name: 'British Pound', rate: 0.79 },
        { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', rate: 110 },
      ],
      base: 'USD',
    });
  }

  // ── Catalog ───────────────────────────────────────────────────────────────
  if (pathname === '/api/categories') return json({ categories: getDemoCategories() });
  if (pathname === '/api/hero-slides') return json({ slides: getDemoHeroSlides() });

  if (pathname === '/api/products') {
    const page = Number(searchParams.get('page') ?? 1);
    const limit = Number(searchParams.get('limit') ?? 24);
    const result = filterDemoProducts(
      {
        category: searchParams.get('category') ?? undefined,
        search: searchParams.get('search') ?? undefined,
        product_type: searchParams.get('product_type') ?? undefined,
        sort: (searchParams.get('sort') as any) ?? undefined,
      },
      page,
      limit
    );
    return json(result);
  }

  const productQuestions = matchPath(pathname, '/api/products/:id/questions');
  if (productQuestions) {
    const pid = productQuestions.id;
    if (method === 'GET') return json({ questions: getSeedProductQuestions(pid) });
    const auth = requireUser(session);
    if (auth) return auth;
    return json({
      question: {
        id: `q-${Date.now()}`,
        question: body.question,
        answer: null,
        created_at: new Date().toISOString(),
        profiles: { full_name: session.user!.full_name },
      },
    });
  }

  const productById = matchPath(pathname, '/api/products/:id');
  if (productById) {
    const id = productById.id;
    const bySlug = getDemoProductBySlug(id);
    const byId = getSeedProducts().find((p) => p.id === id);
    const product = bySlug ?? byId;
    if (!product) return json({ error: 'Not found' }, 404);
    return json({ product });
  }

  if (pathname === '/api/search') {
    const q = searchParams.get('q') ?? searchParams.get('search') ?? '';
    const page = Number(searchParams.get('page') ?? 1);
    const limit = Number(searchParams.get('limit') ?? 20);
    const result = filterDemoProducts({ search: q }, page, limit);
    return json({
      products: result.products,
      total: result.pagination.total,
      pagination: result.pagination,
    });
  }

  if (pathname === '/api/search/autocomplete') {
    const q = (searchParams.get('q') ?? '').toLowerCase();
    const products = getSeedProducts()
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 8)
      .map((p) => ({ id: p.id, name: p.name, slug: p.slug, price: p.base_price }));
    return json({ suggestions: products });
  }

  // ── Cart ──────────────────────────────────────────────────────────────────
  if (pathname === '/api/cart') {
    if (method === 'GET') {
      return json({ cart: { items: enrichCart(session.cart), subtotal: calcSubtotal(session) } });
    }
    if (method === 'POST') {
      const productId = (body.productId ?? body.product_id) as string;
      const quantity = Number(body.quantity ?? 1);
      const product = getSeedProducts().find((p) => p.id === productId);
      if (!product) return json({ error: 'Product not found' }, 404);
      const existing = session.cart.find((i) => i.product_id === productId);
      if (existing) existing.quantity += quantity;
      else {
        session.cart.push({
          id: `cart-${Date.now()}`,
          product_id: productId,
          variant_id: null,
          quantity,
        });
      }
      saveDemoSession(session);
      return json({ message: 'Item added to cart' });
    }
    if (method === 'PUT') {
      const item = session.cart.find((i) => i.id === body.itemId);
      if (item) item.quantity = Number(body.quantity);
      session.cart = session.cart.filter((i) => i.quantity > 0);
      saveDemoSession(session);
      return json({ message: 'Cart updated' });
    }
    if (method === 'DELETE') {
      const itemId = searchParams.get('itemId') ?? (body.itemId as string | undefined);
      if (itemId) {
        session.cart = session.cart.filter((i) => i.id !== itemId);
      } else {
        session.cart = [];
      }
      saveDemoSession(session);
      return json({ message: 'Item removed' });
    }
  }

  // ── Wishlist ──────────────────────────────────────────────────────────────
  if (pathname === '/api/wishlist') {
    const auth = requireUser(session);
    if (auth && method !== 'GET') return auth;
    if (method === 'GET') {
      const items = wishlistItems(session);
      return json({ items, wishlist: items });
    }
    if (method === 'POST') {
      const productId = body.product_id as string;
      if (!session.wishlist.includes(productId)) session.wishlist.push(productId);
      saveDemoSession(session);
      return json({ message: 'Added to wishlist' });
    }
    if (method === 'DELETE') {
      const productId = searchParams.get('product_id');
      session.wishlist = session.wishlist.filter((id) => id !== productId);
      saveDemoSession(session);
      return json({ message: 'Removed' });
    }
  }

  // ── Account ─────────────────────────────────────────────────────────────
  if (pathname === '/api/account/summary') {
    const auth = requireUser(session);
    if (auth) return auth;
    const u = session.user!;
    return json({
      profile: {
        full_name: u.full_name,
        email: u.email,
        avatar_url: u.avatar_url,
        phone: u.phone,
      },
      recentOrders: session.orders.slice(0, 5),
      wishlistCount: session.wishlist.length,
      loyalty: session.loyalty,
      storeCredit: session.storeCredit,
    });
  }

  if (pathname === '/api/profile') {
    const auth = requireUser(session);
    if (auth) return auth;
    if (method === 'GET') {
      return json({
        profile: {
          ...session.user,
          phone: session.user!.phone,
        },
      });
    }
    if (method === 'PUT') {
      session.user = {
        ...session.user!,
        full_name: (body.fullName as string) ?? (body.full_name as string) ?? session.user!.full_name,
        phone: (body.phone as string) ?? session.user!.phone,
        avatar_url: (body.avatarUrl as string) ?? (body.avatar_url as string) ?? session.user!.avatar_url,
      };
      saveDemoSession(session);
      return json({ profile: session.user });
    }
  }

  if (pathname === '/api/account/delete' && method === 'DELETE') {
    session = exitDemoUser(session);
    return json({ success: true, message: 'Account deleted (demo)' });
  }

  if (pathname === '/api/orders') {
    const auth = requireUser(session);
    if (auth) return auth;
    return json({ orders: session.orders });
  }

  const orderTrack = matchPath(pathname, '/api/orders/track/:orderNumber');
  if (orderTrack) {
    const order = session.orders.find((o) => o.order_number === orderTrack.orderNumber)
      ?? getSeedOrdersForCustomer().find((o) => o.order_number === orderTrack.orderNumber);
    if (!order) return json({ error: 'Not found' }, 404);
    const created = new Date(order.created_at);
    const trackingEvents = [
      { id: 'e1', status: 'pending', location: 'Lumina Fulfillment', description: 'Order placed', occurred_at: created.toISOString() },
      { id: 'e2', status: 'processing', location: 'Warehouse', description: 'Picked and packed', occurred_at: new Date(created.getTime() + 3600000).toISOString() },
      { id: 'e3', status: 'shipped', location: 'Distribution Center', description: 'Shipped via Lumina Express', occurred_at: new Date(created.getTime() + 86400000).toISOString() },
      { id: 'e4', status: 'delivered', location: 'Your address', description: 'Delivered', occurred_at: new Date(created.getTime() + 3 * 86400000).toISOString() },
    ];
    const step = order.status === 'delivered' ? 4 : order.status === 'shipped' ? 3 : order.status === 'processing' ? 2 : 1;
    return json({
      order: {
        order_number: order.order_number,
        status: order.status,
        carrier: 'Lumina Express',
        tracking_number: `LX${order.order_number.replace(/[^A-Z0-9]/gi, '').slice(-10)}`,
        tracking_url: null,
        estimated_delivery: new Date(created.getTime() + 5 * 86400000).toISOString(),
        created_at: order.created_at,
        shipping_address: (order as any).shipping_address ?? {},
        items: (order.items ?? []).map((item: any) => ({
          name: item.product_name ?? item.product?.name ?? 'Item',
          quantity: item.quantity ?? 1,
          price: item.unit_price ?? 0,
          image: item.product?.product_images?.[0]?.image_url ?? null,
        })),
        tracking_events: trackingEvents.slice(0, step),
      },
    });
  }

  const orderInvoice = matchPath(pathname, '/api/orders/:id/invoice');
  if (orderInvoice && method === 'GET') {
    const auth = requireUser(session);
    if (auth) return auth;
    const order = session.orders.find((o) => o.id === orderInvoice.id);
    if (!order) return json({ error: 'Not found' }, 404);
    const text = [
      'LUMINA MARKET — DEMO INVOICE',
      `Invoice #: INV-${order.order_number}`,
      `Order: ${order.order_number}`,
      `Date: ${new Date(order.created_at).toLocaleDateString()}`,
      `Status: ${order.status}`,
      `Total: $${order.total_amount.toFixed(2)} ${order.base_currency}`,
      '',
      'Thank you for shopping with Lumina Market (portfolio demo).',
    ].join('\n');
    return new Response(text, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain',
        'Content-Disposition': `attachment; filename="invoice-${order.order_number}.txt"`,
      },
    });
  }

  const orderById = matchPath(pathname, '/api/orders/:id');
  if (orderById && !pathname.includes('/invoice') && !pathname.includes('/track')) {
    const order = session.orders.find((o) => o.id === orderById.id);
    if (!order) return json({ error: 'Not found' }, 404);
    return json({
      order: {
        ...order,
        total: order.total_amount,
        display_total_amount: order.total_amount,
        display_currency: order.base_currency,
        payment_method: order.payment_status === 'paid' ? 'card' : 'pending',
      },
    });
  }

  if (pathname === '/api/bookings') {
    if (method === 'GET') {
      const auth = requireUser(session);
      if (auth) return auth;
      return json({ bookings: session.bookings });
    }
    if (method === 'POST') {
      const productId = body.product_id as string;
      const product = getSeedProducts().find((p) => p.id === productId);
      const slotId = body.booking_slot_id as string;
      const slotStart = body.start_time as string | undefined;
      const booking = {
        id: `bkg-${Date.now()}`,
        user_id: session.user?.id ?? 'guest',
        product_id: productId,
        status: 'confirmed',
        product: product ?? getSeedProducts()[0],
        booking_slot: {
          id: slotId ?? `slot-new`,
          start_time: slotStart ?? new Date().toISOString(),
          end_time: body.end_time as string ?? new Date(Date.now() + 3600000).toISOString(),
          price: product?.base_price ?? 79,
        },
        customer_name: body.customer_name,
        customer_email: body.customer_email,
        created_at: new Date().toISOString(),
      };
      session.bookings.unshift(booking as (typeof session.bookings)[0]);
      saveDemoSession(session);
      return json({ booking });
    }
  }

  if (pathname === '/api/booking-slots/availability') {
    const productId = searchParams.get('productId') ?? 'demo-service';
    const slots = getDemoBookingSlots(productId);
    return json({ productId, totalSlots: slots.length, slots });
  }

  if (pathname === '/api/notifications') {
    const auth = requireUser(session);
    if (auth) return auth;
    if (method === 'GET') return json({ notifications: session.notifications });
    if (method === 'PUT') {
      session.notifications = session.notifications.map((n) => ({ ...n, read: true }));
      saveDemoSession(session);
      return json({ success: true });
    }
    if (method === 'DELETE') {
      const id = searchParams.get('id');
      session.notifications = session.notifications.filter((n) => n.id !== id);
      saveDemoSession(session);
      return json({ success: true });
    }
  }

  if (pathname === '/api/loyalty') {
    const auth = requireUser(session);
    if (auth) return auth;
    return json({
      balance: {
        ...session.loyalty,
        updated_at: new Date().toISOString(),
      },
      transactions: session.loyaltyTransactions,
      rates: { points_per_dollar: 1, points_per_review: 50, redeem_rate: 100 },
      tiers: LOYALTY_TIERS,
    });
  }

  if (pathname === '/api/loyalty/redeem' && method === 'POST') {
    const auth = requireUser(session);
    if (auth) return auth;
    const pts = Number(body.points ?? 100);
    if (pts > session.loyalty.points_balance) {
      return json({ error: 'Insufficient points' }, 400);
    }
    const discountUsd = Math.round((pts / 100) * 100) / 100;
    session.loyalty.points_balance -= pts;
    session.storeCredit += discountUsd;
    session.loyaltyTransactions.unshift({
      id: `lt-${Date.now()}`,
      event_type: 'redeem',
      points_delta: -pts,
      description: 'Redeemed for store credit',
      order_id: null,
      created_at: new Date().toISOString(),
    });
    session.storeCreditTransactions.unshift({
      id: `sc-${Date.now()}`,
      amount: discountUsd,
      reason: 'loyalty_redeem',
      order_id: null,
      created_at: new Date().toISOString(),
    });
    saveDemoSession(session);
    return json({ success: true, points_redeemed: pts, discount_usd: discountUsd });
  }

  if (pathname === '/api/referral') {
    const auth = requireUser(session);
    if (auth) return auth;
    const code = 'ALEX-LUMINA-25';
    const uses = session.referralUses;
    const earnings = uses.filter((u) => u.bonus_awarded).length * 15;
    return json({
      code,
      stats: { uses_count: uses.length, earnings },
      referral_url: `https://lumina.market/ref/${code}`,
      uses,
    });
  }

  if (pathname === '/api/store-credit') {
    const auth = requireUser(session);
    if (auth) return auth;
    return json({ balance: session.storeCredit, transactions: session.storeCreditTransactions });
  }

  if (pathname === '/api/addresses') {
    const auth = requireUser(session);
    if (auth) return auth;
    if (method === 'GET') return json({ addresses: session.addresses });
    if (method === 'POST') {
      const addr = { id: `addr-${Date.now()}`, ...body, is_default: false } as DemoSession['addresses'][0];
      session.addresses.push(addr);
      saveDemoSession(session);
      return json({ address: addr });
    }
  }

  const addressById = matchPath(pathname, '/api/addresses/:id');
  if (addressById) {
    const auth = requireUser(session);
    if (auth) return auth;
    const idx = session.addresses.findIndex((a) => a.id === addressById.id);
    if (idx === -1) return json({ error: 'Not found' }, 404);
    if (method === 'PATCH') {
      session.addresses[idx] = { ...session.addresses[idx], ...body } as DemoSession['addresses'][0];
      if (body.is_default) {
        session.addresses = session.addresses.map((a) => ({
          ...a,
          is_default: a.id === addressById.id,
        }));
      }
      saveDemoSession(session);
      return json({ address: session.addresses[idx] });
    }
    if (method === 'DELETE') {
      session.addresses = session.addresses.filter((a) => a.id !== addressById.id);
      saveDemoSession(session);
      return json({ success: true });
    }
  }

  if (pathname === '/api/returns') {
    const auth = requireUser(session);
    if (auth) return auth;
    return json({ returns: session.returns });
  }

  const supportTicketById = matchPath(pathname, '/api/support-tickets/:id');
  if (supportTicketById) {
    const auth = requireUser(session);
    if (auth) return auth;
    const ticket = session.supportTickets.find((t) => t.id === supportTicketById.id);
    if (!ticket) return json({ error: 'Not found' }, 404);
    if (method === 'GET') {
      const seeded = getSeedTicketMessages(ticket.id);
      const stored = session.ticketMessages[ticket.id] ?? [];
      const messages = [
        ...seeded.map((m, i) => ({ id: `msg-seed-${i}`, ...m })),
        ...stored,
      ];
      return json({ ticket, messages });
    }
    if (method === 'POST') {
      const msg = {
        id: `msg-${Date.now()}`,
        message: body.message as string,
        is_customer: true,
        created_at: new Date().toISOString(),
      };
      if (!session.ticketMessages[ticket.id]) session.ticketMessages[ticket.id] = [];
      session.ticketMessages[ticket.id].push(msg);
      saveDemoSession(session);
      return json({ message: msg });
    }
  }

  if (pathname === '/api/support-tickets') {
    const auth = requireUser(session);
    if (auth) return auth;
    if (method === 'GET') {
      return json({ tickets: session.supportTickets });
    }
    const ticket = {
      id: `tkt-${Date.now()}`,
      subject: body.subject as string,
      description: body.description as string,
      status: 'open',
      priority: (body.priority as string) ?? 'normal',
      category: (body.category as string) ?? 'general',
      created_at: new Date().toISOString(),
      assigned_admin_name: 'Support Team',
      ticket_messages: [{ count: 1 }],
    };
    session.supportTickets.unshift(ticket);
    session.ticketMessages[ticket.id] = [{
      id: `msg-${Date.now()}`,
      message: (body.description as string) ?? (body.subject as string),
      is_customer: true,
      created_at: new Date().toISOString(),
    }];
    saveDemoSession(session);
    return json({ ticket });
  }

  if (pathname === '/api/recently-viewed') {
    if (method === 'POST') {
      const productId = body.product_id as string;
      session.recentlyViewed = [productId, ...session.recentlyViewed.filter((id) => id !== productId)].slice(0, 20);
      saveDemoSession(session);
      return json({ success: true });
    }
    const limit = Number(searchParams.get('limit') ?? 8);
    const products = session.recentlyViewed
      .map((id) => getSeedProducts().find((p) => p.id === id))
      .filter(Boolean)
      .slice(0, limit);
    return json({ products });
  }

  if (pathname === '/api/reviews') {
    const productId = searchParams.get('product_id') ?? '';
    if (method === 'GET' && productId) {
      const raw = getSeedReviews(productId);
      const reviews = raw.map((r) => ({
        ...r,
        title: r.title,
        body: r.body,
        profiles: { full_name: r.user_name, avatar_url: null },
        helpful_count: Math.floor(Math.random() * 20),
        seller_response: null,
        seller_response_at: null,
      }));
      const distribution = [5, 4, 3, 2, 1].map((rating) => ({
        rating,
        count: reviews.filter((r) => r.rating === rating).length,
      }));
      return json({
        reviews,
        distribution,
        pagination: { page: 1, limit: 5, total: reviews.length, totalPages: 1 },
      });
    }
    if (method === 'POST') {
      const auth = requireUser(session);
      if (auth) return auth;
      return json({ review: { id: 'rev-new', ...body } });
    }
  }

  if (pathname === '/api/subscriptions') {
    const auth = requireUser(session);
    if (auth) return auth;
    return json({ subscriptions: session.subscriptions });
  }

  const subscriptionById = matchPath(pathname, '/api/subscriptions/:id');
  if (subscriptionById && method === 'PATCH') {
    const auth = requireUser(session);
    if (auth) return auth;
    const sub = session.subscriptions.find((s) => s.id === subscriptionById.id);
    if (!sub) return json({ error: 'Not found' }, 404);
    const action = body.action as string;
    if (action === 'pause') sub.status = 'paused';
    else if (action === 'resume') sub.status = 'active';
    else if (action === 'cancel') sub.status = 'cancelled';
    saveDemoSession(session);
    return json({ subscription: sub });
  }

  if (pathname === '/api/account/notification-preferences') {
    const auth = requireUser(session);
    if (auth) return auth;
    if (method === 'GET') {
      return json({ preferences: session.notificationPrefs });
    }
    if (method === 'PUT') {
      session.notificationPrefs = { ...session.notificationPrefs, ...body } as typeof session.notificationPrefs;
      saveDemoSession(session);
      return json({ preferences: session.notificationPrefs });
    }
  }

  // ── 2FA (demo stubs) ─────────────────────────────────────────────────────
  if (pathname === '/api/auth/2fa/unenroll') {
    const auth = requireUser(session);
    if (auth) return auth;
    if (method === 'GET') {
      const factors = session.twoFactorEnabled
        ? [{ id: 'factor-demo-1', status: 'verified', factor_type: 'totp', friendly_name: 'Authenticator App' }]
        : [];
      return json({ factors, totpEnabled: session.twoFactorEnabled });
    }
    if (method === 'DELETE') {
      session.twoFactorEnabled = false;
      saveDemoSession(session);
      return json({ success: true });
    }
  }

  if (pathname === '/api/auth/2fa/enroll' && method === 'POST') {
    const auth = requireUser(session);
    if (auth) return auth;
    return json({
      factorId: 'factor-demo-1',
      qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=otpauth://totp/LuminaMarket:demo',
      secret: 'DEMO2FASECRET',
    });
  }

  if (pathname === '/api/auth/2fa/verify' && method === 'POST') {
    const auth = requireUser(session);
    if (auth) return auth;
    const code = String(body.code ?? '');
    if (code.length < 6) return json({ error: 'Invalid code' }, 400);
    session.twoFactorEnabled = true;
    saveDemoSession(session);
    return json({
      success: true,
      backupCodes: ['DEMO-AB12-CD34', 'DEMO-EF56-GH78', 'DEMO-IJ90-KL12', 'DEMO-MN34-OP56'],
    });
  }

  if (pathname === '/api/auth/2fa/backup-codes' && method === 'POST') {
    const auth = requireUser(session);
    if (auth) return auth;
    return json({
      backupCodes: ['NEW-AB12-CD34', 'NEW-EF56-GH78', 'NEW-IJ90-KL12', 'NEW-MN34-OP56'],
    });
  }

  // ── Checkout ──────────────────────────────────────────────────────────────
  if (pathname === '/api/checkout/calculate' && method === 'POST') {
    const subtotal = calcSubtotal(session);
    const coupon = (body.couponCode as string)?.toUpperCase();
    let discount = 0;
    if (coupon === 'LUMINA10') discount = Math.round(subtotal * 0.1 * 100) / 100;
    const afterDiscount = subtotal - discount;
    const shipping = afterDiscount >= 50 ? 0 : 5.99;
    const tax = Math.round(afterDiscount * 0.08 * 100) / 100;
    const total = Math.round((afterDiscount + shipping + tax) * 100) / 100;
    return json({
      summary: { subtotal, shipping, tax, total, discount },
    });
  }

  if (pathname === '/api/checkout/validate-coupon') {
    const code = (body.code as string)?.toUpperCase();
    if (code === 'LUMINA10') return json({ valid: true, discount: 10, type: 'percentage' });
    return json({ valid: false, error: 'Invalid coupon' });
  }

  if (pathname === '/api/checkout' && method === 'POST') {
    const auth = requireUser(session);
    if (auth) return auth;
    if (body.giftCard) {
      const amount = Number(body.amount ?? 50);
      const orderId = `ord-gift-${Date.now()}`;
      const orderNumber = `LM-GIFT-${Date.now().toString(36).toUpperCase()}`;
      const giftOrder = {
        id: orderId,
        order_number: orderNumber,
        user_id: session.user!.id,
        status: 'delivered',
        payment_status: 'paid',
        total_amount: amount,
        base_currency: 'USD',
        created_at: new Date().toISOString(),
        customer_name: (body.recipientName as string) || session.user!.full_name,
        items: [{
          product_id: 'gift-card',
          product_name: `Lumina Market Gift Card ($${(amount).toFixed(2)})`,
          quantity: 1,
          unit_price: amount,
        }],
      };
      session.orders.unshift(giftOrder as unknown as (typeof session.orders)[0]);
      session.storeCredit += 0; // issued to recipient in this story
      saveDemoSession(session);
      return json({ order: giftOrder, orderId, success: true });
    }
    if (session.cart.length === 0) return json({ error: 'Cart is empty' }, 400);

    const shippingAddress = body.shippingAddress as Record<string, string> | undefined;
    const subtotal = calcSubtotal(session);
    const coupon = (body.couponCode as string)?.toUpperCase();
    let discount = 0;
    if (coupon === 'LUMINA10') discount = Math.round(subtotal * 0.1 * 100) / 100;
    const afterDiscount = subtotal - discount;
    const shipping = afterDiscount >= 50 ? 0 : 5.99;
    const tax = Math.round(afterDiscount * 0.08 * 100) / 100;
    const total = Math.round((afterDiscount + shipping + tax) * 100) / 100;

    const orderId = `ord-${Date.now()}`;
    const orderNumber = `LM-${Date.now().toString(36).toUpperCase()}`;
    const newOrder = {
      id: orderId,
      order_number: orderNumber,
      user_id: session.user!.id,
      status: 'pending',
      payment_status: 'pending',
      total_amount: total,
      base_currency: 'USD',
      created_at: new Date().toISOString(),
      shipping_address: shippingAddress,
      customer_name: shippingAddress
        ? `${shippingAddress.firstName ?? ''} ${shippingAddress.lastName ?? ''}`.trim()
        : session.user!.full_name,
      items: enrichCart(session.cart).map((i) => ({
        product_id: i.product_id,
        product_name: i.product?.name ?? 'Product',
        quantity: i.quantity,
        unit_price: i.product?.base_price ?? 0,
        product: i.product!,
      })),
    };
    session.orders = session.orders.filter((o) => o.payment_status !== 'pending');
    session.orders.unshift(newOrder as (typeof session.orders)[0]);
    saveDemoSession(session);
    return json({ order: newOrder, orderId });
  }

  if (pathname === '/api/payments/stripe/confirm' && method === 'POST') {
    const orderId = body.orderId as string;
    const order = session.orders.find((o) => o.id === orderId);
    if (order) {
      order.payment_status = 'paid';
      order.status = 'processing';
      (order as any).payment_method = 'card';
      session.cart = [];
      session.loyalty.points_balance += Math.floor(order.total_amount);
    }
    saveDemoSession(session);
    return json({ success: true });
  }

  if (pathname.startsWith('/api/payments/')) {
    return json({ success: true, clientSecret: 'demo_secret', orderId: body.orderId ?? 'demo' });
  }

  if (pathname === '/api/shipping/calculate' && method === 'POST') {
    const subtotal = Number(body.cartSubtotal ?? calcSubtotal(session));
    return json({ shipping: getDemoShippingMethods(subtotal) });
  }

  // ── Seller ────────────────────────────────────────────────────────────────
  if (pathname === '/api/seller/stats') {
    const auth = requireSeller(session);
    if (auth) return auth;
    return json(getSellerStats(session));
  }

  if (pathname === '/api/seller/orders') {
    const auth = requireSeller(session);
    if (auth) return auth;
    const page = Number(searchParams.get('page') ?? 1);
    const limit = Number(searchParams.get('limit') ?? 20);
    const status = searchParams.get('status') ?? '';
    let items = getSeedSellerOrderItems();
    if (status) items = items.filter((i) => i.orders.status === status);
    const result = paginate(items, page, limit);
    return json({ items: result.items, pagination: result.pagination, total: result.pagination.total });
  }

  const sellerProductById = matchPath(pathname, '/api/seller/products/:id');
  if (sellerProductById) {
    const auth = requireSeller(session);
    if (auth) return auth;
    const idx = session.sellerProducts.findIndex((p) => p.id === sellerProductById.id);
    if (idx === -1) return json({ error: 'Not found' }, 404);
    if (method === 'PATCH') {
      session.sellerProducts[idx] = { ...session.sellerProducts[idx], ...body } as (typeof session.sellerProducts)[0];
      saveDemoSession(session);
      return json({ product: session.sellerProducts[idx] });
    }
    if (method === 'DELETE') {
      session.sellerProducts = session.sellerProducts.filter((p) => p.id !== sellerProductById.id);
      saveDemoSession(session);
      return json({ success: true });
    }
    if (method === 'GET') {
      return json({ product: session.sellerProducts[idx] });
    }
  }

  if (pathname === '/api/seller/products') {
    const auth = requireSeller(session);
    if (auth) return auth;
    if (method === 'GET') {
      const page = Number(searchParams.get('page') ?? 1);
      const limit = Number(searchParams.get('limit') ?? 10);
      const q = (searchParams.get('search') ?? '').toLowerCase();
      let products = session.sellerProducts;
      if (q) products = products.filter((p) => p.name.toLowerCase().includes(q));
      const result = paginate(products, page, limit);
      return json({ products: result.items, pagination: result.pagination });
    }
    if (method === 'POST') {
      const name = body.name as string;
      const product = {
        id: `prod-seller-${Date.now()}`,
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        base_price: Number(body.base_price ?? 29.99),
        stock_quantity: Number(body.stock_quantity ?? 10),
        is_active: true,
        product_type: (body.product_type as string) ?? 'physical',
        seller_id: DEMO_USERS.seller.id,
        product_categories: { name: (body.category as string) ?? 'Custom', slug: 'custom' },
        product_images: [{ image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80', is_primary: true }],
        review_count: 0,
        average_rating: 0,
      };
      session.sellerProducts.unshift(product as (typeof session.sellerProducts)[0]);
      saveDemoSession(session);
      return json({ product });
    }
  }

  if (pathname === '/api/seller/bookings') {
    const auth = requireSeller(session);
    if (auth) return auth;
    return json({ bookings: getSeedSellerBookings() });
  }

  if (pathname === '/api/seller/earnings') {
    const auth = requireSeller(session);
    if (auth) return auth;
    const payouts = getSeedSellerPayouts();
    const paidTotal = payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
    return json({
      pendingBalance: session.sellerProfile.pending_balance,
      totalPayouts: paidTotal,
      totalSales: session.sellerProfile.total_sales,
      commissionRate: session.sellerProfile.commission_rate,
    });
  }

  if (pathname === '/api/seller/payouts') {
    const auth = requireSeller(session);
    if (auth) return auth;
    const page = Number(searchParams.get('page') ?? 1);
    const limit = Number(searchParams.get('limit') ?? 10);
    const result = paginate(getSeedSellerPayouts(), page, limit);
    return json({ payouts: result.items, pagination: result.pagination, total: result.pagination.total });
  }

  if (pathname === '/api/seller/profile') {
    const auth = requireSeller(session);
    if (auth) return auth;
    if (method === 'GET') return json({ profile: session.sellerProfile });
    if (method === 'PATCH' || method === 'PUT') {
      session.sellerProfile = { ...session.sellerProfile, ...body } as typeof session.sellerProfile;
      saveDemoSession(session);
      return json({ profile: session.sellerProfile });
    }
  }

  if (pathname === '/api/seller/analytics') {
    const auth = requireSeller(session);
    if (auth) return auth;
    const period = searchParams.get('period') ?? '30d';
    return json(getSeedSellerAnalytics(period));
  }

  if (pathname === '/api/seller/register' && method === 'POST') {
    session = enterDemoRole(session, 'seller');
    session.sellerProfile = {
      ...session.sellerProfile,
      business_name: (body.business_name as string) ?? session.sellerProfile.business_name,
      bio: (body.bio as string) ?? session.sellerProfile.bio,
      website_url: (body.website_url as string) ?? session.sellerProfile.website_url,
      tax_id: (body.tax_id as string) ?? session.sellerProfile.tax_id,
      bank_account_name: (body.bank_account_name as string) ?? session.sellerProfile.bank_account_name,
      bank_account_number: (body.bank_account_number as string) ?? session.sellerProfile.bank_account_number,
      bank_routing_number: (body.bank_routing_number as string) ?? session.sellerProfile.bank_routing_number,
      payout_schedule: (body.payout_schedule as string) ?? session.sellerProfile.payout_schedule,
      status: 'approved',
    };
    saveDemoSession(session);
    return json({ success: true, profile: session.sellerProfile });
  }

  const bookingById = matchPath(pathname, '/api/bookings/:id');
  if (bookingById && method === 'PUT') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const booking = session.adminBookings.find((b) => b.id === bookingById.id);
    if (!booking) return json({ error: 'Not found' }, 404);
    booking.status = body.status as string;
    saveDemoSession(session);
    return json({ booking });
  }

  const returnById = matchPath(pathname, '/api/returns/:id');
  if (returnById && method === 'PATCH') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const ret = session.adminReturns.find((r) => r.id === returnById.id);
    if (!ret) return json({ error: 'Not found' }, 404);
    Object.assign(ret, body);
    if (body.refund_amount != null) ret.refund_amount = Number(body.refund_amount);
    saveDemoSession(session);
    return json({ return: ret });
  }

  // ── Admin ─────────────────────────────────────────────────────────────────
  if (pathname === '/api/admin/analytics') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const period = searchParams.get('period') ?? '30d';
    const data = getSeedAdminAnalytics(period);
    data.recentOrders = session.adminOrders.map((o) => ({
      id: o.id,
      order_number: o.order_number,
      customer_name: o.customer.full_name,
      customer_email: o.customer.email,
      total: o.total,
      status: o.status,
      payment_status: o.payment_status,
      created_at: o.created_at,
    }));
    return json(data);
  }

  if (pathname === '/api/admin/analytics/export') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const type = searchParams.get('type') ?? 'orders';
    const csv = `Lumina Market Demo Export - ${type}\nGenerated,${new Date().toISOString()}\n`;
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="lumina-${type}-export.csv"`,
      },
    });
  }

  const adminOrderStatus = matchPath(pathname, '/api/admin/orders/:id/status');
  if (adminOrderStatus && method === 'PUT') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const order = session.adminOrders.find((o) => o.id === adminOrderStatus.id);
    if (!order) return json({ error: 'Not found' }, 404);
    order.status = body.status as string;
    saveDemoSession(session);
    return json({ order });
  }

  if (pathname === '/api/admin/orders') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    let orders = [...session.adminOrders];
    const status = searchParams.get('status') ?? '';
    const search = (searchParams.get('searchTerm') ?? '').toLowerCase();
    if (status) orders = orders.filter((o) => o.status === status);
    if (search) {
      orders = orders.filter(
        (o) =>
          o.order_number.toLowerCase().includes(search) ||
          o.customer.full_name.toLowerCase().includes(search) ||
          o.customer.email.toLowerCase().includes(search)
      );
    }
    return json({ orders, total: orders.length });
  }

  if (pathname === '/api/admin/customers') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const search = (searchParams.get('searchTerm') ?? '').toLowerCase();
    let customers = session.adminCustomers;
    if (search) {
      customers = customers.filter(
        (c) =>
          c.full_name.toLowerCase().includes(search) ||
          c.email.toLowerCase().includes(search)
      );
    }
    return json({ customers });
  }

  const adminSellerById = matchPath(pathname, '/api/admin/sellers/:id');
  if (adminSellerById && method === 'PATCH') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const seller = session.adminSellers.find((s) => s.id === adminSellerById.id);
    if (!seller) return json({ error: 'Not found' }, 404);
    const action = body.action as string;
    if (action === 'approve') seller.status = 'approved';
    else if (action === 'reject') {
      seller.status = 'rejected';
      (seller as any).rejection_reason = body.rejection_reason ?? 'Does not meet guidelines';
    } else if (action === 'suspend') seller.status = 'suspended';
    else if (action === 'unsuspend') seller.status = 'approved';
    saveDemoSession(session);
    return json({ seller });
  }

  if (pathname === '/api/admin/sellers') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const page = Number(searchParams.get('page') ?? 1);
    const limit = Number(searchParams.get('limit') ?? 20);
    const status = searchParams.get('status') ?? '';
    let sellers = session.adminSellers;
    if (status) sellers = sellers.filter((s) => s.status === status);
    const result = paginate(sellers, page, limit);
    return json({ sellers: result.items, pagination: result.pagination });
  }

  if (pathname === '/api/admin/bookings') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    let bookings = session.adminBookings;
    const status = searchParams.get('status') ?? '';
    const search = (searchParams.get('searchTerm') ?? '').toLowerCase();
    if (status) bookings = bookings.filter((b) => b.status === status);
    if (search) {
      bookings = bookings.filter(
        (b) =>
          b.customer.full_name.toLowerCase().includes(search) ||
          b.customer.email.toLowerCase().includes(search)
      );
    }
    return json({ bookings });
  }

  const adminHeroSlideById = matchPath(pathname, '/api/admin/hero-slides/:id');
  if (adminHeroSlideById) {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const idx = session.heroSlides.findIndex((s) => s.id === adminHeroSlideById.id);
    if (idx === -1) return json({ error: 'Not found' }, 404);
    if (method === 'PATCH') {
      session.heroSlides[idx] = { ...session.heroSlides[idx], ...body } as (typeof session.heroSlides)[0];
      saveDemoSession(session);
      return json(session.heroSlides[idx]);
    }
    if (method === 'DELETE') {
      session.heroSlides = session.heroSlides.filter((s) => s.id !== adminHeroSlideById.id);
      saveDemoSession(session);
      return json({ success: true });
    }
  }

  if (pathname === '/api/admin/hero-slides') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    if (method === 'GET') return json(session.heroSlides);
    if (method === 'POST') {
      const slide = {
        id: `hero-${Date.now()}`,
        display_order: session.heroSlides.length + 1,
        ...body,
      } as (typeof session.heroSlides)[0];
      session.heroSlides.push(slide);
      saveDemoSession(session);
      return json(slide);
    }
  }

  const adminFlashSaleById = matchPath(pathname, '/api/admin/flash-sales/:id');
  if (adminFlashSaleById) {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const idx = session.flashSales.findIndex((s) => s.id === adminFlashSaleById.id);
    if (idx === -1) return json({ error: 'Not found' }, 404);
    if (method === 'PATCH') {
      session.flashSales[idx] = { ...session.flashSales[idx], ...body } as (typeof session.flashSales)[0];
      saveDemoSession(session);
      return json({ flash_sale: session.flashSales[idx] });
    }
    if (method === 'DELETE') {
      session.flashSales = session.flashSales.filter((s) => s.id !== adminFlashSaleById.id);
      saveDemoSession(session);
      return json({ success: true });
    }
  }

  if (pathname === '/api/admin/flash-sales') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    if (method === 'GET') return json({ flash_sales: session.flashSales });
    if (method === 'POST') {
      const sale = { id: `fs-${Date.now()}`, uses_count: 0, ...body } as (typeof session.flashSales)[0];
      session.flashSales.unshift(sale);
      saveDemoSession(session);
      return json({ flash_sale: sale });
    }
  }

  if (pathname === '/api/admin/returns') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const page = Number(searchParams.get('page') ?? 1);
    const limit = Number(searchParams.get('limit') ?? 20);
    const status = searchParams.get('status') ?? '';
    let returns = session.adminReturns;
    if (status) returns = returns.filter((r) => r.status === status);
    const result = paginate(returns, page, limit);
    return json({ returns: result.items, pagination: result.pagination, total: result.pagination.total });
  }

  const adminSupportTicketById = matchPath(pathname, '/api/admin/support-tickets/:id');
  if (adminSupportTicketById) {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const ticket = session.adminSupportTickets.find((t) => t.id === adminSupportTicketById.id);
    if (!ticket) return json({ error: 'Not found' }, 404);
    if (method === 'GET') {
      const seeded = getSeedTicketMessages(ticket.id);
      const stored = session.ticketMessages[ticket.id] ?? [];
      const messages = [
        ...seeded.map((m, i) => ({
          id: `msg-seed-${i}`,
          ...m,
          is_internal: false,
          profiles: { full_name: m.is_customer ? DEMO_USERS.customer.full_name : 'Support Team' },
        })),
        ...stored.map((m) => ({
          ...m,
          is_internal: false,
          profiles: { full_name: m.is_customer ? DEMO_USERS.customer.full_name : DEMO_USERS.admin.full_name },
        })),
      ];
      return json({ ticket, messages });
    }
    if (method === 'POST') {
      const msg = {
        id: `msg-${Date.now()}`,
        message: body.message as string,
        is_customer: false,
        is_internal: Boolean(body.is_internal),
        created_at: new Date().toISOString(),
      };
      if (!session.ticketMessages[ticket.id]) session.ticketMessages[ticket.id] = [];
      session.ticketMessages[ticket.id].push(msg);
      saveDemoSession(session);
      return json({ message: msg });
    }
    if (method === 'PATCH') {
      Object.assign(ticket, body);
      saveDemoSession(session);
      return json({ ticket });
    }
  }

  if (pathname === '/api/admin/support-tickets') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const page = Number(searchParams.get('page') ?? 1);
    const limit = Number(searchParams.get('limit') ?? 20);
    const status = searchParams.get('status') ?? '';
    let tickets = session.adminSupportTickets;
    if (status) tickets = tickets.filter((t) => t.status === status);
    const result = paginate(tickets, page, limit);
    return json({ tickets: result.items, pagination: result.pagination, total: result.pagination.total });
  }

  if (pathname === '/api/admin/inventory/reports') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const rows = session.adminInventory.map(
      (i) => `${i.product?.name},${i.product?.sku},${i.quantity},${i.low_stock_threshold}`
    );
    const csv = `Product,SKU,Quantity,Threshold\n${rows.join('\n')}`;
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="inventory-report.csv"',
      },
    });
  }

  if (pathname === '/api/admin/inventory/adjust' && method === 'POST') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const item = session.adminInventory.find((i) => i.id === body.inventoryId);
    if (!item) return json({ error: 'Not found' }, 404);
    item.quantity = Math.max(0, item.quantity + Number(body.quantityChange ?? 0));
    saveDemoSession(session);
    return json({ item });
  }

  if (pathname === '/api/admin/inventory/alerts') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const limit = Number(searchParams.get('limit') ?? 50);
    const alerts = session.adminInventory
      .filter((i) => i.quantity <= i.low_stock_threshold)
      .slice(0, limit);
    return json({ alerts });
  }

  if (pathname === '/api/admin/products') {
    const auth = requireAdmin(session);
    if (auth) return auth;
    const q = (searchParams.get('search') ?? '').toLowerCase();
    let products = getSeedProducts().map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      base_price: p.base_price,
      category: p.product_categories?.name ?? 'General',
      image_url: p.product_images?.[0]?.image_url ?? '',
      is_active: p.is_active,
      inventory: [{ quantity: p.stock_quantity, low_stock_threshold: 15, available_quantity: p.stock_quantity }],
    }));
    if (q) products = products.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    if (method === 'GET') return json({ products });
    if (method === 'POST') {
      return json({
        product: {
          id: `prod-admin-${Date.now()}`,
          ...body,
          inventory: [{ quantity: 10, low_stock_threshold: 5 }],
        },
      });
    }
  }

  // ── Social ────────────────────────────────────────────────────────────────
  if (pathname === '/api/social/instagram') return json(getSeedSocialPosts().instagram);
  if (pathname === '/api/social/facebook') return json(getSeedSocialPosts().facebook);

  // Fallback — avoid network errors in demo
  if (method === 'GET') return json({});
  return json({ success: true });
}

function calcSubtotal(session: DemoSession): number {
  return enrichCart(session.cart).reduce(
    (sum, i) => sum + (i.product?.base_price ?? 0) * i.quantity,
    0
  );
}

export { enterDemoRole };
export type { DemoRole };
