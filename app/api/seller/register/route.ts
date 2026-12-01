import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { generateSellerSlug } from '@/lib/utils/seller';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const RegisterSchema = z.object({
  business_name: z.string().min(2).max(100),
  bio: z.string().max(1000).optional(),
  website_url: z.string().url().optional().or(z.literal('')),
  tax_id: z.string().max(50).optional(),
  bank_account_name: z.string().max(100).optional(),
  bank_account_number: z.string().max(50).optional(),
  bank_routing_number: z.string().max(20).optional(),
  payout_schedule: z.enum(['daily', 'weekly', 'monthly', 'manual']).default('weekly'),
});

export async function POST(request: Request) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();

  // Check if user already has a seller profile
  const { data: existing } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('id', user.id)
    .single();

  if (existing) {
    return NextResponse.json(
      { error: 'You already have a seller application.', status: existing.status },
      { status: 409 }
    );
  }

  const slug = await generateSellerSlug(parsed.data.business_name);

  // Update user role to seller
  const { error: roleError } = await supabase
    .from('profiles')
    .update({ role: 'seller' })
    .eq('id', user.id);

  if (roleError) {
    return NextResponse.json({ error: 'Failed to update user role' }, { status: 500 });
  }

  // Create seller profile
  const { data: sellerProfile, error } = await supabase
    .from('seller_profiles')
    .insert({
      id: user.id,
      business_name: parsed.data.business_name,
      slug,
      bio: parsed.data.bio || null,
      website_url: parsed.data.website_url || null,
      tax_id: parsed.data.tax_id || null,
      bank_account_name: parsed.data.bank_account_name || null,
      bank_account_number: parsed.data.bank_account_number || null,
      bank_routing_number: parsed.data.bank_routing_number || null,
      payout_schedule: parsed.data.payout_schedule,
      status: 'pending',
    } as any)
    .select()
    .single();

  if (error) {
    // Rollback role change on failure
    await supabase.from('profiles').update({ role: 'customer' }).eq('id', user.id);
    console.error('Seller profile insert error:', error);
    return NextResponse.json({ error: `Failed to create seller profile: ${error.message}` }, { status: 500 });
  }

  return NextResponse.json({ seller: sellerProfile }, { status: 201 });
}
