import { createClient } from '@/lib/supabase/server';
import { requireSeller } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const UpdateSchema = z.object({
  business_name: z.string().min(2).max(100).optional(),
  bio: z.string().max(1000).optional(),
  website_url: z.string().url().optional().or(z.literal('')),
  logo_url: z.string().url().optional().or(z.literal('')),
  banner_url: z.string().url().optional().or(z.literal('')),
  tax_id: z.string().max(50).optional(),
  bank_account_name: z.string().max(100).optional(),
  bank_account_number: z.string().max(50).optional(),
  bank_routing_number: z.string().max(20).optional(),
  payout_schedule: z.enum(['daily', 'weekly', 'monthly', 'manual']).optional(),
});

export async function GET() {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('seller_profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}

export async function PATCH(request: Request) {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  const body = await request.json();
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('seller_profiles')
    .update(parsed.data as any)
    .eq('id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}
