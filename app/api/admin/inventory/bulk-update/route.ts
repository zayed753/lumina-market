import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { bulkAdjustInventory, BulkStockUpdate } from '@/lib/utils/inventory';

// POST /api/admin/inventory/bulk-update - Bulk update inventory
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    const { updates } = body;

    // Validate input
    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json(
        { error: 'Updates array is required' },
        { status: 400 }
      );
    }

    // Validate each update
    for (const update of updates) {
      if (!update.productId) {
        return NextResponse.json(
          { error: 'Each update must have a productId' },
          { status: 400 }
        );
      }

      if (typeof update.quantity !== 'number') {
        return NextResponse.json(
          { error: 'Each update must have a valid quantity' },
          { status: 400 }
        );
      }

      if (!update.reason) {
        return NextResponse.json(
          { error: 'Each update must have a reason' },
          { status: 400 }
        );
      }
    }

    // Perform bulk update
    const results = await bulkAdjustInventory(updates as BulkStockUpdate[], admin.id);

    const statusCode = results.failed === 0 ? 200 : 207; // 207 = Multi-Status

    return NextResponse.json({
      message: `Bulk update completed: ${results.success} succeeded, ${results.failed} failed`,
      results,
    }, { status: statusCode });
  } catch (error: any) {
    console.error('Bulk inventory update error:', error);

    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: error.message || 'Failed to bulk update inventory' },
      { status: 500 }
    );
  }
}
