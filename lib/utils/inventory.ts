import { createClient } from '@/lib/supabase/server';

export interface InventoryItem {
  id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  low_stock_threshold: number;
  allow_backorder: boolean;
  location: string | null;
  last_counted_at: string | null;
  updated_at: string;
}

export interface InventoryHistory {
  id: string;
  inventory_id: string;
  quantity_change: number;
  reason: string;
  reference_type: string | null;
  reference_id: string | null;
  created_by: string | null;
  created_at: string;
}

export interface StockAdjustment {
  inventoryId: string;
  quantityChange: number;
  reason: string;
  referenceType?: string;
  referenceId?: string;
  userId?: string;
}

export interface BulkStockUpdate {
  productId?: string;
  variantId?: string;
  quantity: number;
  reason: string;
}

// Get inventory item by ID
export async function getInventoryItem(id: string): Promise<InventoryItem | null> {
  const supabase = await createClient();
  const { data, error } = await (supabase as any)
    .from('inventory')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Failed to get inventory item:', error);
    return null;
  }

  return data;
}

// Get inventory for product/variant
export async function getInventoryByProduct(
  productId: string,
  variantId?: string | null
): Promise<InventoryItem | null> {
  const supabase = await createClient();
  let query = (supabase as any)
    .from('inventory')
    .select('*')
    .eq('product_id', productId);

  if (variantId) {
    query = query.eq('variant_id', variantId);
  } else {
    query = query.is('variant_id', null);
  }

  const { data, error } = await query.single();

  if (error) {
    console.error('Failed to get inventory:', error);
    return null;
  }

  return data;
}

// Check if item is low stock
export function isLowStock(item: InventoryItem): boolean {
  return item.quantity <= item.low_stock_threshold;
}

// Check if item is out of stock
export function isOutOfStock(item: InventoryItem): boolean {
  return item.quantity <= 0;
}

// Get stock status
export function getStockStatus(item: InventoryItem): 'in_stock' | 'low_stock' | 'out_of_stock' {
  if (isOutOfStock(item)) return 'out_of_stock';
  if (isLowStock(item)) return 'low_stock';
  return 'in_stock';
}

// Get all low stock items
export async function getLowStockItems(limit: number = 100): Promise<InventoryItem[]> {
  const supabase = await createClient();
  const { data, error } = await (supabase as any)
    .from('inventory')
    .select(`
      *,
      product:products(id, name, sku),
      variant:product_variants(id, sku, name)
    `)
    .lte('quantity', (supabase as any).raw('low_stock_threshold'))
    .order('quantity', { ascending: true })
    .limit(limit);

  if (error) {
    console.error('Failed to get low stock items:', error);
    return [];
  }

  return data || [];
}

// Adjust inventory quantity
export async function adjustInventory(adjustment: StockAdjustment): Promise<boolean> {
  const supabase = await createClient();

  try {
    // Get current inventory
    const inventory = await getInventoryItem(adjustment.inventoryId);
    if (!inventory) {
      throw new Error('Inventory item not found');
    }

    const newQuantity = inventory.quantity + adjustment.quantityChange;

    // Don't allow negative quantities unless backorder is enabled
    if (newQuantity < 0 && !inventory.allow_backorder) {
      throw new Error('Insufficient stock and backorder not allowed');
    }

    // Update inventory quantity
    const { error: updateError } = await (supabase as any)
      .from('inventory')
      .update({
        quantity: newQuantity,
        updated_at: new Date().toISOString(),
      })
      .eq('id', adjustment.inventoryId);

    if (updateError) {
      throw updateError;
    }

    // Log to inventory history
    await logInventoryHistory({
      inventoryId: adjustment.inventoryId,
      quantityChange: adjustment.quantityChange,
      reason: adjustment.reason,
      referenceType: adjustment.referenceType,
      referenceId: adjustment.referenceId,
      userId: adjustment.userId,
    });

    return true;
  } catch (error: any) {
    console.error('Failed to adjust inventory:', error);
    throw error;
  }
}

// Log inventory history
export async function logInventoryHistory(params: {
  inventoryId: string;
  quantityChange: number;
  reason: string;
  referenceType?: string;
  referenceId?: string;
  userId?: string;
}): Promise<void> {
  const supabase = await createClient();

  const { error } = await (supabase as any)
    .from('inventory_history')
    .insert({
      inventory_id: params.inventoryId,
      quantity_change: params.quantityChange,
      reason: params.reason,
      reference_type: params.referenceType || null,
      reference_id: params.referenceId || null,
      created_by: params.userId || null,
      created_at: new Date().toISOString(),
    });

  if (error) {
    console.error('Failed to log inventory history:', error);
    throw error;
  }
}

// Get inventory history
export async function getInventoryHistory(
  inventoryId: string,
  limit: number = 50
): Promise<InventoryHistory[]> {
  const supabase = await createClient();
  const { data, error } = await (supabase as any)
    .from('inventory_history')
    .select('*')
    .eq('inventory_id', inventoryId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Failed to get inventory history:', error);
    return [];
  }

  return data || [];
}

// Bulk adjust inventory
export async function bulkAdjustInventory(
  updates: BulkStockUpdate[],
  userId?: string
): Promise<{ success: number; failed: number; errors: string[] }> {
  const supabase = await createClient();
  const results = {
    success: 0,
    failed: 0,
    errors: [] as string[],
  };

  for (const update of updates) {
    try {
      // Find inventory item
      const inventory = await getInventoryByProduct(
        update.productId!,
        update.variantId
      );

      if (!inventory) {
        results.failed++;
        results.errors.push(
          `Inventory not found for product ${update.productId}${update.variantId ? ` variant ${update.variantId}` : ''
          }`
        );
        continue;
      }

      // Calculate change
      const quantityChange = update.quantity - inventory.quantity;

      // Adjust inventory
      await adjustInventory({
        inventoryId: inventory.id,
        quantityChange,
        reason: update.reason,
        referenceType: 'bulk_update',
        userId,
      });

      results.success++;
    } catch (error: any) {
      results.failed++;
      results.errors.push(error.message);
    }
  }

  return results;
}

// Create or initialize inventory for product
export async function initializeInventory(params: {
  productId: string;
  variantId?: string | null;
  quantity?: number;
  lowStockThreshold?: number;
  allowBackorder?: boolean;
  location?: string;
}): Promise<InventoryItem> {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('inventory')
    .insert({
      product_id: params.productId,
      variant_id: params.variantId || null,
      quantity: params.quantity || 0,
      low_stock_threshold: params.lowStockThreshold || 10,
      allow_backorder: params.allowBackorder || false,
      location: params.location || null,
      last_counted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to initialize inventory: ${error.message}`);
  }

  return data;
}

// Deduct stock (for order fulfillment)
export async function deductStock(
  productId: string,
  variantId: string | null,
  quantity: number,
  orderId: string
): Promise<boolean> {
  const inventory = await getInventoryByProduct(productId, variantId);

  if (!inventory) {
    throw new Error('Inventory not found');
  }

  if (inventory.quantity < quantity && !inventory.allow_backorder) {
    throw new Error('Insufficient stock');
  }

  return adjustInventory({
    inventoryId: inventory.id,
    quantityChange: -quantity,
    reason: 'Order fulfillment',
    referenceType: 'order',
    referenceId: orderId,
  });
}

// Restore stock (for order cancellation/refund)
export async function restoreStock(
  productId: string,
  variantId: string | null,
  quantity: number,
  orderId: string
): Promise<boolean> {
  const inventory = await getInventoryByProduct(productId, variantId);

  if (!inventory) {
    throw new Error('Inventory not found');
  }

  return adjustInventory({
    inventoryId: inventory.id,
    quantityChange: quantity,
    reason: 'Order cancellation/refund',
    referenceType: 'order',
    referenceId: orderId,
  });
}
