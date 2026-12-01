import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const ApplySchema = z.object({
  code: z.string().min(1).max(20).transform((v) => v.toUpperCase().trim()),
});

// POST /api/referral/apply — called during or after signup to link referral code
export async function POST(request: Request) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = ApplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid referral code' }, { status: 400 });
  }

  const supabase = await createClient();

  const { data, error } = await (supabase as any).rpc('apply_referral_on_signup', {
    p_referred_id: user.id,
    p_code:        parsed.data.code,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const result = data as any;
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  // Also award the referred user signup loyalty bonus
  await (supabase as any).rpc('award_loyalty_points', {
    p_user_id:     user.id,
    p_event_type:  'signup',
    p_points:      100,
    p_order_id:    null,
    p_description: 'Welcome bonus (signed up via referral)',
  });

  return NextResponse.json({ success: true, message: 'Referral code applied! You\'ll earn bonus points on your first order.' });
}
