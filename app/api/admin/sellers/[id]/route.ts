import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const ActionSchema = z.object({
  action: z.enum(['approve', 'reject', 'suspend', 'unsuspend']),
  rejection_reason: z.string().optional(),
  commission_rate: z.number().min(0).max(100).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let adminUser;
  try {
    adminUser = await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();

  const updateData: Record<string, any> = {};
  const { action } = parsed.data;

  if (action === 'approve') {
    updateData.status = 'approved';
    updateData.approved_at = new Date().toISOString();
    updateData.approved_by = adminUser.id;
    updateData.rejection_reason = null;
  } else if (action === 'reject') {
    updateData.status = 'rejected';
    updateData.rejection_reason = parsed.data.rejection_reason ?? null;
  } else if (action === 'suspend') {
    updateData.status = 'suspended';
  } else if (action === 'unsuspend') {
    updateData.status = 'approved';
  }

  if (parsed.data.commission_rate !== undefined) {
    updateData.commission_rate = parsed.data.commission_rate;
  }

  const { data, error } = await supabase
    .from('seller_profiles')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ seller: data });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('seller_profiles')
    .select('*, profiles(full_name, email, avatar_url, phone)')
    .eq('id', id)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  return NextResponse.json({ seller: data });
}
