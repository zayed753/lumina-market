import { HERO_IMAGES } from '@/lib/demo/images';

import { DEMO_USERS } from '@/lib/demo/config';
import { getSeedProducts } from '@/lib/demo/seed/catalog';

export function getSeedHeroSlides() {
  return [
    {
      id: 'hero-1',
      title: 'Summer Collection 2025',
      subtitle: 'Up to 40% off curated fashion & home essentials',
      cta_label: 'Shop Now',
      cta_url: '/products?category=fashion',
      bg_color: '#0f172a',
      image_url: HERO_IMAGES[0],
      display_order: 1,
      is_active: true,
    },
    {
      id: 'hero-2',
      title: 'Book Expert Services',
      subtitle: 'Cleaning, training, design & more — same-day availability',
      cta_label: 'Browse Services',
      cta_url: '/services',
      bg_color: '#0d9488',
      image_url: HERO_IMAGES[1],
      display_order: 2,
      is_active: true,
    },
    {
      id: 'hero-3',
      title: 'Tech That Inspires',
      subtitle: 'New arrivals in electronics — free shipping over $50',
      cta_label: 'Explore Tech',
      cta_url: '/products?category=electronics',
      bg_color: '#1e3a5f',
      image_url: HERO_IMAGES[2],
      display_order: 3,
      is_active: true,
    },
  ];
}

export function getSeedSellers() {
  return [
    {
      id: 'demo-seller-001',
      business_name: 'Blake & Co. Essentials',
      slug: 'blake-co',
      bio: 'Premium home and lifestyle products with fast shipping.',
      logo_url: 'https://i.pravatar.cc/100?u=blake-co',
      banner_url: HERO_IMAGES[0],
      status: 'approved',
      rating: 4.8,
      review_count: 1240,
      total_sales: 89420,
      pending_balance: 3240.5,
      commission_rate: 12,
    },
    {
      id: 'demo-seller-002',
      business_name: 'Nova Tech Supply',
      slug: 'nova-tech',
      bio: 'Cutting-edge electronics and smart home gear.',
      logo_url: 'https://i.pravatar.cc/100?u=nova-tech',
      banner_url: HERO_IMAGES[2],
      status: 'approved',
      rating: 4.6,
      review_count: 890,
      total_sales: 156200,
      pending_balance: 5120,
      commission_rate: 10,
    },
    {
      id: 'demo-seller-003',
      business_name: 'Verdant Wellness',
      slug: 'verdant-wellness',
      bio: 'Beauty, fitness, and wellness services you can trust.',
      logo_url: 'https://i.pravatar.cc/100?u=verdant',
      banner_url: HERO_IMAGES[1],
      status: 'approved',
      rating: 4.9,
      review_count: 2100,
      total_sales: 67800,
      pending_balance: 1890,
      commission_rate: 15,
    },
    {
      id: 'demo-seller-004',
      business_name: 'Pending Crafts LLC',
      slug: 'pending-crafts',
      bio: 'Handmade artisan goods — awaiting approval.',
      logo_url: 'https://i.pravatar.cc/100?u=pending-crafts',
      banner_url: null,
      status: 'pending',
      rating: 0,
      review_count: 0,
      total_sales: 0,
      pending_balance: 0,
      commission_rate: 12,
    },
  ];
}

export function getSeedOrdersForCustomer() {
  const products = getSeedProducts().filter((p) => p.product_type === 'physical').slice(0, 6);
  const customer = DEMO_USERS.customer;
  const now = Date.now();

  return [
    {
      id: 'ord-demo-001',
      order_number: 'LM-20250601-A1B2',
      user_id: customer.id,
      status: 'delivered',
      payment_status: 'paid',
      total_amount: 189.97,
      base_currency: 'USD',
      created_at: new Date(now - 14 * 86400000).toISOString(),
      items: products.slice(0, 2).map((p) => ({
        product_id: p.id,
        product_name: p.name,
        quantity: 1,
        unit_price: p.base_price,
        product: p,
      })),
    },
    {
      id: 'ord-demo-002',
      order_number: 'LM-20250608-C3D4',
      user_id: customer.id,
      status: 'shipped',
      payment_status: 'paid',
      total_amount: 74.5,
      base_currency: 'USD',
      created_at: new Date(now - 5 * 86400000).toISOString(),
      items: products.slice(2, 4).map((p) => ({
        product_id: p.id,
        product_name: p.name,
        quantity: 1,
        unit_price: p.base_price,
        product: p,
      })),
    },
    {
      id: 'ord-demo-003',
      order_number: 'LM-20250611-E5F6',
      user_id: customer.id,
      status: 'processing',
      payment_status: 'paid',
      total_amount: 129.0,
      base_currency: 'USD',
      created_at: new Date(now - 1 * 86400000).toISOString(),
      items: products.slice(4, 6).map((p) => ({
        product_id: p.id,
        product_name: p.name,
        quantity: 1,
        unit_price: p.base_price,
        product: p,
      })),
    },
  ];
}

export function getSeedBookingsForCustomer() {
  const services = getSeedProducts().filter((p) => p.product_type === 'booking').slice(0, 3);
  const customer = DEMO_USERS.customer;
  const now = Date.now();

  return services.map((svc, i) => ({
    id: `bkg-demo-00${i + 1}`,
    user_id: customer.id,
    product_id: svc.id,
    status: i === 0 ? 'confirmed' : i === 1 ? 'completed' : 'pending',
    product: svc,
    booking_slot: {
      id: `slot-${svc.id}`,
      start_time: new Date(now + (i + 2) * 86400000).toISOString(),
      end_time: new Date(now + (i + 2) * 86400000 + 3600000).toISOString(),
      price: svc.base_price,
    },
    created_at: new Date(now - i * 3 * 86400000).toISOString(),
  }));
}

export function getSeedNotifications(userId: string) {
  return [
    {
      id: 'notif-1',
      user_id: userId,
      type: 'order',
      message: 'Your order LM-20250608-C3D4 has shipped!',
      read: false,
      link: '/account/orders',
      created_at: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'notif-2',
      user_id: userId,
      type: 'promo',
      message: 'Flash sale: 25% off electronics — ends tonight',
      read: false,
      link: '/deals',
      created_at: new Date(Date.now() - 7200000).toISOString(),
    },
    {
      id: 'notif-3',
      user_id: userId,
      type: 'loyalty',
      message: 'You earned 150 loyalty points on your last order',
      read: true,
      link: '/account/rewards',
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ];
}

export function getSeedReviews(productId: string) {
  const names = ['Sarah K.', 'Marcus T.', 'Elena R.', 'David L.', 'Priya M.'];
  return names.map((name, i) => ({
    id: `rev-${productId}-${i}`,
    product_id: productId,
    user_name: name,
    rating: 4 + (i % 2),
    title: ['Great quality', 'Exceeded expectations', 'Solid purchase', 'Love it', 'Would buy again'][i],
    body: [
      'Arrived quickly and looks even better in person. Packaging was careful and the quality feels premium.',
      "I've already recommended this to a friend. Setup was straightforward and it works exactly as described.",
      'Solid build, fair price, and customer support answered my sizing question the same day.',
      'This has become part of my daily routine. The finish is excellent and it matches the photos.',
      'Would buy again. Shipping was on time and the item was packed well — no surprises.',
    ][i],
    verified_purchase: i % 2 === 0,
    created_at: new Date(Date.now() - (i + 1) * 5 * 86400000).toISOString(),
  }));
}

export function getSeedProductQuestions(productId: string) {
  return [
    {
      id: `qa-${productId}-1`,
      product_id: productId,
      question: 'Is this item covered by a warranty?',
      answer: 'Yes — all Lumina Market products include a 1-year manufacturer warranty.',
      answered_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
      profiles: { full_name: 'Alex M.' },
    },
    {
      id: `qa-${productId}-2`,
      product_id: productId,
      question: 'How long does standard shipping take?',
      answer: 'Most orders arrive within 3–5 business days. Express options are available at checkout.',
      answered_at: new Date(Date.now() - 86400000).toISOString(),
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      profiles: { full_name: 'Jordan B.' },
    },
  ];
}

export function getSeedSocialPosts() {
  return {
    instagram: [
      { id: 'ig-1', caption: 'New arrivals dropping this week ✨ #LuminaMarket', image_url: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=400&q=80', likes: 1240 },
      { id: 'ig-2', caption: 'Behind the scenes at our seller summit', image_url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=400&q=80', likes: 890 },
    ],
    facebook: [
      { id: 'fb-1', message: 'Summer sale is live! Shop now at Lumina Market.', image_url: 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=600&q=80', shares: 45 },
    ],
  };
}
