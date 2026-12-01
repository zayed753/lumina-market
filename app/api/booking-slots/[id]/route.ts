import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getBookingSlot } from '@/lib/utils/booking';
import { requireAdmin } from '@/lib/utils/auth';
import { isValidTimeSlot, isPastDate, parseISODate } from '@/lib/utils/date';

// GET /api/booking-slots/[id] - Get a specific booking slot
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const slot = await getBookingSlot(id);

    if (!slot) {
      return NextResponse.json(
        { error: 'Booking slot not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ slot });
  } catch (error: any) {
    console.error('Booking slot GET error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/booking-slots/[id] - Update a booking slot (admin only)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Require admin access
    await requireAdmin();

    const { id } = await params;
    const body = await req.json();

    // Get existing slot
    const existingSlot = await getBookingSlot(id);

    if (!existingSlot) {
      return NextResponse.json(
        { error: 'Booking slot not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    // Update times if provided
    if (body.startTime || body.endTime) {
      const startTime = body.startTime ? parseISODate(body.startTime) : parseISODate(existingSlot.start_time);
      const endTime = body.endTime ? parseISODate(body.endTime) : parseISODate(existingSlot.end_time);

      if (!isValidTimeSlot(startTime, endTime)) {
        return NextResponse.json(
          { error: 'Invalid time slot: end must be after start' },
          { status: 400 }
        );
      }

      updateData.start_time = startTime.toISOString();
      updateData.end_time = endTime.toISOString();
    }

    // Update capacity if provided
    if (body.capacity !== undefined) {
      if (body.capacity < 1) {
        return NextResponse.json(
          { error: 'Capacity must be at least 1' },
          { status: 400 }
        );
      }

      // Can't reduce capacity below current bookings
      if (body.capacity < existingSlot.booked_count) {
        return NextResponse.json(
          { error: `Cannot reduce capacity below current bookings (${existingSlot.booked_count})` },
          { status: 400 }
        );
      }

      updateData.capacity = body.capacity;
    }

    // Update availability
    if (body.isAvailable !== undefined) {
      updateData.is_available = body.isAvailable;
    }

    // Update price override
    if (body.priceOverride !== undefined) {
      updateData.price_override = body.priceOverride || null;
    }

    // Perform update
    const supabase = await createClient();
    const { data, error } = await (supabase as any)
      .from('booking_slots')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Failed to update booking slot:', error);
      return NextResponse.json(
        { error: 'Failed to update booking slot' },
        { status: 500 }
      );
    }

    return NextResponse.json({ slot: data });
  } catch (error: any) {
    console.error('Booking slot PUT error:', error);

    // Handle auth errors
    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/booking-slots/[id] - Delete a booking slot (admin only)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Require admin access
    await requireAdmin();

    const { id } = await params;

    // Get existing slot
    const existingSlot = await getBookingSlot(id);

    if (!existingSlot) {
      return NextResponse.json(
        { error: 'Booking slot not found' },
        { status: 404 }
      );
    }

    // Check if slot has bookings
    if (existingSlot.booked_count > 0) {
      return NextResponse.json(
        { error: 'Cannot delete slot with existing bookings' },
        { status: 400 }
      );
    }

    // Delete the slot
    const supabase = await createClient();
    const { error } = await (supabase as any)
      .from('booking_slots')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Failed to delete booking slot:', error);
      return NextResponse.json(
        { error: 'Failed to delete booking slot' },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: 'Booking slot deleted successfully' });
  } catch (error: any) {
    console.error('Booking slot DELETE error:', error);

    // Handle auth errors
    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
