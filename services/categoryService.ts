import { createClient } from '@/lib/supabase/server';
import { cachedGet, CacheKeys } from '@/lib/cache/redis';
import { getDemoCategories, isDemoMode } from '@/lib/demo/data';

export async function getCategories() {
  if (isDemoMode()) return getDemoCategories();

  return cachedGet(
    CacheKeys.categories(),
    async () => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('product_categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) {
    console.error('Error fetching categories:', error);
    return [];
  }

  return data || [];
    },
    600
  );
}

export async function getCategory(id: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('product_categories')
    .select('*')
    .eq('id', id)
    .eq('is_active', true)
    .single();

  if (error) throw error;

  return data;
}

export async function getCategoryBySlug(slug: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('product_categories')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single();

  if (error) throw error;

  return data;
}

export async function getCategoryWithProducts(slug: string, page = 1, limit = 20) {
  const supabase = await createClient();

  // Get category
  const category = await getCategoryBySlug(slug);

  // Get products in category
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data: products, error, count } = await supabase
    .from('products')
    .select('*, product_images!inner(image_url, is_primary)', { count: 'exact' })
    .eq('category_id', category.id)
    .eq('is_active', true)
    .range(from, to)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return {
    category,
    products,
    pagination: {
      page,
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
  };
}
