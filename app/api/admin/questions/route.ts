import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const answerSchema = z.object({
    answer: z.string().min(1).max(2000),
    is_public: z.boolean().optional().default(true),
});

// GET /api/admin/questions — list pending questions
export async function GET(req: NextRequest) {
    try {
        const user = await requireAdmin();
        const supabase = await createClient();
        const { searchParams } = req.nextUrl;
        const pending = searchParams.get('pending') === 'true';

        let query = supabase
            .from('product_questions')
            .select('*, profiles!user_id(full_name, email), products!product_id(name, slug)')
            .order('created_at', { ascending: false })
            .limit(100);

        if (pending) query = query.eq('is_public', false).is('answer', null);

        const { data, error } = await query;
        if (error) throw error;
        return NextResponse.json({ questions: data ?? [] });
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message || 'Failed to fetch questions' }, { status: 500 });
    }
}

// PATCH /api/admin/questions — answer + approve a question
export async function PATCH(req: NextRequest) {
    try {
        const user = await requireAdmin();
        const body = await req.json();
        const { id, ...rest } = body as { id: string } & z.infer<typeof answerSchema>;
        if (!id) return NextResponse.json({ error: 'Question id required' }, { status: 400 });

        const parsed = answerSchema.safeParse(rest);
        if (!parsed.success) {
            return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
        }

        const supabase = await createClient();
        const { data, error } = await supabase
            .from('product_questions')
            .update({
                answer: parsed.data.answer,
                is_public: parsed.data.is_public,
                answered_by: user.id,
                answered_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            })
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return NextResponse.json({ question: data });
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message || 'Failed to answer question' }, { status: 500 });
    }
}
