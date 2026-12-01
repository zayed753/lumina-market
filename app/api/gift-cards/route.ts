import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const redeemSchema = z.object({
    code: z.string().min(1),
});

// GET /api/gift-cards?code=XXX  — validate a gift card
export async function GET(req: NextRequest) {
    const code = req.nextUrl.searchParams.get('code');
    if (!code) return NextResponse.json({ error: 'Code is required' }, { status: 400 });

    try {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('gift_cards')
            .select('id, code, balance, expires_at, is_active')
            .eq('code', code.toUpperCase())
            .single();

        if (error || !data) {
            return NextResponse.json({ valid: false, error: 'Gift card not found' }, { status: 404 });
        }
        if (!data.is_active) {
            return NextResponse.json({ valid: false, error: 'Gift card is inactive' });
        }
        if (data.expires_at && new Date(data.expires_at) < new Date()) {
            return NextResponse.json({ valid: false, error: 'Gift card has expired' });
        }
        if ((data.balance as number) <= 0) {
            return NextResponse.json({ valid: false, error: 'Gift card has no remaining balance' });
        }

        return NextResponse.json({
            valid: true,
            id: data.id,
            balance: data.balance,
            expires_at: data.expires_at,
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Failed to validate gift card' }, { status: 500 });
    }
}
