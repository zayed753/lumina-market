import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

export async function GET() {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const supabase = await createClient();

    const [
        profileRes,
        ordersRes,
        wishlistRes,
        loyaltyRes,
        storeCreditRes,
    ] = await Promise.all([
        supabase
            .from('profiles')
            .select('full_name, avatar_url, email, phone, notification_preferences, gdpr_consent_at')
            .eq('id', user.id)
            .single(),

        supabase
            .from('orders')
            .select('id, order_number, status, payment_status, total_amount, base_currency, created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(5),

        supabase
            .from('wishlists')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id),

        supabase
            .from('loyalty_points')
            .select('points_balance, lifetime_earned, tier')
            .eq('user_id', user.id)
            .maybeSingle(),

        supabase
            .from('store_credits')
            .select('balance')
            .eq('user_id', user.id)
            .maybeSingle(),
    ]);

    return NextResponse.json({
        profile: profileRes.data ?? null,
        recentOrders: ordersRes.data ?? [],
        wishlistCount: wishlistRes.count ?? 0,
        loyalty: loyaltyRes.data ?? { points_balance: 0, lifetime_earned: 0, tier: 'bronze' },
        storeCredit: storeCreditRes.data?.balance ?? 0,
    });
}
