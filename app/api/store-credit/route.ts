import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { createClient } from '@/lib/supabase/server';

// GET /api/store-credit  — fetch balance + transactions for current user
export async function GET(req: NextRequest) {
    try {
        const user = await requireAuth();
        const supabase = await createClient();

        const [balanceResult, txResult] = await Promise.all([
            supabase
                .from('store_credits')
                .select('balance')
                .eq('user_id', user.id)
                .maybeSingle(),
            supabase
                .from('store_credit_transactions')
                .select('id, amount, reason, order_id, created_at')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(50),
        ]);

        if (balanceResult.error) throw balanceResult.error;
        if (txResult.error) throw txResult.error;

        return NextResponse.json({
            balance: balanceResult.data?.balance ?? 0,
            transactions: txResult.data ?? [],
        });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: error.message || 'Failed to fetch store credit' }, { status: 500 });
    }
}
