import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const flashSaleSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    discount_type: z.enum(['percentage', 'fixed']),
    discount_value: z.number().positive(),
    starts_at: z.string().datetime(),
    ends_at: z.string().datetime(),
    is_active: z.boolean().optional().default(true),
    product_ids: z.array(z.string().uuid()).optional().default([]),
    category_ids: z.array(z.string().uuid()).optional().default([]),
    max_uses: z.number().int().positive().optional(),
});

// GET /api/admin/flash-sales
export async function GET(req: NextRequest) {
    try {
        const user = await requireAdmin();
        const supabase = await createClient();
        const { searchParams } = req.nextUrl;
        const active = searchParams.get('active');

        let query = supabase
            .from('flash_sales')
            .select('*')
            .order('starts_at', { ascending: false });

        if (active === 'true') {
            const now = new Date().toISOString();
            query = query.eq('is_active', true).lte('starts_at', now).gte('ends_at', now);
        }

        const { data, error } = await query;
        if (error) throw error;

        return NextResponse.json({ flash_sales: data });
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message || 'Failed to fetch flash sales' }, { status: 500 });
    }
}

// POST /api/admin/flash-sales
export async function POST(req: NextRequest) {
    try {
        const user = await requireAdmin();
        const body = await req.json();
        const parsed = flashSaleSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
        }

        const supabase = await createClient();
        const { data, error } = await supabase
            .from('flash_sales')
            .insert({ ...parsed.data, created_by: user.id })
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ flash_sale: data }, { status: 201 });
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message || 'Failed to create flash sale' }, { status: 500 });
    }
}
