import { createClient } from '@/lib/supabase/server';
import { requireSeller } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const UpdateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  short_description: z.string().optional(),
  base_price: z.number().positive().optional(),
  compare_at_price: z.number().positive().nullable().optional(),
  is_active: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  track_inventory: z.boolean().optional(),
  weight: z.number().nullable().optional(),
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();

  // Ensure seller owns this product
  const { data: existing } = await supabase
    .from('products')
    .select('id, seller_id')
    .eq('id', id)
    .single();

  if (!existing || existing.seller_id !== user.id) {
    return NextResponse.json({ error: 'Product not found or access denied' }, { status: 404 });
  }

  const { data, error } = await supabase
    .from('products')
    .update(parsed.data as any)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ product: data });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from('products')
    .select('id, seller_id')
    .eq('id', id)
    .single();

  if (!existing || existing.seller_id !== user.id) {
    return NextResponse.json({ error: 'Product not found or access denied' }, { status: 404 });
  }

  // Soft-delete: deactivate instead of hard delete to preserve order history
  const { error } = await supabase
    .from('products')
    .update({ is_active: false } as any)
    .eq('id', id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
