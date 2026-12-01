import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const RedeemSchema = z.object({
  points:      z.number().int().positive().max(10000),
  order_id:    z.string().uuid().optional(),
  description: z.string().optional(),
});

// POST /api/loyalty/redeem — spend points for a discount
export async function POST(request: Request) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = RedeemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { points, order_id, description } = parsed.data;

  // Must redeem in multiples of 100 (100 pts = $1)
  if (points % 100 !== 0) {
    return NextResponse.json({ error: 'Points must be redeemed in multiples of 100' }, { status: 400 });
  }

  const supabase = await createClient();

  const { data, error } = await (supabase as any).rpc('redeem_loyalty_points', {
    p_user_id:     user.id,
    p_points:      points,
    p_order_id:    order_id ?? null,
    p_description: description ?? null,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const result = data as any;
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result);
}
