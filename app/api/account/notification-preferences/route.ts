import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const prefsSchema = z.object({
    email_orders: z.boolean().optional(),
    email_promotions: z.boolean().optional(),
    email_reviews: z.boolean().optional(),
    email_loyalty: z.boolean().optional(),
    email_support: z.boolean().optional(),
    push_orders: z.boolean().optional(),
    push_promotions: z.boolean().optional(),
    sms_orders: z.boolean().optional(),
    sms_promotions: z.boolean().optional(),
});

export async function GET() {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const supabase = await createClient();

    const { data, error } = await supabase
        .from('profiles')
        .select('notification_preferences')
        .eq('id', user.id)
        .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ preferences: data?.notification_preferences ?? {} });
}

export async function PUT(request: Request) {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = prefsSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid preferences data' }, { status: 400 });
    }

    const supabase = await createClient();

    // Fetch current prefs and merge
    const { data: current } = await supabase
        .from('profiles')
        .select('notification_preferences')
        .eq('id', user.id)
        .single();

    const merged = { ...(current?.notification_preferences ?? {}), ...parsed.data };

    const { error } = await supabase
        .from('profiles')
        .update({ notification_preferences: merged, updated_at: new Date().toISOString() })
        .eq('id', user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ preferences: merged });
}
