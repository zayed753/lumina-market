import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

// GET /api/referral — return current user's referral code + stats
export async function GET() {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const supabase = await createClient();

  // Generate code if not yet created (idempotent)
  const { data: codeData, error: codeErr } = await (supabase as any).rpc(
    'generate_referral_code',
    { p_user_id: user.id }
  );

  if (codeErr) return NextResponse.json({ error: codeErr.message }, { status: 500 });

  const [codeRes, usesRes] = await Promise.all([
    (supabase as any)
      .from('referral_codes')
      .select('code, uses_count, earnings, created_at')
      .eq('user_id', user.id)
      .single(),
    (supabase as any)
      .from('referral_uses')
      .select('id, referred_id, bonus_awarded, first_order_id, created_at')
      .eq('referrer_id', user.id)
      .order('created_at', { ascending: false }),
  ]);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';

  return NextResponse.json({
    code:      codeRes.data?.code ?? codeData,
    stats: {
      uses_count: codeRes.data?.uses_count ?? 0,
      earnings:   codeRes.data?.earnings ?? 0,
    },
    referral_url: `${baseUrl}/signup?ref=${codeRes.data?.code ?? codeData}`,
    uses: usesRes.data ?? [],
  });
}

// POST /api/referral — manually regenerate code (not normally needed)
export async function POST() {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const supabase = await createClient();

  const { data, error } = await (supabase as any).rpc('generate_referral_code', {
    p_user_id: user.id,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ code: data });
}
