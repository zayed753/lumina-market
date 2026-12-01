import { createClient } from '@/lib/supabase/server';
import { cachedGet, CacheKeys } from '@/lib/cache/redis';
import {
  filterDemoProducts,
  getDemoBestSellersByCategory,
  getDemoProductBySlug,
  isDemoMode,
} from '@/lib/demo/data';

interface ProductFilters {
  category?: string;
  search?: string;
  featured?: boolean;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  product_type?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'popular';
}

export async function getProducts(filters: ProductFilters = {}, page = 1, limit = 20) {
  if (isDemoMode()) return filterDemoProducts(filters, page, limit);

  const cacheKey = CacheKeys.products(page, JSON.stringify({ ...filters, limit }));
  return cachedGet(
    cacheKey,
    async () => {
  const supabase = await createClient();

  let query = supabase
    .from('products')
    .select('*, product_categories(name, slug), product_images!inner(image_url, is_primary)', { count: 'exact' })
    .eq('is_active', true);

  if (filters.product_type) {
    query = query.eq('product_type', filters.product_type);
  }

  if (filters.category) {
    query = query.eq('category_id', filters.category);
  }

  if (filters.search) {
    query = query.ilike('name', `%${filters.search}%`);
  }

  if (filters.featured) {
    query = query.eq('is_featured', true);
  }

  if (filters.minPrice) {
    query = query.gte('base_price', filters.minPrice);
  }

  if (filters.maxPrice) {
    query = query.lte('base_price', filters.maxPrice);
  }

  if (filters.inStock) {
    query = (query as any).gt('stock_quantity', 0);
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  switch (filters.sort) {
    case 'price_asc':  query = query.order('base_price', { ascending: true });  break;
    case 'price_desc': query = query.order('base_price', { ascending: false }); break;
    case 'rating':     query = (query as any).order('average_rating', { ascending: false }); break;
    case 'popular':    query = (query as any).order('review_count', { ascending: false }); break;
    default:           query = query.order('created_at', { ascending: false }); break;
  }

  const { data, error, count } = await query.range(from, to);

  if (error) throw error;

  return {
    products: data,
    pagination: {
      page,
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
  };
    },
    300
  );
}

export async function getProduct(id: string) {
  return cachedGet(
    CacheKeys.product(id),
    async () => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      product_categories(id, name, slug),
      product_images(id, image_url, alt_text, display_order, is_primary),
      product_variants(*, inventory(*))
    `)
    .eq('id', id)
    .eq('is_active', true)
    .single();

  if (error) throw error;

  return data;
    },
    600
  );
}

export async function getProductBySlug(slug: string) {
  if (isDemoMode()) return getDemoProductBySlug(slug);

  return cachedGet(
    CacheKeys.product(slug),
    async () => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      product_categories(id, name, slug),
      product_images(id, image_url, alt_text, display_order, is_primary),
      product_variants(*, inventory(*))
    `)
    .eq('slug', slug)
    .eq('is_active', true)
    .single();

  if (error) throw error;

  return data;
    },
    600
  );
}

export async function getFeaturedProducts(limit = 8) {
  return cachedGet(
    CacheKeys.featuredProducts(),
    async () => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('products')
    .select('*, product_categories(name, slug), product_images(image_url, is_primary)')
    .eq('is_featured', true)
    .eq('is_active', true)
    .limit(limit);

  if (error) {
    console.error('Error fetching featured products:', error);
    return [];
  }

  return data || [];
    },
    300
  );
}

export async function searchProducts(searchTerm: string, limit = 10) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('products')
    .select('id, name, slug, base_price, product_images!inner(image_url, is_primary)')
    .eq('is_active', true)
    .ilike('name', `%${searchTerm}%`)
    .limit(limit);

  if (error) throw error;

  return data;
}

export async function getProductsByCategory(categorySlug: string, limit = 20) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('products')
    .select('*, product_categories!inner(name, slug), product_images(image_url, is_primary)')
    .eq('product_categories.slug', categorySlug)
    .eq('is_active', true)
    .limit(limit)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching products by category:', error);
    return [];
  }

  return data || [];
}

export async function getBestSellersByCategory(categorySlug: string, limit = 15) {
  if (isDemoMode()) return getDemoBestSellersByCategory(categorySlug, limit);

  const supabase = await createClient();

  // For now, return featured products in category (can be enhanced with sales data later)
  const { data, error } = await supabase
    .from('products')
    .select('*, product_categories!inner(name, slug), product_images(image_url, is_primary)')
    .eq('product_categories.slug', categorySlug)
    .eq('is_active', true)
    .limit(limit)
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching best sellers by category:', error);
    return [];
  }

  return data || [];
}
