import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const CreateTicketSchema = z.object({
  subject: z.string().min(5).max(200),
  description: z.string().min(10).max(5000),
  order_id: z.string().uuid().optional(),
  category: z.string().max(50).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
});

export async function GET() {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const supabase = await createClient();

  const { data, error, count } = await supabase
    .from('support_tickets')
    .select(`
      *,
      ticket_messages(count),
      profiles!assigned_to(full_name, avatar_url)
    `, { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ tickets: data ?? [], total: count ?? 0 });
}

export async function POST(request: Request) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = CreateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('support_tickets')
    .insert({
      user_id: user.id,
      ...parsed.data,
    } as any)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ticket: data }, { status: 201 });
}
