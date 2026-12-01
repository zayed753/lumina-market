import { NextRequest, NextResponse } from 'next/server';
import { getAvailableSlots, canBookSlot } from '@/lib/utils/booking';
import { parseISODate, startOfDay, endOfDay } from '@/lib/utils/date';

// GET /api/booking-slots/availability - Check availability for booking slots
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const productId = searchParams.get('productId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const slotId = searchParams.get('slotId');

    if (!productId && !slotId) {
      return NextResponse.json(
        { error: 'Product ID or Slot ID is required' },
        { status: 400 }
      );
    }

    // If checking a specific slot
    if (slotId) {
      const { getBookingSlot } = await import('@/lib/utils/booking');
      const slot = await getBookingSlot(slotId);

      if (!slot) {
        return NextResponse.json(
          { error: 'Slot not found' },
          { status: 404 }
        );
      }

      const available = canBookSlot(slot);
      const remainingCapacity = Math.max(0, slot.capacity - slot.booked_count);

      return NextResponse.json({
        available,
        slot: {
          id: slot.id,
          start_time: slot.start_time,
          end_time: slot.end_time,
          capacity: slot.capacity,
          booked_count: slot.booked_count,
          remaining_capacity: remainingCapacity,
          is_available: slot.is_available,
        },
      });
    }

    // Get available slots for product
    let start: Date | undefined;
    let end: Date | undefined;

    if (startDate) {
      start = startOfDay(parseISODate(startDate));
    }

    if (endDate) {
      end = endOfDay(parseISODate(endDate));
    }

    const slots = await getAvailableSlots(productId!, start, end);

    // Map to availability info
    const availableSlots = slots.map(slot => ({
      id: slot.id,
      start_time: slot.start_time,
      end_time: slot.end_time,
      capacity: slot.capacity,
      booked_count: slot.booked_count,
      remaining_capacity: Math.max(0, slot.capacity - slot.booked_count),
      price_override: slot.price_override,
    }));

    return NextResponse.json({
      productId,
      totalSlots: availableSlots.length,
      slots: availableSlots,
    });
  } catch (error: any) {
    console.error('Availability check error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
