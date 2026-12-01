import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const patchSchema = z.object({
    title: z.string().min(1).max(200).optional(),
    subtitle: z.string().max(300).optional().nullable(),
    cta_label: z.string().max(100).optional().nullable(),
    cta_url: z.string().max(500).optional().nullable(),
    bg_color: z.string().max(200).optional().nullable(),
    image_url: z.string().url().max(1000).optional().nullable(),
    display_order: z.number().int().optional(),
    is_active: z.boolean().optional(),
});

// PATCH /api/admin/hero-slides/[id]
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        await requireAdmin();
        const { id } = await params;
        const body = await req.json();
        const parsed = patchSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
        }
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('hero_slides')
            .update(parsed.data)
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        return NextResponse.json(data);
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// DELETE /api/admin/hero-slides/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        await requireAdmin();
        const { id } = await params;
        const supabase = await createClient();
        const { error } = await supabase
            .from('hero_slides')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return NextResponse.json({ success: true });
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
