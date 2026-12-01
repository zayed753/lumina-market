import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const from = (page - 1) * limit;

  if (!query.trim()) {
    return NextResponse.json({ products: [], suggestions: [], pagination: { page, limit, total: 0, totalPages: 0 } });
  }

  const supabase = await createClient();

  // Log search query
  try {
    await supabase
      .from('search_queries')
      .insert({ query: query.trim() } as any);
  } catch {
    // Don't fail the search request if analytics logging fails.
  }

  // Full-text search
  const { data, error, count } = await supabase
    .from('products')
    .select(`
      id, name, slug, base_price, average_rating, review_count,
      product_categories(name)
    `, { count: 'exact' })
    .textSearch('search_vector', query)
    .eq('is_active', true)
    .range(from, from + limit - 1)
    .order('average_rating', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    products: data ?? [],
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  });
}
