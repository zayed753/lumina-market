import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { bulkUpdateOrderStatus, OrderStatus } from '@/lib/utils/order';

// POST /api/admin/orders/bulk - Bulk order operations
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();

    const { action, orderIds, status } = body;

    if (!action || !Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json(
        { error: 'Action and orderIds array are required' },
        { status: 400 }
      );
    }

    if (action === 'updateStatus') {
      if (!status) {
        return NextResponse.json(
          { error: 'Status is required for updateStatus action' },
          { status: 400 }
        );
      }

      const results = await bulkUpdateOrderStatus(orderIds, status as OrderStatus);

      const statusCode = results.failed === 0 ? 200 : 207;

      return NextResponse.json({
        message: `Bulk status update: ${results.success} succeeded, ${results.failed} failed`,
        results,
      }, { status: statusCode });
    }

    if (action === 'export') {
      // Export orders to CSV
      const { createClient } = require('@/lib/supabase/server');
      const supabase = await createClient();

      const { data: orders, error } = await (supabase as any)
        .from('orders')
        .select(`
          *,
          customer:profiles!orders_customer_id_fkey(full_name, email)
        `)
        .in('id', orderIds);

      if (error) {
        throw new Error('Failed to fetch orders for export');
      }

      // Generate CSV
      const headers = [
        'Order ID',
        'Customer Name',
        'Customer Email',
        'Status',
        'Payment Status',
        'Total',
        'Created At',
      ];

      const csvRows = [
        headers.join(','),
        ...orders.map((order: any) =>
          [
            order.id,
            `"${order.customer?.full_name || 'N/A'}"`,
            order.customer?.email || 'N/A',
            order.status,
            order.payment_status,
            order.total.toFixed(2),
            order.created_at,
          ].join(',')
        ),
      ];

      const csv = csvRows.join('\n');

      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="orders-export-${new Date().toISOString().split('T')[0]}.csv"`,
        },
      });
    }

    return NextResponse.json(
      { error: 'Invalid action. Supported: updateStatus, export' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Bulk order operation error:', error);

    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: error.message || 'Failed to perform bulk operation' },
      { status: 500 }
    );
  }
}
