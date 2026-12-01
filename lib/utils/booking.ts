import { createClient } from '@/lib/supabase/server';
import { dateRangesOverlap, isPastDate, parseISODate } from './date';
import { isDemoMode } from '@/lib/demo/isDemoMode';
import { getDemoBookingSlots } from '@/lib/demo/fallbacks';

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';

export interface BookingSlot {
  id: string;
  product_id: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
  is_available: boolean;
  price_override?: number;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  booking_slot_id: string;
  product_id: string;
  customer_id: string;
  order_id?: string;
  status: BookingStatus;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  notes?: string;
  total_price: number;
  cancellation_reason?: string;
  cancelled_at?: string;
  reminder_sent_at?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Check if a slot has available capacity
 */
export function hasSlotCapacity(slot: BookingSlot): boolean {
  return slot.is_available && slot.booked_count < slot.capacity;
}

/**
 * Calculate remaining capacity for a slot
 */
export function getRemainingCapacity(slot: BookingSlot): number {
  return Math.max(0, slot.capacity - slot.booked_count);
}

/**
 * Check if a slot can be booked
 */
export function canBookSlot(slot: BookingSlot): boolean {
  // Check if slot is available
  if (!slot.is_available) {
    return false;
  }

  // Check if slot has capacity
  if (!hasSlotCapacity(slot)) {
    return false;
  }

  // Check if slot is in the future
  const startTime = parseISODate(slot.start_time);
  if (isPastDate(startTime)) {
    return false;
  }

  return true;
}

/**
 * Check if two booking slots overlap
 */
export function slotsOverlap(slot1: BookingSlot, slot2: BookingSlot): boolean {
  const start1 = parseISODate(slot1.start_time);
  const end1 = parseISODate(slot1.end_time);
  const start2 = parseISODate(slot2.start_time);
  const end2 = parseISODate(slot2.end_time);

  return dateRangesOverlap(start1, end1, start2, end2);
}

/**
 * Get booking slot by ID
 */
export async function getBookingSlot(slotId: string): Promise<BookingSlot | null> {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('booking_slots')
    .select('*')
    .eq('id', slotId)
    .single();

  if (error) {
    console.error('Failed to get booking slot:', error);
    return null;
  }

  return data;
}

/**
 * Get available booking slots for a product
 */
export async function getAvailableSlots(
  productId: string,
  startDate?: Date,
  endDate?: Date
): Promise<BookingSlot[]> {
  if (isDemoMode()) {
    return getDemoBookingSlots(productId) as unknown as BookingSlot[];
  }

  const supabase = await createClient();

  let query = (supabase as any)
    .from('booking_slots')
    .select('*')
    .eq('product_id', productId)
    .eq('is_available', true)
    .gt('start_time', new Date().toISOString())
    .order('start_time', { ascending: true });

  if (startDate) {
    query = query.gte('start_time', startDate.toISOString());
  }

  if (endDate) {
    query = query.lte('start_time', endDate.toISOString());
  }

  const { data, error } = await query;

  if (error) {
    console.error('Failed to get available slots:', error);
    return [];
  }

  // Filter slots with capacity
  return (data || []).filter(hasSlotCapacity);
}

/**
 * Check if a slot has conflicting bookings
 */
export async function hasConflictingBookings(
  slotId: string,
  excludeBookingId?: string
): Promise<boolean> {
  const supabase = await createClient();

  let query = (supabase as any)
    .from('bookings')
    .select('id')
    .eq('booking_slot_id', slotId)
    .in('status', ['pending', 'confirmed']);

  if (excludeBookingId) {
    query = query.neq('id', excludeBookingId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Failed to check conflicting bookings:', error);
    return true; // Assume conflict on error for safety
  }

  const slot = await getBookingSlot(slotId);
  if (!slot) return true;

  return (data || []).length >= slot.capacity;
}

/**
 * Increment slot booked count
 */
export async function incrementSlotBookedCount(slotId: string): Promise<boolean> {
  const supabase = await createClient();

  const { error } = await (supabase as any)
    .rpc('increment_slot_booked_count', { slot_id: slotId });

  if (error) {
    // Fallback to manual increment if RPC doesn't exist
    const slot = await getBookingSlot(slotId);
    if (!slot) return false;

    const { error: updateError } = await (supabase as any)
      .from('booking_slots')
      .update({
        booked_count: slot.booked_count + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('id', slotId);

    return !updateError;
  }

  return true;
}

/**
 * Decrement slot booked count
 */
export async function decrementSlotBookedCount(slotId: string): Promise<boolean> {
  const supabase = await createClient();

  const slot = await getBookingSlot(slotId);
  if (!slot || slot.booked_count === 0) return false;

  const { error } = await (supabase as any)
    .from('booking_slots')
    .update({
      booked_count: Math.max(0, slot.booked_count - 1),
      updated_at: new Date().toISOString(),
    })
    .eq('id', slotId);

  return !error;
}

/**
 * Get booking by ID
 */
export async function getBooking(bookingId: string): Promise<Booking | null> {
  const supabase = await createClient();

  const { data, error } = await (supabase as any)
    .from('bookings')
    .select('*')
    .eq('id', bookingId)
    .single();

  if (error) {
    console.error('Failed to get booking:', error);
    return null;
  }

  return data;
}

/**
 * Get user bookings
 */
export async function getUserBookings(
  userId: string,
  includeCompleted: boolean = false
): Promise<Booking[]> {
  const supabase = await createClient();

  let query = (supabase as any)
    .from('bookings')
    .select(`
      *,
      booking_slot:booking_slots(*),
      product:products(*)
    `)
    .eq('customer_id', userId)
    .order('created_at', { ascending: false });

  if (!includeCompleted) {
    query = query.in('status', ['pending', 'confirmed']);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Failed to get user bookings:', error);
    return [];
  }

  return data || [];
}

/**
 * Check if a booking can be cancelled
 */
export function canCancelBooking(booking: Booking, minHoursBeforeStart: number = 24): boolean {
  if (booking.status === 'cancelled' || booking.status === 'completed') {
    return false;
  }

  // Can't get the slot start time without fetching it, 
  // so this check should be done in the API with full booking + slot data
  return true;
}

/**
 * Check if a booking can be rescheduled
 */
export function canRescheduleBooking(booking: Booking): boolean {
  return booking.status === 'pending' || booking.status === 'confirmed';
}

/**
 * Validate booking data
 */
export function validateBookingData(data: {
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data.customer_name || data.customer_name.trim().length === 0) {
    errors.push('Customer name is required');
  }

  if (!data.customer_email || !isValidEmail(data.customer_email)) {
    errors.push('Valid customer email is required');
  }

  if (data.customer_phone && !isValidPhone(data.customer_phone)) {
    errors.push('Invalid phone number format');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Simple email validation
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Simple phone validation
 */
function isValidPhone(phone: string): boolean {
  // Remove non-digit characters
  const digits = phone.replace(/\D/g, '');
  // Check if it has 10-15 digits
  return digits.length >= 10 && digits.length <= 15;
}
