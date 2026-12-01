import { createClient } from '@/lib/supabase/server';

export interface SellerDashboardStats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  activeProducts: number;
  pendingBalance: number;
  totalPayouts: number;
  averageRating: number;
  reviewCount: number;
}

export interface SellerProduct {
  id: string;
  name: string;
  slug: string;
  base_price: number;
  is_active: boolean;
  is_featured: boolean;
  product_type: string;
  stock_quantity: number | null;
  category: string | null;
  created_at: string;
}

export interface SellerOrder {
  id: string;
  order_number: string;
  status: string;
  created_at: string;
  customer_name: string | null;
  item_total: number;
  seller_earnings: number;
  items: {
    product_name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
  }[];
}

export interface SellerPayout {
  id: string;
  amount: number;
  currency: string;
  status: string;
  payout_method: string;
  period_start: string | null;
  period_end: string | null;
  paid_at: string | null;
  created_at: string;
}

export async function getSellerDashboardStats(sellerId: string): Promise<SellerDashboardStats> {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from('seller_profiles')
    .select('total_sales, total_payouts, pending_balance, rating, review_count')
    .eq('id', sellerId)
    .single();

  const { count: totalOrders } = await supabase
    .from('order_items')
    .select('*', { count: 'exact', head: true })
    .eq('seller_id', sellerId);

  const { count: pendingOrders } = await supabase
    .from('order_items')
    .select('*', { count: 'exact', head: true })
    .eq('seller_id', sellerId)
    .eq('payout_status', 'pending');

  const { count: activeProducts } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('seller_id', sellerId)
    .eq('is_active', true);

  return {
    totalRevenue: profile?.total_sales ?? 0,
    totalOrders: totalOrders ?? 0,
    pendingOrders: pendingOrders ?? 0,
    activeProducts: activeProducts ?? 0,
    pendingBalance: profile?.pending_balance ?? 0,
    totalPayouts: profile?.total_payouts ?? 0,
    averageRating: profile?.rating ?? 0,
    reviewCount: profile?.review_count ?? 0,
  };
}

export async function getSellerProducts(
  sellerId: string,
  { page = 1, limit = 20, search = '' }: { page?: number; limit?: number; search?: string } = {}
) {
  const supabase = await createClient();
  const from = (page - 1) * limit;

  let query = supabase
    .from('products')
    .select('id, name, slug, base_price, is_active, is_featured, product_type, track_inventory, product_categories(name)', { count: 'exact' })
    .eq('seller_id', sellerId);

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }

  const { data, error, count } = await query
    .range(from, from + limit - 1)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return {
    products: data ?? [],
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  };
}

export async function getSellerOrders(
  sellerId: string,
  { page = 1, limit = 20, status = '' }: { page?: number; limit?: number; status?: string } = {}
) {
  const supabase = await createClient();
  const from = (page - 1) * limit;

  let query = supabase
    .from('order_items')
    .select(`
      id,
      quantity,
      unit_price,
      total_price,
      seller_earnings,
      payout_status,
      orders!inner(
        id,
        order_number,
        status,
        created_at,
        profiles(full_name, email)
      ),
      products(name)
    `, { count: 'exact' })
    .eq('seller_id', sellerId);

  if (status) {
    query = (query as any).eq('orders.status', status);
  }

  const { data, error, count } = await query
    .range(from, from + limit - 1)
    .order('created_at', { ascending: false, foreignTable: 'orders' });

  if (error) throw error;

  return {
    items: data ?? [],
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  };
}

export async function getSellerPayouts(
  sellerId: string,
  { page = 1, limit = 20 }: { page?: number; limit?: number } = {}
) {
  const supabase = await createClient();
  const from = (page - 1) * limit;

  const { data, error, count } = await supabase
    .from('seller_payouts')
    .select('*', { count: 'exact' })
    .eq('seller_id', sellerId)
    .range(from, from + limit - 1)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return {
    payouts: data ?? [],
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  };
}

export async function getSellerBySlug(slug: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('seller_profiles')
    .select('*, profiles(full_name, avatar_url)')
    .eq('slug', slug)
    .eq('status', 'approved')
    .single();

  if (error) return null;
  return data;
}

export async function getSellerPublicProducts(sellerId: string, { page = 1, limit = 20 } = {}) {
  const supabase = await createClient();
  const from = (page - 1) * limit;

  const { data, error, count } = await supabase
    .from('products')
    .select('*, product_categories(name, slug)', { count: 'exact' })
    .eq('seller_id', sellerId)
    .eq('is_active', true)
    .range(from, from + limit - 1)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return {
    products: data ?? [],
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  };
}

export async function generateSellerSlug(businessName: string): Promise<string> {
  const base = businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const supabase = await createClient();
  const { data } = await supabase
    .from('seller_profiles')
    .select('slug')
    .ilike('slug', `${base}%`);

  if (!data || data.length === 0) return base;
  return `${base}-${data.length}`;
}

export async function getSellerEarningsSummary(sellerId: string) {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from('seller_profiles')
    .select('pending_balance, total_payouts, total_sales, commission_rate')
    .eq('id', sellerId)
    .single();

  const { data: recentPayouts } = await supabase
    .from('seller_payouts')
    .select('amount, status, paid_at, period_start, period_end')
    .eq('seller_id', sellerId)
    .order('created_at', { ascending: false })
    .limit(5);

  return {
    pendingBalance: profile?.pending_balance ?? 0,
    totalPayouts: profile?.total_payouts ?? 0,
    totalSales: profile?.total_sales ?? 0,
    commissionRate: profile?.commission_rate ?? 10,
    recentPayouts: recentPayouts ?? [],
  };
}
