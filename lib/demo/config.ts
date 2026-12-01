/**
 * Lumina Market — portfolio demo configuration.
 * Session data uses sessionStorage and clears when the tab closes.
 */

export const DEMO_STORAGE_KEY = 'lumina_demo_v1';

export const BRAND = {
  name: 'Lumina',
  suffix: 'Market',
  fullName: 'Lumina Market',
  tagline: 'Discover. Shop. Book.',
  domain: 'lumina.market',
} as const;

export const BRAND_COLORS = {
  header: '#0f172a',
  headerSecondary: '#1e293b',
  accent: '#0d9488',
  accentHover: '#0f766e',
  cta: '#d97706',
  ctaHover: '#b45309',
} as const;

export type DemoRole = 'customer' | 'seller' | 'admin';

export const DEMO_USERS: Record<
  DemoRole,
  { id: string; email: string; full_name: string; role: DemoRole; avatar_url: string | null; phone: string }
> = {
  customer: {
    id: 'demo-customer-001',
    email: 'alex.morgan@demo.lumina.market',
    full_name: 'Alex Morgan',
    role: 'customer',
    avatar_url: 'https://i.pravatar.cc/150?u=demo-customer',
    phone: '+1 (555) 014-2001',
  },
  seller: {
    id: 'demo-seller-001',
    email: 'jordan.blake@demo.lumina.market',
    full_name: 'Jordan Blake',
    role: 'seller',
    avatar_url: 'https://i.pravatar.cc/150?u=demo-seller',
    phone: '+1 (555) 014-2002',
  },
  admin: {
    id: 'demo-admin-001',
    email: 'taylor.reed@demo.lumina.market',
    full_name: 'Taylor Reed',
    role: 'admin',
    avatar_url: 'https://i.pravatar.cc/150?u=demo-admin',
    phone: '+1 (555) 014-2003',
  },
};

export const DEMO_ROLE_ROUTES: Record<DemoRole, string> = {
  customer: '/account',
  seller: '/seller/dashboard',
  admin: '/admin/dashboard',
};
