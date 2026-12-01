import { createClient } from '@/lib/supabase/server';
import { sendEmail } from '@/lib/email/service';

function escapePdfText(input: string) {
  return input.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function buildPdf(lines: string[]) {
  const pageLines = lines.length > 0 ? lines : ['Invoice unavailable'];
  const content = [
    'BT',
    '/F1 12 Tf',
    '50 770 Td',
    ...pageLines.flatMap((line, index) => {
      const escaped = escapePdfText(line);
      return index === 0 ? [`(${escaped}) Tj`] : ['0 -16 Td', `(${escaped}) Tj`];
    }),
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    `5 0 obj << /Length ${Buffer.byteLength(content, 'utf8')} >> stream\n${content}\nendstream\nendobj`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];

  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${object}\n`;
  }

  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';

  for (let index = 1; index < offsets.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, 'utf8');
}

function normalizeOrderAmount(order: any, key: string, fallbackKey?: string) {
  const direct = order?.[key];
  if (typeof direct === 'number') {
    return direct;
  }

  const fallback = fallbackKey ? order?.[fallbackKey] : undefined;
  return typeof fallback === 'number' ? fallback : 0;
}

export async function getOrderForInvoice(orderId: string) {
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
      )
    `)
    .eq('id', orderId)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function ensureInvoiceDocument(orderId: string) {
  const supabase = await createClient();

  const { data: existing } = await (supabase as any)
    .from('invoice_documents')
    .select('*')
    .eq('order_id', orderId)
    .single();

  if (existing) {
    return existing;
  }

  const order = await getOrderForInvoice(orderId);
  const invoiceNumber = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${orderId.slice(0, 8).toUpperCase()}`;

  const customerSnapshot = {
    customerName: order.customer_name,
    customerEmail: order.customer_email,
    shippingAddress: order.shipping_address,
    billingAddress: order.billing_address,
  };

  const { data, error } = await (supabase as any)
    .from('invoice_documents')
    .insert({
      order_id: orderId,
      invoice_number: invoiceNumber,
      order_currency: order.display_currency ?? order.base_currency ?? order.currency ?? 'USD',
      exchange_rate: order.exchange_rate ?? 1,
      subtotal_amount: normalizeOrderAmount(order, 'display_subtotal', 'subtotal'),
      shipping_amount: normalizeOrderAmount(order, 'display_shipping_amount', 'shipping_amount'),
      tax_amount: normalizeOrderAmount(order, 'display_tax_amount', 'tax_amount'),
      discount_amount: normalizeOrderAmount(order, 'display_discount_amount', 'discount_amount'),
      total_amount: normalizeOrderAmount(order, 'display_total_amount', 'total_amount'),
      company_name: order.b2b_company_name,
      tax_id: order.b2b_tax_id,
      vat_number: order.vat_number,
      gst_number: order.gst_number,
      customer_snapshot: customerSnapshot,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  await (supabase as any)
    .from('orders')
    .update({
      invoice_number: invoiceNumber,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);

  return data;
}

export async function generateInvoicePdf(orderId: string) {
  const order = await getOrderForInvoice(orderId);
  const invoice = await ensureInvoiceDocument(orderId);

  const lines = [
    `Invoice ${invoice.invoice_number}`,
    `Order ${order.order_number ?? order.id}`,
    `Generated ${new Date(invoice.generated_at ?? new Date().toISOString()).toLocaleString()}`,
    '',
    `Customer: ${order.customer_name ?? 'Guest Customer'}`,
    `Email: ${order.customer_email ?? 'N/A'}`,
    '',
    ...((order.items ?? []) as any[]).flatMap((item) => {
      const amount = typeof item.subtotal === 'number' ? item.subtotal : (item.unit_price ?? 0) * (item.quantity ?? 1);
      const label = [item.product_name ?? 'Product', item.variant_title].filter(Boolean).join(' - ');
      return [`${label} x${item.quantity ?? 1}  ${amount.toFixed(2)}`];
    }),
    '',
    `Subtotal: ${normalizeOrderAmount(order, 'display_subtotal', 'subtotal').toFixed(2)} ${invoice.order_currency}`,
    `Shipping: ${normalizeOrderAmount(order, 'display_shipping_amount', 'shipping_amount').toFixed(2)} ${invoice.order_currency}`,
    `Tax: ${normalizeOrderAmount(order, 'display_tax_amount', 'tax_amount').toFixed(2)} ${invoice.order_currency}`,
    `Discount: ${normalizeOrderAmount(order, 'display_discount_amount', 'discount_amount').toFixed(2)} ${invoice.order_currency}`,
    `Total: ${normalizeOrderAmount(order, 'display_total_amount', 'total_amount').toFixed(2)} ${invoice.order_currency}`,
  ];

  if (invoice.company_name || invoice.tax_id || invoice.vat_number || invoice.gst_number) {
    lines.push('');
    lines.push('Business billing details');
    if (invoice.company_name) lines.push(`Company: ${invoice.company_name}`);
    if (invoice.tax_id) lines.push(`Tax ID: ${invoice.tax_id}`);
    if (invoice.vat_number) lines.push(`VAT: ${invoice.vat_number}`);
    if (invoice.gst_number) lines.push(`GST: ${invoice.gst_number}`);
  }

  return {
    invoice,
    pdf: buildPdf(lines),
  };
}

export async function sendInvoiceEmail(orderId: string) {
  const supabase = await createClient();
  const order = await getOrderForInvoice(orderId);
  const invoice = await ensureInvoiceDocument(orderId);

  if (!order.customer_email) {
    return { success: false, reason: 'missing_email' };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const invoiceUrl = `${appUrl}/api/orders/${orderId}/invoice`;

  const result = await sendEmail({
    to: order.customer_email,
    subject: `Invoice ${invoice.invoice_number} for order ${order.order_number ?? order.id}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="font-size: 24px;">Your invoice is ready</h1>
        <p>Thanks for your order${order.customer_name ? `, ${order.customer_name}` : ''}.</p>
        <p>Your invoice <strong>${invoice.invoice_number}</strong> is ready for download.</p>
        <p>
          <a href="${invoiceUrl}" style="display: inline-block; background: #111827; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
            Download Invoice PDF
          </a>
        </p>
      </div>
    `,
  });

  if (result.success) {
    const timestamp = new Date().toISOString();

    await (supabase as any)
      .from('invoice_documents')
      .update({ emailed_at: timestamp, updated_at: timestamp })
      .eq('order_id', orderId);

    await (supabase as any)
      .from('orders')
      .update({ invoice_sent_at: timestamp, receipt_sent_at: timestamp, updated_at: timestamp })
      .eq('id', orderId);
  }

  return result;
}
