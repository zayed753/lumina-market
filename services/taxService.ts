import { createClient } from '@/lib/supabase/server';

export interface TaxZone {
  id: string;
  name: string;
  country: string;
  state?: string;
  zipPattern?: string;
  rate: number;
  priority: number;
}

export interface TaxCalculation {
  subtotal: number;
  taxAmount: number;
  taxRate: number;
  taxZone?: TaxZone;
  total: number;
}

/**
 * Calculate tax for an order based on shipping address
 */
export async function calculateTax(
  subtotal: number,
  shippingAddress: {
    country: string;
    state?: string;
    zip?: string;
  }
): Promise<TaxCalculation> {
  const supabase = await createClient();

  // Get applicable tax zones, ordered by priority
  const { data: zones } = await supabase
    .from('tax_zones')
    .select('*')
    .eq('is_active', true)
    .eq('country', shippingAddress.country.toUpperCase())
    .order('priority', { ascending: true });

  if (!zones || zones.length === 0) {
    return {
      subtotal,
      taxAmount: 0,
      taxRate: 0,
      total: subtotal,
    };
  }

  // Find the most specific matching zone
  let matchedZone: any = null;

  for (const zone of zones) {
    const zoneAny = zone as any;
    // Check state match
    if (zoneAny.state && shippingAddress.state) {
      if (zoneAny.state.toUpperCase() !== shippingAddress.state.toUpperCase()) {
        continue;
      }
    }

    // Check ZIP pattern match
    if (zoneAny.zip_pattern && shippingAddress.zip) {
      const regex = new RegExp(zoneAny.zip_pattern);
      if (!regex.test(shippingAddress.zip)) {
        continue;
      }
    }

    matchedZone = zone;
    break;
  }

  if (!matchedZone) {
    // No specific match, use country-level zone if exists
    matchedZone = zones.find((z: any) => !z.state && !z.zip_pattern);
  }

  if (!matchedZone) {
    return {
      subtotal,
      taxAmount: 0,
      taxRate: 0,
      total: subtotal,
    };
  }

  const taxRate = matchedZone.rate / 100; // Convert percentage to decimal
  const taxAmount = subtotal * taxRate;

  return {
    subtotal,
    taxAmount: Math.round(taxAmount * 100) / 100, // Round to 2 decimals
    taxRate: matchedZone.rate,
    taxZone: matchedZone as TaxZone,
    total: subtotal + taxAmount,
  };
}

/**
 * Get all tax zones for admin management
 */
export async function getTaxZones() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('tax_zones')
    .select('*')
    .order('country')
    .order('priority');

  if (error) throw error;
  return data;
}

/**
 * Create a new tax zone
 */
export async function createTaxZone(zone: {
  name: string;
  country: string;
  state?: string;
  zipPattern?: string;
  rate: number;
  priority?: number;
}) {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('tax_zones')
    .insert({
      name: zone.name,
      country: zone.country.toUpperCase(),
      state: zone.state?.toUpperCase(),
      zip_pattern: zone.zipPattern,
      rate: zone.rate,
      priority: zone.priority || 100,
      is_active: true,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update a tax zone
 */
export async function updateTaxZone(
  id: string,
  updates: Partial<{
    name: string;
    rate: number;
    priority: number;
    isActive: boolean;
  }>
) {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('tax_zones')
    .update({
      name: updates.name,
      rate: updates.rate,
      priority: updates.priority,
      is_active: updates.isActive,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Delete a tax zone
 */
export async function deleteTaxZone(id: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from('tax_zones')
    .delete()
    .eq('id', id);

  if (error) throw error;
  return { success: true };
}
