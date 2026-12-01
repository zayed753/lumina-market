/**
 * Shared demo-mode data used by both client fetch interception and server routes.
 * Keeps checkout, shipping, and booking working with zero env vars.
 */

export interface DemoShippingMethod {
  id: string;
  name: string;
  description: string;
  carrier: string;
  estimated_days: string;
  estimatedDays: string;
  rate: number;
  freeShippingThreshold?: number;
}

export function getDemoShippingMethods(cartSubtotal = 0): {
  methods: DemoShippingMethod[];
  cheapest: DemoShippingMethod;
  fastest: DemoShippingMethod;
} {
  const methods: DemoShippingMethod[] = [
    {
      id: 'standard',
      name: 'Standard Shipping',
      description: 'Reliable ground delivery',
      carrier: 'Lumina Logistics',
      estimated_days: '5–7 business days',
      estimatedDays: '5–7 business days',
      rate: cartSubtotal >= 50 ? 0 : 5.99,
      freeShippingThreshold: 50,
    },
    {
      id: 'express',
      name: 'Express Shipping',
      description: 'Faster delivery for time-sensitive orders',
      carrier: 'Lumina Express',
      estimated_days: '2–3 business days',
      estimatedDays: '2–3 business days',
      rate: 12.99,
    },
    {
      id: 'overnight',
      name: 'Overnight',
      description: 'Next-business-day delivery',
      carrier: 'Lumina Express',
      estimated_days: '1 business day',
      estimatedDays: '1 business day',
      rate: 24.99,
    },
  ];
  const cheapest = methods.reduce((a, b) => (a.rate <= b.rate ? a : b));
  const fastest = methods[methods.length - 1];
  return { methods, cheapest, fastest };
}

export interface DemoBookingSlot {
  id: string;
  product_id?: string;
  start_time: string;
  end_time: string;
  available: boolean;
  is_available: boolean;
  capacity: number;
  booked_count: number;
  remaining_capacity: number;
  price: number;
  price_override: number | null;
}

/** Local-date slots so the calendar groups correctly in any timezone. */
export function getDemoBookingSlots(productId = 'demo-service', days = 14): DemoBookingSlot[] {
  const slots: DemoBookingSlot[] = [];
  const hours = [9, 11, 13, 15, 17];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let day = 1; day <= days; day++) {
    const date = new Date(today);
    date.setDate(today.getDate() + day);
    // Skip Sundays so the grid looks realistic
    if (date.getDay() === 0) continue;
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    for (const hour of hours) {
      const hh = String(hour).padStart(2, '0');
      const start = `${y}-${m}-${d}T${hh}:00:00`;
      const endHour = String(hour + 1).padStart(2, '0');
      const end = `${y}-${m}-${d}T${endHour}:00:00`;
      slots.push({
        id: `slot-${productId}-${y}${m}${d}-${hour}`,
        product_id: productId,
        start_time: start,
        end_time: end,
        available: true,
        is_available: true,
        capacity: 3,
        booked_count: 0,
        remaining_capacity: 3,
        price: 59 + (hour % 3) * 15,
        price_override: null,
      });
    }
  }
  return slots;
}
