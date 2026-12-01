import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const UpdateSchema = z.object({
  label: z.string().max(50).optional(),
  full_name: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).optional(),
  address_line1: z.string().min(1).max(200).optional(),
  address_line2: z.string().max(200).optional(),
  city: z.string().min(1).max(100).optional(),
  state: z.string().min(1).max(100).optional(),
  postal_code: z.string().min(1).max(20).optional(),
  country: z.string().min(2).max(2).optional(),
  is_default: z.boolean().optional(),
});

async function verifyOwnership(supabase: any, id: string, userId: string) {
  const { data } = await supabase
    .from('user_addresses')
    .select('id, user_id')
    .eq('id', id)
    .single();
  return data?.user_id === userId ? data : null;
}

export async function PATCH(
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
  const body = await request.json();
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();
  const owned = await verifyOwnership(supabase, id, user.id);
  if (!owned) return NextResponse.json({ error: 'Address not found' }, { status: 404 });

  const { data, error } = await supabase
    .from('user_addresses')
    .update(parsed.data as any)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ address: data });
}

export async function DELETE(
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
  const owned = await verifyOwnership(supabase, id, user.id);
  if (!owned) return NextResponse.json({ error: 'Address not found' }, { status: 404 });

  const { error } = await supabase.from('user_addresses').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
