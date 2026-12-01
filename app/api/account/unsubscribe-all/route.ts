import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

/**
 * POST /api/account/unsubscribe-all
 * Opts the user out of all non-essential communications in one click.
 */
export async function POST() {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const supabase = await createClient();

    const allOff = {
        email_orders: true,      // transactional — keep on (legal obligation)
        email_promotions: false,
        email_reviews: false,
        email_loyalty: false,
        email_support: true,     // transactional — keep on
        push_orders: false,
        push_promotions: false,
        sms_orders: false,
        sms_promotions: false,
    };

    const { error } = await supabase
        .from('profiles')
        .update({ notification_preferences: allOff, updated_at: new Date().toISOString() })
        .eq('id', user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Also unsubscribe from newsletter
    await supabase
        .from('newsletter_subscribers')
        .update({ status: 'unsubscribed', unsubscribed_at: new Date().toISOString() })
        .eq('user_id', user.id);

    return NextResponse.json({ success: true });
}
