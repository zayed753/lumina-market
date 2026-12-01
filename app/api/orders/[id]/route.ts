import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await (supabase as any)
    .from('orders')
    .select(`
      *,
      items:order_items(
        id,
        product_id,
        quantity,
        unit_price,
        subtotal,
        product_name,
        variant_title
      ),
      invoice:invoice_documents(id, invoice_number, generated_at)
    `)
    .eq('id', id)
    .or(`user_id.eq.${user.id},customer_id.eq.${user.id}`)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  return NextResponse.json({ order: data });
}
