import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import {
  adjustInventory,
  getInventoryItem,
  getInventoryByProduct,
} from '@/lib/utils/inventory';

// POST /api/admin/inventory/adjust - Adjust inventory quantity
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    const { inventoryId, productId, variantId, quantityChange, reason } = body;

    // Validate inputs
    if (!reason || typeof reason !== 'string') {
      return NextResponse.json(
        { error: 'Reason is required' },
        { status: 400 }
      );
    }

    if (typeof quantityChange !== 'number' || quantityChange === 0) {
      return NextResponse.json(
        { error: 'Valid quantity change is required' },
        { status: 400 }
      );
    }

    let targetInventoryId = inventoryId;

    // If inventoryId not provided, find by product/variant
    if (!targetInventoryId) {
      if (!productId) {
        return NextResponse.json(
          { error: 'Either inventoryId or productId is required' },
          { status: 400 }
        );
      }

      const inventory = await getInventoryByProduct(productId, variantId || null);
      if (!inventory) {
        return NextResponse.json(
          { error: 'Inventory not found for this product/variant' },
          { status: 404 }
        );
      }
      targetInventoryId = inventory.id;
    }

    // Perform adjustment
    await adjustInventory({
      inventoryId: targetInventoryId,
      quantityChange,
      reason,
      referenceType: 'manual_adjustment',
      userId: admin.id,
    });

    // Get updated inventory
    const updated = await getInventoryItem(targetInventoryId);

    return NextResponse.json({
      message: 'Inventory adjusted successfully',
      inventory: updated,
    });
  } catch (error: any) {
    console.error('Inventory adjustment error:', error);

    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (error.message === 'Insufficient stock and backorder not allowed') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { error: error.message || 'Failed to adjust inventory' },
      { status: 500 }
    );
  }
}
