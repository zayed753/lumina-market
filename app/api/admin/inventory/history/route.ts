import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { getInventoryHistory } from '@/lib/utils/inventory';
import { createClient } from '@/lib/supabase/server';

// GET /api/admin/inventory/history - Get inventory change history
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const searchParams = req.nextUrl.searchParams;
    const inventoryId = searchParams.get('inventoryId');
    const productId = searchParams.get('productId');
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');

    const supabase = await createClient();

    if (inventoryId) {
      // Get history for specific inventory item
      const history = await getInventoryHistory(inventoryId, limit);

      // Enrich with user details
      const enrichedHistory = await Promise.all(
        history.map(async (entry) => {
          if (entry.created_by) {
            const { data: user } = await (supabase as any)
              .from('profiles')
              .select('id, full_name, email')
              .eq('id', entry.created_by)
              .single();

            return { ...entry, user };
          }
          return entry;
        })
      );

      return NextResponse.json({
        history: enrichedHistory,
        inventoryId,
      });
    }

    // Get all history (optionally filtered by productId)
    let query = (supabase as any)
      .from('inventory_history')
      .select(`
        *,
        inventory:inventory(
          id,
          product:products(id, name, sku),
          variant:product_variants(id, name, sku)
        ),
        user:profiles(id, full_name, email)
      `)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (productId) {
      // Get inventory IDs for this product first
      const { data: inventoryItems } = await (supabase as any)
        .from('inventory')
        .select('id')
        .eq('product_id', productId);

      if (inventoryItems && inventoryItems.length > 0) {
        const inventoryIds = inventoryItems.map((item: any) => item.id);
        query = query.in('inventory_id', inventoryIds);
      }
    }

    const { data: history, error } = await query;

    if (error) {
      throw new Error('Failed to fetch inventory history');
    }

    return NextResponse.json({
      history: history || [],
      limit,
      offset,
      productId: productId || null,
    });
  } catch (error: any) {
    console.error('Inventory history error:', error);

    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: error.message || 'Failed to get inventory history' },
      { status: 500 }
    );
  }
}
