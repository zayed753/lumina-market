import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/utils/auth';

// GET /api/admin/bookings - Get all bookings (admin only)
export async function GET(req: NextRequest) {
    try {
        await requireAdmin();
        const searchParams = req.nextUrl.searchParams;
        const status = searchParams.get('status');
        const limit = parseInt(searchParams.get('limit') || '100');
        const offset = parseInt(searchParams.get('offset') || '0');
        const supabase = await createClient();
        let query = (supabase as any)
            .from('bookings')
            .select(`*, booking_slot:booking_slots(*), product:products(*), customer:profiles(id, full_name, email)`)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
        if (status) {
            query = query.eq('status', status);
        }
        const { data, error } = await query;
        if (error) {
            return NextResponse.json({ error: 'Failed to get bookings' }, { status: 500 });
        }
        return NextResponse.json({ bookings: data || [], limit, offset });
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
