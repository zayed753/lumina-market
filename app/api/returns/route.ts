import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const CreateReturnSchema = z.object({
  order_id: z.string().uuid(),
  items: z.array(z.object({
    order_item_id: z.string().uuid(),
    quantity: z.number().int().positive(),
    reason: z.string().min(1),
  })).min(1),
  reason: z.string().min(5).max(1000),
});

export async function GET() {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('returns')
    .select('*, orders(order_number, created_at)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ returns: data ?? [] });
}

export async function POST(request: Request) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = CreateReturnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();

  // Verify order belongs to user and is completed/delivered
  const { data: order } = await supabase
    .from('orders')
    .select('id, user_id, status')
    .eq('id', parsed.data.order_id)
    .single();

  if (!order || order.user_id !== user.id) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  if (!['completed', 'delivered'].includes(order.status)) {
    return NextResponse.json(
      { error: 'Returns can only be requested for completed orders.' },
      { status: 422 }
    );
  }

  // Check no existing active return for this order
  const { data: existingReturn } = await supabase
    .from('returns')
    .select('id, status')
    .eq('order_id', parsed.data.order_id)
    .not('status', 'in', '("rejected","closed")')
    .single();

  if (existingReturn) {
    return NextResponse.json(
      { error: 'A return request already exists for this order.', returnId: existingReturn.id },
      { status: 409 }
    );
  }

  const { data, error } = await supabase
    .from('returns')
    .insert({
      order_id: parsed.data.order_id,
      user_id: user.id,
      items: parsed.data.items,
      reason: parsed.data.reason,
      status: 'requested',
    } as any)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ return: data }, { status: 201 });
}
