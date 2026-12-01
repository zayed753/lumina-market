import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const slideSchema = z.object({
    title: z.string().min(1).max(200),
    subtitle: z.string().max(300).optional().nullable(),
    cta_label: z.string().max(100).optional().nullable(),
    cta_url: z.string().max(500).optional().nullable(),
    bg_color: z.string().max(200).optional().nullable(),
    image_url: z.string().url().max(1000).optional().nullable(),
    display_order: z.number().int().optional(),
    is_active: z.boolean().optional(),
});

// GET /api/admin/hero-slides - list all slides (including inactive)
export async function GET() {
    try {
        await requireAdmin();
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('hero_slides')
            .select('*')
            .order('display_order', { ascending: true });
        if (error) throw error;
        return NextResponse.json(data);
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// POST /api/admin/hero-slides - create a slide
export async function POST(req: NextRequest) {
    try {
        await requireAdmin();
        const body = await req.json();
        const parsed = slideSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
        }
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('hero_slides')
            .insert(parsed.data)
            .select()
            .single();
        if (error) throw error;
        return NextResponse.json(data, { status: 201 });
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
