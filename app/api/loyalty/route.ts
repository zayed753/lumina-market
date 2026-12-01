import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const POINTS_PER_DOLLAR = 10;   // 10 pts per $1 spent
const POINTS_PER_REVIEW  = 50;  // flat bonus for leaving a review
const SIGNUP_BONUS       = 100; // one-time signup bonus

const EarnSchema = z.object({
  event_type:  z.enum(['purchase', 'review', 'referral', 'signup']),
  order_id:    z.string().uuid().optional(),
  order_total: z.number().positive().optional(), // needed for 'purchase' event
  description: z.string().optional(),
});

// GET /api/loyalty — return balance, tier, recent transactions
export async function GET() {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const supabase = await createClient();

  const [pointsRes, txRes] = await Promise.all([
    supabase
      .from('loyalty_points')
      .select('points_balance, lifetime_earned, tier, updated_at')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('loyalty_transactions')
      .select('id, event_type, points_delta, description, order_id, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const balance = pointsRes.data ?? {
    points_balance: 0,
    lifetime_earned: 0,
    tier: 'bronze',
    updated_at: null,
  };

  return NextResponse.json({
    balance,
    transactions: txRes.data ?? [],
    rates: {
      points_per_dollar: POINTS_PER_DOLLAR,
      points_per_review: POINTS_PER_REVIEW,
      redeem_rate: 100, // 100 pts = $1
    },
    tiers: {
      bronze:   { min: 0,     max: 499,   perks: ['Access to member deals'] },
      silver:   { min: 500,   max: 2999,  perks: ['5% bonus points on purchases', 'Early sale access'] },
      gold:     { min: 3000,  max: 9999,  perks: ['10% bonus points', 'Free shipping on orders $30+', 'Priority support'] },
      platinum: { min: 10000, max: null,  perks: ['20% bonus points', 'Free shipping always', 'Exclusive offers', 'Dedicated support'] },
    },
  });
}

// POST /api/loyalty — award points for an event
export async function POST(request: Request) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = EarnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { event_type, order_id, order_total, description } = parsed.data;

  let points = 0;
  let desc = description ?? '';

  switch (event_type) {
    case 'purchase':
      if (!order_total) return NextResponse.json({ error: 'order_total required for purchase' }, { status: 400 });
      points = Math.floor(order_total * POINTS_PER_DOLLAR);
      desc = desc || `Earned for order`;
      break;
    case 'review':
      points = POINTS_PER_REVIEW;
      desc = desc || 'Bonus for leaving a review';
      break;
    case 'signup':
      points = SIGNUP_BONUS;
      desc = desc || 'Welcome bonus';
      break;
    case 'referral':
      points = 200;
      desc = desc || 'Referral bonus';
      break;
  }

  const supabase = await createClient();

  const { data, error } = await (supabase as any).rpc('award_loyalty_points', {
    p_user_id:     user.id,
    p_event_type:  event_type,
    p_points:      points,
    p_order_id:    order_id ?? null,
    p_description: desc,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ points_awarded: points, new_balance: data });
}
