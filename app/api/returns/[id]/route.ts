import { createClient } from '@/lib/supabase/server';
import { requireAuth, requireAdmin } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const AdminUpdateSchema = z.object({
  status: z.enum(['approved', 'rejected', 'received', 'refunded', 'closed']),
  notes: z.string().optional(),
  refund_amount: z.number().positive().optional(),
  return_tracking_num: z.string().optional(),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('returns')
    .select('*, orders(order_number, total_amount, created_at, order_items(*, products(name)))')
    .eq('id', id)
    .single();

  if (error || !data) return NextResponse.json({ error: 'Return not found' }, { status: 404 });

  // Only owner or admin
  if (data.user_id !== user.id) {
    try { await requireAdmin(); } catch {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }
  }

  return NextResponse.json({ return: data });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const parsed = AdminUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();

  const updateData: Record<string, any> = {
    status: parsed.data.status,
  };
  if (parsed.data.notes) updateData.notes = parsed.data.notes;
  if (parsed.data.refund_amount) updateData.refund_amount = parsed.data.refund_amount;
  if (parsed.data.return_tracking_num) updateData.return_tracking_num = parsed.data.return_tracking_num;
  if (parsed.data.status === 'refunded') updateData.refunded_at = new Date().toISOString();

  const { data, error } = await supabase
    .from('returns')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ return: data });
}
