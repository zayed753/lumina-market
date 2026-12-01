import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// GET /api/orders/track/[orderNumber]  — public order tracking
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ orderNumber: string }> }
) {
    try {
        const { orderNumber } = await params;
        const supabase = await createClient();

        const { data: order, error } = await supabase
            .from('orders')
            .select(`
        id,
        order_number,
        status,
        carrier,
        tracking_number,
        tracking_url,
        estimated_delivery,
        created_at,
        shipping_address,
        order_items (
          quantity,
          unit_price,
          products!product_id ( name, images )
        )
      `)
            .eq('order_number', orderNumber)
            .maybeSingle();

        if (error) throw error;
        if (!order) {
            return NextResponse.json({ error: 'Order not found' }, { status: 404 });
        }

        const { data: events } = await supabase
            .from('order_tracking_events')
            .select('id, status, location, description, occurred_at')
            .eq('order_id', order.id)
            .order('occurred_at', { ascending: false });

        const items = ((order as any).order_items ?? []).map((oi: any) => ({
            name: oi.products?.name ?? 'Product',
            quantity: oi.quantity,
            price: oi.unit_price,
            image: Array.isArray(oi.products?.images) ? oi.products.images[0] : null,
        }));

        return NextResponse.json({
            order: {
                order_number: order.order_number,
                status: order.status,
                carrier: (order as any).carrier,
                tracking_number: (order as any).tracking_number,
                tracking_url: (order as any).tracking_url,
                estimated_delivery: (order as any).estimated_delivery,
                created_at: order.created_at,
                shipping_address: (order as any).shipping_address ?? {},
                items,
                tracking_events: events ?? [],
            },
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Failed to fetch order' }, { status: 500 });
    }
}
