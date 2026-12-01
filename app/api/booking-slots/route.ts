import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAvailableSlots } from '@/lib/utils/booking';
import { requireAdmin } from '@/lib/utils/auth';
import { isValidTimeSlot, isPastDate, parseISODate } from '@/lib/utils/date';

// GET /api/booking-slots - Get all booking slots (with filters)
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const productId = searchParams.get('productId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const availableOnly = searchParams.get('availableOnly') === 'true';

    const supabase = await createClient();

    let query = (supabase as any)
      .from('booking_slots')
      .select(`
        *,
        product:products(id, name, slug)
      `)
      .order('start_time', { ascending: true });

    if (productId) {
      query = query.eq('product_id', productId);
    }

    if (startDate) {
      query = query.gte('start_time', startDate);
    }

    if (endDate) {
      query = query.lte('start_time', endDate);
    }

    if (availableOnly) {
      query = query.eq('is_available', true);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Failed to get booking slots:', error);
      return NextResponse.json(
        { error: 'Failed to retrieve booking slots' },
        { status: 500 }
      );
    }

    return NextResponse.json({ slots: data || [] });
  } catch (error: any) {
    console.error('Booking slots GET error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/booking-slots - Create a new booking slot (admin only)
export async function POST(req: NextRequest) {
  try {
    // Require admin access
    await requireAdmin();

    const body = await req.json();
    const {
      productId,
      startTime,
      endTime,
      capacity = 1,
      isAvailable = true,
      priceOverride,
    } = body;

    // Validate required fields
    if (!productId || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'Product ID, start time, and end time are required' },
        { status: 400 }
      );
    }

    // Parse dates
    const start = parseISODate(startTime);
    const end = parseISODate(endTime);

    // Validate time slot
    if (!isValidTimeSlot(start, end)) {
      return NextResponse.json(
        { error: 'Invalid time slot: end must be after start' },
        { status: 400 }
      );
    }

    // Check if start time is in the past
    if (isPastDate(start)) {
      return NextResponse.json(
        { error: 'Cannot create slots in the past' },
        { status: 400 }
      );
    }

    // Validate capacity
    if (capacity < 1) {
      return NextResponse.json(
        { error: 'Capacity must be at least 1' },
        { status: 400 }
      );
    }

    // Check if product exists
    const supabase = await createClient();
    const { data: product, error: productError } = await (supabase as any)
      .from('products')
      .select('id')
      .eq('id', productId)
      .single();

    if (productError || !product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Create booking slot
    const { data, error } = await (supabase as any)
      .from('booking_slots')
      .insert({
        product_id: productId,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        capacity,
        booked_count: 0,
        is_available: isAvailable,
        price_override: priceOverride || null,
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to create booking slot:', error);
      return NextResponse.json(
        { error: 'Failed to create booking slot' },
        { status: 500 }
      );
    }

    return NextResponse.json({ slot: data }, { status: 201 });
  } catch (error: any) {
    console.error('Booking slots POST error:', error);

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
