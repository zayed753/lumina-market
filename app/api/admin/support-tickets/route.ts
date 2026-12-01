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
  const priority = searchParams.get('priority') || '';
  const from = (page - 1) * limit;

  const supabase = await createClient();

  let query = supabase
    .from('support_tickets')
    .select(`
      *,
      profiles(full_name, email),
      ticket_messages(count)
    `, { count: 'exact' });

  if (status) query = query.eq('status', status);
  if (priority) query = query.eq('priority', priority);

  const { data, error, count } = await query
    .range(from, from + limit - 1)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    tickets: data ?? [],
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  });
}
