import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// GET /api/hero-slides — fetch active, ordered slides
export async function GET() {
    try {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('hero_slides')
            .select('id, title, subtitle, cta_label, cta_url, bg_color, image_url, display_order')
            .eq('is_active', true)
            .order('display_order', { ascending: true });
        if (error) throw error;
        return NextResponse.json(data ?? []);
    } catch {
        return NextResponse.json([], { status: 200 });
    }
}
