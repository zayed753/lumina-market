import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const questionSchema = z.object({
    question: z.string().min(5).max(500),
});

// GET /api/products/[id]/questions — public, only approved questions
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('product_questions')
            .select('id, question, answer, answered_at, created_at, profiles!user_id(full_name)')
            .eq('product_id', id)
            .eq('is_public', true)
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) throw error;
        return NextResponse.json({ questions: data ?? [] });
    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Failed to fetch questions' }, { status: 500 });
    }
}

// POST /api/products/[id]/questions — authenticated users can ask
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const user = await requireAuth();
        const body = await req.json();
        const parsed = questionSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
        }

        const supabase = await createClient();
        const { data, error } = await supabase
            .from('product_questions')
            .insert({
                product_id: id,
                user_id: user.id,
                question: parsed.data.question,
                is_public: false, // pending approval
            })
            .select()
            .single();

        if (error) throw error;
        return NextResponse.json({ question: data }, { status: 201 });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message || 'Failed to submit question' }, { status: 500 });
    }
}
