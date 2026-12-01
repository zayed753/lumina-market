import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { searchOrders, OrderSearchParams } from '@/lib/utils/order';

// GET /api/admin/orders - Search and filter orders
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const searchParams = req.nextUrl.searchParams;

    const params: OrderSearchParams = {
      status: searchParams.get('status') || undefined,
      paymentStatus: searchParams.get('paymentStatus') || undefined,
      customerId: searchParams.get('customerId') || undefined,
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
      minTotal: searchParams.get('minTotal')
        ? parseFloat(searchParams.get('minTotal')!)
        : undefined,
      maxTotal: searchParams.get('maxTotal')
        ? parseFloat(searchParams.get('maxTotal')!)
        : undefined,
      searchTerm: searchParams.get('searchTerm') || undefined,
      limit: parseInt(searchParams.get('limit') || '50'),
      offset: parseInt(searchParams.get('offset') || '0'),
    };

    const result = await searchOrders(params);

    return NextResponse.json({
      orders: result.orders,
      total: result.total,
      limit: params.limit,
      offset: params.offset,
    });
  } catch (error: any) {
    console.error('Order search error:', error);

    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: error.message || 'Failed to search orders' },
      { status: 500 }
    );
  }
}
