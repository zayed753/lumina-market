import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getBooking, decrementSlotBookedCount } from '@/lib/utils/booking';
import { getUser } from '@/lib/utils/auth';

// GET /api/bookings/[id] - Get a specific booking
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = await params;
        const booking = await getBooking(id);
        if (!booking) {
            return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
        }
        if (booking.customer_id !== user.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }
        return NextResponse.json({ booking });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// DELETE /api/bookings/[id] - Cancel a booking
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = await params;
        const booking = await getBooking(id);
        if (!booking || booking.customer_id !== user.id) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }
        if (booking.status === 'cancelled' || booking.status === 'completed') {
            return NextResponse.json({ error: 'Cannot cancel' }, { status: 400 });
        }
        const supabase = await createClient();
        await (supabase as any).from('bookings').update({
            status: 'cancelled',
            cancelled_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        }).eq('id', id);
        await decrementSlotBookedCount(booking.booking_slot_id);
        return NextResponse.json({ message: 'Booking cancelled' });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
