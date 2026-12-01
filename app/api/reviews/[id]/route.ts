import { createClient } from '@/lib/supabase/server';
import { requireAuth, requireAdmin } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const UpdateSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().max(200).optional(),
  body: z.string().max(5000).optional(),
  // Admin only
  status: z.enum(['approved', 'pending', 'hidden']).optional(),
  // Seller response
  seller_response: z.string().max(2000).optional(),
});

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

  const { data: existing } = await supabase
    .from('reviews')
    .select('user_id, product_id, products(seller_id)')
    .eq('id', id)
    .single();

  if (!existing) return NextResponse.json({ error: 'Review not found' }, { status: 404 });

  const updateData: Record<string, any> = {};

  // Owner can update their own review content
  if (existing.user_id === user.id) {
    if (parsed.data.rating !== undefined) updateData.rating = parsed.data.rating;
    if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
    if (parsed.data.body !== undefined) updateData.body = parsed.data.body;
  }

  // Seller can respond to reviews on their products
  const product = existing.products as any;
  if (product?.seller_id === user.id && parsed.data.seller_response !== undefined) {
    updateData.seller_response = parsed.data.seller_response;
    updateData.seller_response_at = new Date().toISOString();
  }

  // Admin can change status
  if (parsed.data.status) {
    try {
      await requireAdmin();
      updateData.status = parsed.data.status;
    } catch {
      // not admin, ignore status field
    }
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: 'No valid updates' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('reviews')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ review: data });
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

  const { data: existing } = await supabase
    .from('reviews')
    .select('user_id')
    .eq('id', id)
    .single();

  if (!existing) return NextResponse.json({ error: 'Review not found' }, { status: 404 });

  // Only owner or admin can delete
  if (existing.user_id !== user.id) {
    try {
      await requireAdmin();
    } catch {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }
  }

  const { error } = await supabase.from('reviews').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
