import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';

// GET /api/admin/analytics/export?type=orders|products&period=30d
export async function GET(req: NextRequest) {
    try {
        await requireAdmin();
    } catch {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sp = req.nextUrl.searchParams;
    const type = sp.get('type') ?? 'orders';
    const days = sp.get('period') === '7d' ? 7 : sp.get('period') === '90d' ? 90 : sp.get('period') === '1y' ? 365 : 30;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

    const supabase = await createClient();
    let csv = '';

    if (type === 'orders') {
        const { data } = await supabase
            .from('orders')
            .select('order_number, customer_name, customer_email, status, payment_status, total, created_at')
            .gte('created_at', since)
            .order('created_at', { ascending: false });

        csv = 'Order Number,Customer,Email,Status,Payment,Total,Date\n';
        for (const o of data ?? []) {
            csv += `"${o.order_number}","${o.customer_name}","${o.customer_email}","${o.status}","${o.payment_status}","${o.total}","${o.created_at}"\n`;
        }
    } else if (type === 'products') {
        const { data } = await supabase
            .from('order_items')
            .select('product_name, quantity, total_price, orders!inner(created_at, payment_status)')
            .gte('orders.created_at', since);

        const map = new Map<string, { qty: number; revenue: number }>();
        for (const item of data ?? []) {
            const o = item.orders as any;
            if (o?.payment_status !== 'paid') continue;
            const e = map.get(item.product_name) ?? { qty: 0, revenue: 0 };
            map.set(item.product_name, { qty: e.qty + item.quantity, revenue: e.revenue + item.total_price });
        }
        csv = 'Product,Units Sold,Revenue\n';
        Array.from(map.entries())
            .sort((a, b) => b[1].revenue - a[1].revenue)
            .forEach(([name, { qty, revenue }]) => {
                csv += `"${name}","${qty}","${revenue.toFixed(2)}"\n`;
            });
    } else if (type === 'customers') {
        const { data } = await supabase
            .from('profiles')
            .select('full_name, email, created_at')
            .eq('role', 'customer')
            .gte('created_at', since)
            .order('created_at', { ascending: false });

        csv = 'Name,Email,Joined\n';
        for (const c of data ?? []) {
            csv += `"${c.full_name ?? ''}","${c.email}","${c.created_at}"\n`;
        }
    }

    return new NextResponse(csv, {
        headers: {
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="analytics-${type}-${new Date().toISOString().split('T')[0]}.csv"`,
        },
    });
}
