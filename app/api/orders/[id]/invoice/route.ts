import { NextRequest, NextResponse } from 'next/server';
import { isDemoMode } from '@/lib/demo/isDemoMode';
import { createClient } from '@/lib/supabase/server';
import { generateInvoicePdf } from '@/lib/payments/invoices';
import { requireAuth } from '@/lib/utils/auth';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (isDemoMode()) {
    const text = [
      'LUMINA MARKET — DEMO INVOICE',
      `Order ID: ${id}`,
      `Date: ${new Date().toLocaleDateString()}`,
      '',
      'This is a portfolio demo invoice. Full PDF generation requires a live backend.',
    ].join('\n');
    return new NextResponse(text, {
      headers: {
        'Content-Type': 'text/plain',
        'Content-Disposition': `attachment; filename="invoice-${id}.txt"`,
      },
    });
  }

  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const supabase = await createClient();
  const { data: order } = await (supabase as any)
    .from('orders')
    .select('id, user_id, customer_id')
    .eq('id', id)
    .single();

  if (!order || (order.user_id !== user.id && order.customer_id !== user.id)) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const { invoice, pdf } = await generateInvoicePdf(id);

  return new NextResponse(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${invoice.invoice_number}.pdf"`,
      'Cache-Control': 'private, max-age=0, must-revalidate',
    },
  });
}
