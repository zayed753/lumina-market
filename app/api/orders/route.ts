import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';

export async function GET() {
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
    .or(`user_id.eq.${user.id},customer_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: data ?? [] });
}
