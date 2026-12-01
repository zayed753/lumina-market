import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { getLowStockItems } from '@/lib/utils/inventory';

// GET /api/admin/inventory/alerts - Get low stock alerts
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const searchParams = req.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '100');

    const lowStockItems = await getLowStockItems(limit);

    return NextResponse.json({
      alerts: lowStockItems,
      count: lowStockItems.length,
    });
  } catch (error: any) {
    console.error('Low stock alerts error:', error);

    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: error.message || 'Failed to get low stock alerts' },
      { status: 500 }
    );
  }
}
