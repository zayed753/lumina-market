import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const status = searchParams.get('status') || '';
  const from = (page - 1) * limit;

  const supabase = await createClient();

  let query = supabase
    .from('returns')
    .select(`
      *,
      orders(order_number, total_amount),
      profiles(full_name, email)
    `, { count: 'exact' });

  if (status) query = query.eq('status', status);

  const { data, error, count } = await query
    .range(from, from + limit - 1)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    returns: data ?? [],
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  });
}
