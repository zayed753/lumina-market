import { createClient } from '@/lib/supabase/server';
import { isDemoMode } from '@/lib/demo/isDemoMode';
import { getDemoShippingMethods } from '@/lib/demo/fallbacks';

export interface ShippingZone {
  id: string;
  name: string;
  countries: string[];
  states?: string[];
}

export interface ShippingMethod {
  id: string;
  name: string;
  description?: string;
  carrier?: string;
  estimatedDays?: string;
  rate: number;
  freeShippingThreshold?: number;
}

export interface ShippingCalculation {
  methods: ShippingMethod[];
  cheapest?: ShippingMethod;
  fastest?: ShippingMethod;
}

/**
 * Calculate available shipping methods and rates for an address
 */
export async function calculateShipping(
  shippingAddress: {
    country: string;
    state?: string;
    zip?: string;
  },
  cartSubtotal: number,
  cartWeight?: number
): Promise<ShippingCalculation> {
  if (isDemoMode()) {
    return getDemoShippingMethods(cartSubtotal);
  }

  const supabase = await createClient();

  // Find matching shipping zone
  const { data: zones } = await supabase
    .from('shipping_zones')
    .select('id, name, countries, states')
    .eq('is_active', true);

  if (!zones || zones.length === 0) {
    return { methods: [] };
  }

  let matchedZone: any = null;

  for (const zone of zones) {
    const zoneAny = zone as any;
    // Check if country matches
    const countries = Array.isArray(zoneAny.countries) ? zoneAny.countries : [];
    if (!countries.includes(shippingAddress.country.toUpperCase())) {
      continue;
    }

    // Check if state matches (if zone has state restrictions)
    if (zoneAny.states && Array.isArray(zoneAny.states) && zoneAny.states.length > 0) {
      if (!shippingAddress.state) continue;
      if (!zoneAny.states.includes(shippingAddress.state.toUpperCase())) {
        continue;
      }
    }

    matchedZone = zone;
    break;
  }

  if (!matchedZone) {
    return { methods: [] };
  }

  // Get shipping methods for this zone
  const { data: methods } = await supabase
    .from('shipping_methods')
    .select('*')
    .eq('zone_id', matchedZone.id)
    .eq('is_active', true)
    .order('rate');

  if (!methods || methods.length === 0) {
    return { methods: [] };
  }

  // Calculate rates (apply free shipping threshold, weight-based rates, etc.)
  const calculatedMethods = methods.map((method: any) => {
    let rate = method.base_rate;

    // Apply free shipping if threshold is met
    if (method.free_shipping_threshold && cartSubtotal >= method.free_shipping_threshold) {
      rate = 0;
    }

    // Add weight-based rate if applicable
    if (method.rate_per_kg && cartWeight) {
      rate += method.rate_per_kg * cartWeight;
    }

    return {
      id: method.id,
      name: method.name,
      description: method.description,
      carrier: method.carrier,
      estimatedDays: method.estimated_days,
      rate: Math.round(rate * 100) / 100,
      freeShippingThreshold: method.free_shipping_threshold,
    };
  });

  // Find cheapest and fastest options
  const cheapest = calculatedMethods.reduce((prev, curr) =>
    curr.rate < prev.rate ? curr : prev
  );

  const fastest = calculatedMethods.reduce((prev, curr) => {
    const prevDays = parseInt(prev.estimatedDays?.split('-')[0] || '999');
    const currDays = parseInt(curr.estimatedDays?.split('-')[0] || '999');
    return currDays < prevDays ? curr : prev;
  });

  return {
    methods: calculatedMethods,
    cheapest,
    fastest,
  };
}

/**
 * Get all shipping zones
 */
export async function getShippingZones() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('shipping_zones')
    .select(`
      *,
      shipping_methods (
        id,
        name,
        carrier,
        base_rate,
        is_active
      )
    `)
    .order('name');

  if (error) throw error;
  return data;
}

/**
 * Create a shipping zone
 */
export async function createShippingZone(zone: {
  name: string;
  countries: string[];
  states?: string[];
}) {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('shipping_zones')
    .insert({
      name: zone.name,
      countries: zone.countries.map(c => c.toUpperCase()),
      states: zone.states?.map(s => s.toUpperCase()),
      is_active: true,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get shipping methods for a zone
 */
export async function getShippingMethods(zoneId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('shipping_methods')
    .select('*')
    .eq('zone_id', zoneId)
    .order('rate');

  if (error) throw error;
  return data;
}

/**
 * Create a shipping method
 */
export async function createShippingMethod(method: {
  zoneId: string;
  name: string;
  description?: string;
  carrier?: string;
  baseRate: number;
  ratePerKg?: number;
  estimatedDays?: string;
  freeShippingThreshold?: number;
}) {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('shipping_methods')
    .insert({
      zone_id: method.zoneId,
      name: method.name,
      description: method.description,
      carrier: method.carrier,
      base_rate: method.baseRate,
      rate_per_kg: method.ratePerKg,
      estimated_days: method.estimatedDays,
      free_shipping_threshold: method.freeShippingThreshold,
      is_active: true,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update a shipping method
 */
export async function updateShippingMethod(
  id: string,
  updates: Partial<{
    name: string;
    description: string;
    baseRate: number;
    ratePerKg: number;
    estimatedDays: string;
    freeShippingThreshold: number;
    isActive: boolean;
  }>
) {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('shipping_methods')
    .update({
      name: updates.name,
      description: updates.description,
      base_rate: updates.baseRate,
      rate_per_kg: updates.ratePerKg,
      estimated_days: updates.estimatedDays,
      free_shipping_threshold: updates.freeShippingThreshold,
      is_active: updates.isActive,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Delete a shipping method
 */
export async function deleteShippingMethod(id: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from('shipping_methods')
    .delete()
    .eq('id', id);

  if (error) throw error;
  return { success: true };
}
