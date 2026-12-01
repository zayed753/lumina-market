import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') || '';

  if (q.length < 2) {
    return NextResponse.json({ suggestions: [] });
  }

  const supabase = await createClient();

  // Get distinct search terms from recent searches + product names
  const { data: searches } = await supabase
    .from('search_queries')
    .select('query')
    .ilike('query', `${q}%`)
    .order('created_at', { ascending: false })
    .limit(5);

  const { data: products } = await supabase
    .from('products')
    .select('name, slug')
    .ilike('name', `${q}%`)
    .eq('is_active', true)
    .limit(5);

  const suggestions = [
    ...(searches?.map((s) => s.query) ?? []),
    ...(products?.map((p) => p.name) ?? []),
  ].filter((v, i, a) => a.indexOf(v) === i); // dedupe

  return NextResponse.json({ suggestions: suggestions.slice(0, 8) });
}
