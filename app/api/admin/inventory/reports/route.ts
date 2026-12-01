import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';

// GET /api/admin/inventory/reports - Generate inventory reports
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const searchParams = req.nextUrl.searchParams;
    const format = searchParams.get('format') || 'json'; // json or csv
    const includeHistory = searchParams.get('includeHistory') === 'true';

    const supabase = await createClient();

    // Fetch all inventory with product/variant details
    const { data: inventory, error } = await (supabase as any)
      .from('inventory')
      .select(`
        *,
        product:products(id, name, sku, price),
        variant:product_variants(id, name, sku, price)
      `)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error('Failed to fetch inventory data');
    }

    // Format data for report
    const reportData = inventory.map((item: any) => ({
      inventoryId: item.id,
      productName: item.product?.name || 'N/A',
      productSku: item.product?.sku || 'N/A',
      variantName: item.variant?.name || null,
      variantSku: item.variant?.sku || null,
      quantity: item.quantity,
      lowStockThreshold: item.low_stock_threshold,
      status:
        item.quantity <= 0
          ? 'out_of_stock'
          : item.quantity <= item.low_stock_threshold
            ? 'low_stock'
            : 'in_stock',
      allowBackorder: item.allow_backorder,
      location: item.location,
      lastCountedAt: item.last_counted_at,
      updatedAt: item.updated_at,
    }));

    if (format === 'csv') {
      // Generate CSV
      const headers = [
        'Inventory ID',
        'Product Name',
        'Product SKU',
        'Variant Name',
        'Variant SKU',
        'Quantity',
        'Low Stock Threshold',
        'Status',
        'Allow Backorder',
        'Location',
        'Last Counted',
        'Updated At',
      ];

      const csvRows = [
        headers.join(','),
        ...reportData.map((row: any) =>
          [
            row.inventoryId,
            `"${row.productName}"`,
            row.productSku,
            row.variantName ? `"${row.variantName}"` : '',
            row.variantSku || '',
            row.quantity,
            row.lowStockThreshold,
            row.status,
            row.allowBackorder,
            row.location || '',
            row.lastCountedAt || '',
            row.updatedAt,
          ].join(',')
        ),
      ];

      const csv = csvRows.join('\n');

      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="inventory-report-${new Date().toISOString().split('T')[0]}.csv"`,
        },
      });
    }

    // Return JSON format
    return NextResponse.json({
      report: reportData,
      summary: {
        totalItems: reportData.length,
        inStock: reportData.filter((item: any) => item.status === 'in_stock').length,
        lowStock: reportData.filter((item: any) => item.status === 'low_stock').length,
        outOfStock: reportData.filter((item: any) => item.status === 'out_of_stock').length,
        totalQuantity: reportData.reduce((sum: number, item: any) => sum + item.quantity, 0),
      },
      generatedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Inventory report error:', error);

    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: error.message || 'Failed to generate inventory report' },
      { status: 500 }
    );
  }
}
