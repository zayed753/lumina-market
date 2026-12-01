import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';

export async function GET() {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('product_categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order');
  
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  
  return NextResponse.json({ categories: data });
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  
  const body = await request.json();
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('product_categories')
    .insert({
      name: body.name,
      slug: body.slug,
      description: body.description,
    } as any)
    .select()
    .single();
  
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  
  return NextResponse.json({ category: data }, { status: 201 });
}
