import { createClient } from '@/lib/supabase/server';
import { requireSeller } from '@/lib/utils/auth';
import { getSellerProducts } from '@/lib/utils/seller';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const CreateProductSchema = z.object({
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(255),
  description: z.string().optional(),
  short_description: z.string().optional(),
  base_price: z.number().positive(),
  compare_at_price: z.number().positive().optional(),
  category_id: z.string().uuid().optional(),
  sku: z.string().optional(),
  track_inventory: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  product_type: z.enum(['physical', 'digital', 'service']).default('physical'),
  requires_shipping: z.boolean().default(true),
  weight: z.number().optional(),
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
});

export async function GET(request: Request) {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const search = searchParams.get('search') || '';

  try {
    const result = await getSellerProducts(user.id, { page, limit, search });
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  const body = await request.json();
  const parsed = CreateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  // Verify seller is approved
  const supabase = await createClient();
  const { data: sellerProfile } = await supabase
    .from('seller_profiles')
    .select('status')
    .eq('id', user.id)
    .single();

  if (!sellerProfile || sellerProfile.status !== 'approved') {
    return NextResponse.json(
      { error: 'Your seller account must be approved before listing products.' },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from('products')
    .insert({
      ...parsed.data,
      seller_id: user.id,
    } as any)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ product: data }, { status: 201 });
}
