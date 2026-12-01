import { createClient } from '@/lib/supabase/server';
import { requireSeller } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const from = (page - 1) * limit;

  const supabase = await createClient();

  // Fetch bookings for services owned by this seller
  const { data, error, count } = await supabase
    .from('bookings')
    .select(`
      *,
      services(name, seller_id),
      profiles(full_name, email)
    `, { count: 'exact' })
    .eq('services.seller_id', user.id)
    .range(from, from + limit - 1)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    bookings: data ?? [],
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  });
}
