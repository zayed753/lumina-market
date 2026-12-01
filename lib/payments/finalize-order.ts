import { createClient } from '@/lib/supabase/server';
import { ensureInvoiceDocument, sendInvoiceEmail } from '@/lib/payments/invoices';
import { activateSubscriptionFromOrder } from '@/lib/payments/subscriptions';

export async function finalizePaidOrder(
  orderId: string,
  options?: {
    stripeCustomerId?: string | null;
    stripePaymentMethodId?: string | null;
  }
) {
  const supabase = await createClient();
  const { data: order } = await (supabase as any)
    .from('orders')
    .select('id, subscription_metadata, invoice_sent_at, customer_email')
    .eq('id', orderId)
    .single();

  if (!order) {
    return;
  }

  await ensureInvoiceDocument(orderId);

  if (order.customer_email && !order.invoice_sent_at) {
    await sendInvoiceEmail(orderId);
  }

  if (order.subscription_metadata?.enabled) {
    await activateSubscriptionFromOrder(orderId, options);
  }
}
