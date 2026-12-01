import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { invalidateCache, CacheKeys } from '@/lib/cache/redis';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('products')
    .select('*, product_categories(id, name, slug), product_images(id, image_url, alt_text, display_order, is_primary), product_variants(*)')
    .eq('id', id)
    .single();

  if (error) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  return NextResponse.json({ product: data });
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('products')
    .update({
      name: body.name,
      slug: body.slug,
      description: body.description,
      base_price: body.basePrice,
      is_featured: body.isFeatured,
      is_active: body.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await invalidateCache(CacheKeys.product(id), CacheKeys.featuredProducts());

  return NextResponse.json({ product: data });
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const { id } = await params;
  const supabase = await createClient();

  const { error } = await supabase.from('products').delete().eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await invalidateCache(CacheKeys.product(id), CacheKeys.featuredProducts());

  return NextResponse.json({ message: 'Product deleted' });
}
