import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  canBookSlot,
  getBookingSlot,
  getUserBookings,
  validateBookingData,
  incrementSlotBookedCount,
  hasConflictingBookings,
} from '@/lib/utils/booking';
import { getUser } from '@/lib/utils/auth';

// GET /api/bookings - Get user bookings
export async function GET(req: NextRequest) {
  try {
    const user = await getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const searchParams = req.nextUrl.searchParams;
    const includeCompleted = searchParams.get('includeCompleted') === 'true';

    const bookings = await getUserBookings(user.id, includeCompleted);

    return NextResponse.json({ bookings });
  } catch (error: any) {
    console.error('Bookings GET error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/bookings - Create a new booking
export async function POST(req: NextRequest) {
  try {
    const user = await getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      bookingSlotId,
      customerName,
      customerEmail,
      customerPhone,
      notes,
    } = body;

    // Validate required fields
    if (!bookingSlotId) {
      return NextResponse.json(
        { error: 'Booking slot ID is required' },
        { status: 400 }
      );
    }

    // Validate customer data
    const validation = validateBookingData({
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(', ') },
        { status: 400 }
      );
    }

    // Get the booking slot
    const slot = await getBookingSlot(bookingSlotId);

    if (!slot) {
      return NextResponse.json(
        { error: 'Booking slot not found' },
        { status: 404 }
      );
    }

    // Check if slot can be booked
    if (!canBookSlot(slot)) {
      return NextResponse.json(
        { error: 'This slot is not available for booking' },
        { status: 400 }
      );
    }

    // Check for conflicts (double-booking prevention)
    const hasConflict = await hasConflictingBookings(bookingSlotId);

    if (hasConflict) {
      return NextResponse.json(
        { error: 'This slot is fully booked' },
        { status: 409 }
      );
    }

    // Get product details for pricing
    const supabase = await createClient();
    const { data: product, error: productError } = await (supabase as any)
      .from('products')
      .select('id, name, price')
      .eq('id', slot.product_id)
      .single();

    if (productError || !product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Calculate total price (use override if available, otherwise product price)
    const totalPrice = slot.price_override || product.price;

    // Create the booking (using transaction would be ideal, but Supabase client doesn't support it directly)
    const { data: booking, error: bookingError } = await (supabase as any)
      .from('bookings')
      .insert({
        booking_slot_id: bookingSlotId,
        product_id: slot.product_id,
        customer_id: user.id,
        status: 'pending',
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone || null,
        notes: notes || null,
        total_price: totalPrice,
      })
      .select()
      .single();

    if (bookingError) {
      console.error('Failed to create booking:', bookingError);
      return NextResponse.json(
        { error: 'Failed to create booking' },
        { status: 500 }
      );
    }

    // Increment slot booked count
    const incremented = await incrementSlotBookedCount(bookingSlotId);

    if (!incremented) {
      console.error('Failed to increment slot booked count');
      // Note: In production, you'd want to rollback the booking here
      // For now, we'll log the error and continue
    }

    return NextResponse.json(
      {
        booking,
        message: 'Booking created successfully',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Bookings POST error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
