import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const trackSchema = z.object({
    product_id: z.string().uuid(),
});

// POST /api/recently-viewed  — record a product view (upsert)
export async function POST(req: NextRequest) {
    try {
        const user = await requireAuth();
        const body = await req.json();
        const parsed = trackSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
        }

        const supabase = await createClient();
        const { error } = await supabase.from('recently_viewed').upsert(
            { user_id: user.id, product_id: parsed.data.product_id, viewed_at: new Date().toISOString() },
            { onConflict: 'user_id,product_id' }
        );

        if (error) throw error;
        return NextResponse.json({ success: true });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ success: false }, { status: 200 }); // silent fail for guests
        }
        return NextResponse.json({ error: error.message || 'Failed to record view' }, { status: 500 });
    }
}

// GET /api/recently-viewed?limit=20  — fetch last N viewed products
export async function GET(req: NextRequest) {
    try {
        const user = await requireAuth();
        const limit = Math.min(parseInt(req.nextUrl.searchParams.get('limit') ?? '12'), 50);
        const supabase = await createClient();

        const { data, error } = await supabase
            .from('recently_viewed')
            .select(`
        viewed_at,
        products!product_id (
          id, name, slug, price, compare_at_price, images,
          product_categories!inner(categories!inner(name))
        )
      `)
            .eq('user_id', user.id)
            .order('viewed_at', { ascending: false })
            .limit(limit);

        if (error) throw error;
        return NextResponse.json({ products: (data ?? []).map((r: any) => r.products) });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ products: [] }, { status: 200 });
        }
        return NextResponse.json({ error: error.message || 'Failed to fetch recently viewed' }, { status: 500 });
    }
}
