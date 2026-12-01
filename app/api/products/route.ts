import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { invalidateCache, CacheKeys } from '@/lib/cache/redis';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const category = searchParams.get('category');
  const search = searchParams.get('search');
  const featured = searchParams.get('featured');
  const product_type = searchParams.get('product_type');

  const supabase = await createClient();

  let query = supabase
    .from('products')
    .select('*, product_categories(name, slug)', { count: 'exact' });

  if (category) {
    query = query.eq('category_id', category);
  }

  if (product_type) {
    query = query.eq('product_type', product_type);
  }

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }

  if (featured === 'true') {
    query = query.eq('is_featured', true);
  }

  query = query.eq('is_active', true);

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error, count } = await query
    .range(from, to)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    products: data,
    pagination: {
      page,
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
  });
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const body = await request.json();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('products')
    .insert({
      name: body.name,
      slug: body.slug,
      description: body.description,
      short_description: body.shortDescription,
      base_price: body.basePrice,
      compare_at_price: body.compareAtPrice,
      category_id: body.categoryId,
      sku: body.sku,
      track_inventory: body.trackInventory ?? true,
      is_featured: body.isFeatured ?? false,
      is_active: body.isActive ?? true,
      product_type: body.productType || 'physical',
      requires_shipping: body.requiresShipping ?? true,
      weight: body.weight,
      meta_title: body.metaTitle,
      meta_description: body.metaDescription,
    } as any)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Invalidate product listing caches
  await invalidateCache(CacheKeys.featuredProducts());

  return NextResponse.json({ product: data }, { status: 201 });
}
