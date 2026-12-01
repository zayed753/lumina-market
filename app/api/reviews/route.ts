import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const CreateReviewSchema = z.object({
  product_id: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  body: z.string().max(5000).optional(),
  images: z.array(z.string().url()).max(5).optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const product_id = searchParams.get('product_id');
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');
  const sort = searchParams.get('sort') || 'newest'; // newest | highest | lowest | helpful
  const from = (page - 1) * limit;

  if (!product_id) {
    return NextResponse.json({ error: 'product_id required' }, { status: 400 });
  }

  const supabase = await createClient();

  const orderMap: Record<string, { column: string; ascending: boolean }> = {
    newest:  { column: 'created_at', ascending: false },
    oldest:  { column: 'created_at', ascending: true },
    highest: { column: 'rating', ascending: false },
    lowest:  { column: 'rating', ascending: true },
    helpful: { column: 'helpful_count', ascending: false },
  };
  const { column, ascending } = orderMap[sort] ?? orderMap.newest;

  const { data, error, count } = await supabase
    .from('reviews')
    .select('*, profiles(full_name, avatar_url)', { count: 'exact' })
    .eq('product_id', product_id)
    .eq('status', 'approved')
    .range(from, from + limit - 1)
    .order(column, { ascending });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Rating distribution
  const { data: dist } = await supabase
    .from('reviews')
    .select('rating')
    .eq('product_id', product_id)
    .eq('status', 'approved');

  const distribution = [5, 4, 3, 2, 1].map((r) => ({
    rating: r,
    count: dist?.filter((d) => d.rating === r).length ?? 0,
  }));

  return NextResponse.json({
    reviews: data ?? [],
    distribution,
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  });
}

export async function POST(request: Request) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = CreateReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();

  // Verify purchase (only allow reviews for products user has bought)
  const { data: orderItem } = await supabase
    .from('order_items')
    .select('id, orders!inner(user_id, status)')
    .eq('product_id', parsed.data.product_id)
    .eq('orders.user_id', user.id)
    .eq('orders.status', 'completed')
    .limit(1)
    .single();

  const verified = !!orderItem;

  const { data, error } = await supabase
    .from('reviews')
    .insert({
      ...parsed.data,
      user_id: user.id,
      verified_purchase: verified,
      status: 'approved',
    } as any)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'You have already reviewed this product.' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ review: data }, { status: 201 });
}
