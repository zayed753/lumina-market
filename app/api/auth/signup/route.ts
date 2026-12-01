import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const { email, password, fullName, referralCode } = await request.json();

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Update profile with full_name if the trigger created it
  if (data.user?.id) {
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', data.user.id);
    // Non-critical: trigger may not have fired yet
    if (profileError) {
      console.error('Profile update error:', profileError.message);
    }
  }

  // Apply referral code if provided (non-blocking)
  if (referralCode && data.user?.id) {
    try {
      await (supabase as any).rpc('apply_referral_on_signup', {
        p_referred_id: data.user.id,
        p_code: referralCode.toUpperCase().trim(),
      });
      // Award signup loyalty bonus
      await (supabase as any).rpc('award_loyalty_points', {
        p_user_id: data.user.id,
        p_event_type: 'signup',
        p_points: 100,
        p_order_id: null,
        p_description: 'Welcome bonus (signed up via referral)',
      });
    } catch {
      // Non-critical — don't block signup
    }
  }

  return NextResponse.json({ user: data.user, session: data.session }, { status: 201 });
}
