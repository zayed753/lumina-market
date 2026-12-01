import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

/**
 * GET /api/account/export
 * Downloads all personal data for the authenticated user as JSON (GDPR Art. 20).
 */
export async function GET() {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const supabase = await createClient();

    const [profileRes, ordersRes, wishlistRes, addressesRes, reviewsRes, ticketsRes, loyaltyRes] =
        await Promise.all([
            supabase.from('profiles').select('*').eq('id', user.id).single(),
            supabase.from('orders').select('*').eq('user_id', user.id),
            supabase.from('wishlists').select('*').eq('user_id', user.id),
            supabase.from('user_addresses').select('*').eq('user_id', user.id),
            supabase.from('reviews').select('*').eq('user_id', user.id),
            supabase.from('support_tickets').select('*').eq('user_id', user.id),
            supabase.from('loyalty_points').select('*').eq('user_id', user.id).maybeSingle(),
        ]);

    const exportData = {
        exported_at: new Date().toISOString(),
        user_id: user.id,
        email: user.email,
        profile: profileRes.data ?? null,
        orders: ordersRes.data ?? [],
        wishlist: wishlistRes.data ?? [],
        addresses: addressesRes.data ?? [],
        reviews: reviewsRes.data ?? [],
        support_tickets: ticketsRes.data ?? [],
        loyalty: loyaltyRes.data ?? null,
    };

    const json = JSON.stringify(exportData, null, 2);

    return new NextResponse(json, {
        status: 200,
        headers: {
            'Content-Type': 'application/json',
            'Content-Disposition': `attachment; filename="my-data-${new Date().toISOString().slice(0, 10)}.json"`,
        },
    });
}
