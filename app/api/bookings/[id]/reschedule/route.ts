import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
    getBooking,
    getBookingSlot,
    canBookSlot,
    hasConflictingBookings,
    decrementSlotBookedCount,
    incrementSlotBookedCount,
} from '@/lib/utils/booking';
import { getUser } from '@/lib/utils/auth';

// POST /api/bookings/[id]/reschedule - Reschedule a booking
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = await params;
        const body = await req.json();
        const { newSlotId } = body;
        if (!newSlotId) {
            return NextResponse.json({ error: 'New slot ID is required' }, { status: 400 });
        }
        const booking = await getBooking(id);
        if (!booking || booking.customer_id !== user.id) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }
        if (booking.status === 'cancelled' || booking.status === 'completed') {
            return NextResponse.json({ error: 'Cannot reschedule' }, { status: 400 });
        }
        const newSlot = await getBookingSlot(newSlotId);
        if (!newSlot || !canBookSlot(newSlot)) {
            return NextResponse.json({ error: 'Slot not available' }, { status: 400 });
        }
        if (await hasConflictingBookings(newSlotId)) {
            return NextResponse.json({ error: 'Slot fully booked' }, { status: 409 });
        }
        const supabase = await createClient();
        const { data } = await (supabase as any).from('bookings').update({
            booking_slot_id: newSlotId,
            updated_at: new Date().toISOString(),
        }).eq('id', id).select().single();
        await decrementSlotBookedCount(booking.booking_slot_id);
        await incrementSlotBookedCount(newSlotId);
        return NextResponse.json({ booking: data, message: 'Rescheduled successfully' });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
