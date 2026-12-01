import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { randomBytes } from 'crypto';

const createSchema = z.object({
    amount: z.number().positive(),
    issued_to_email: z.string().email().optional(),
    expires_at: z.string().datetime().optional(),
    quantity: z.number().int().min(1).max(100).optional().default(1),
});

function generateGiftCardCode(): string {
    return randomBytes(8).toString('hex').toUpperCase().match(/.{4}/g)!.join('-');
}

// GET /api/admin/gift-cards
export async function GET(req: NextRequest) {
    try {
        await requireAdmin();
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('gift_cards')
            .select('*, profiles!issued_to(email, full_name)')
            .order('created_at', { ascending: false })
            .limit(100);

        if (error) throw error;
        return NextResponse.json({ gift_cards: data ?? [] });
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message || 'Failed to fetch gift cards' }, { status: 500 });
    }
}

// POST /api/admin/gift-cards  — generate gift card(s)
export async function POST(req: NextRequest) {
    try {
        const user = await requireAdmin();
        const body = await req.json();
        const parsed = createSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
        }

        const supabase = await createClient();

        // Resolve issued_to user id if email provided
        let issuedTo: string | null = null;
        if (parsed.data.issued_to_email) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('id')
                .eq('email', parsed.data.issued_to_email)
                .maybeSingle();
            issuedTo = profile?.id ?? null;
        }

        const quantity = parsed.data.quantity ?? 1;
        const cards = Array.from({ length: quantity }, () => ({
            code: generateGiftCardCode(),
            amount: parsed.data.amount,
            balance: parsed.data.amount,
            issued_to: issuedTo,
            issued_by: user.id,
            expires_at: parsed.data.expires_at ?? null,
            is_active: true,
        }));

        const { data, error } = await supabase.from('gift_cards').insert(cards).select();
        if (error) throw error;

        return NextResponse.json({ gift_cards: data }, { status: 201 });
    } catch (error: any) {
        if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message || 'Failed to create gift cards' }, { status: 500 });
    }
}
