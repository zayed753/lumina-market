-- Phase B4: Referral & Affiliate System
-- Run after phase_b3_loyalty migration

-- ============================================================
-- Referral Codes (one per user)
-- ============================================================

CREATE TABLE IF NOT EXISTS referral_codes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  code        TEXT NOT NULL UNIQUE,
  uses_count  INTEGER NOT NULL DEFAULT 0,
  earnings    NUMERIC(10,2) NOT NULL DEFAULT 0, -- total store credit / points earned via referrals
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)  -- one code per user
);

CREATE INDEX IF NOT EXISTS referral_codes_code_idx ON referral_codes(code);
CREATE INDEX IF NOT EXISTS referral_codes_user_id_idx ON referral_codes(user_id);

-- ============================================================
-- Referral Uses (audit: who referred whom)
-- ============================================================

CREATE TABLE IF NOT EXISTS referral_uses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  referred_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  referral_code   TEXT NOT NULL,
  first_order_id  UUID REFERENCES orders(id) ON DELETE SET NULL,
  bonus_awarded   BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(referred_id)  -- each user can only be referred once
);

CREATE INDEX IF NOT EXISTS referral_uses_referrer_id_idx ON referral_uses(referrer_id);
CREATE INDEX IF NOT EXISTS referral_uses_referred_id_idx ON referral_uses(referred_id);

-- ============================================================
-- Function: generate a referral code for a user
-- ============================================================

CREATE OR REPLACE FUNCTION generate_referral_code(p_user_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_code    TEXT;
  v_attempt INTEGER := 0;
BEGIN
  -- Return existing code if already generated
  SELECT code INTO v_code FROM referral_codes WHERE user_id = p_user_id;
  IF v_code IS NOT NULL THEN
    RETURN v_code;
  END IF;

  -- Generate a unique 8-char alphanumeric code
  LOOP
    v_code := UPPER(SUBSTRING(MD5(p_user_id::TEXT || NOW()::TEXT || v_attempt::TEXT) FROM 1 FOR 8));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM referral_codes WHERE code = v_code);
    v_attempt := v_attempt + 1;
    IF v_attempt > 20 THEN
      RAISE EXCEPTION 'Could not generate unique referral code';
    END IF;
  END LOOP;

  INSERT INTO referral_codes(user_id, code) VALUES (p_user_id, v_code);
  RETURN v_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- Function: apply referral code on signup
-- ============================================================

CREATE OR REPLACE FUNCTION apply_referral_on_signup(
  p_referred_id UUID,
  p_code        TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_referrer_id UUID;
BEGIN
  -- Look up referrer
  SELECT user_id INTO v_referrer_id
  FROM referral_codes
  WHERE code = UPPER(p_code);

  IF v_referrer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid referral code');
  END IF;

  -- Can't refer yourself
  IF v_referrer_id = p_referred_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Cannot use your own referral code');
  END IF;

  -- Already referred
  IF EXISTS (SELECT 1 FROM referral_uses WHERE referred_id = p_referred_id) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Already used a referral code');
  END IF;

  -- Record the referral (bonus awarded later on first order)
  INSERT INTO referral_uses(referrer_id, referred_id, referral_code)
  VALUES (v_referrer_id, p_referred_id, UPPER(p_code));

  RETURN jsonb_build_object('success', true, 'referrer_id', v_referrer_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- Function: award referral bonus when referred user completes first order
-- ============================================================

CREATE OR REPLACE FUNCTION award_referral_bonus(
  p_referred_id UUID,
  p_order_id    UUID
)
RETURNS JSONB AS $$
DECLARE
  v_referrer_id UUID;
  v_use_id      UUID;
BEGIN
  -- Find unawarded referral
  SELECT id, referrer_id INTO v_use_id, v_referrer_id
  FROM referral_uses
  WHERE referred_id = p_referred_id
    AND bonus_awarded = false;

  IF v_use_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'reason', 'no_pending_referral');
  END IF;

  -- Mark awarded + store order reference
  UPDATE referral_uses
  SET bonus_awarded  = true,
      first_order_id = p_order_id
  WHERE id = v_use_id;

  -- Update referrer's code stats
  UPDATE referral_codes
  SET uses_count = uses_count + 1,
      earnings   = earnings + 5.00  -- $5 equivalent reward tracked
  WHERE user_id = v_referrer_id;

  -- Award referrer 200 loyalty points
  PERFORM award_loyalty_points(
    v_referrer_id,
    'referral',
    200,
    p_order_id,
    'Referral bonus — your friend placed their first order!'
  );

  -- Award referred user 50 loyalty points (welcome bonus on first order)
  PERFORM award_loyalty_points(
    p_referred_id,
    'referral',
    50,
    p_order_id,
    'Referral discount applied to first order'
  );

  RETURN jsonb_build_object('success', true, 'referrer_id', v_referrer_id, 'points_awarded', 200);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- RLS Policies
-- ============================================================

ALTER TABLE referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_uses   ENABLE ROW LEVEL SECURITY;

-- Users see only their own referral code
CREATE POLICY "referral_codes_owner" ON referral_codes
  FOR ALL USING (user_id = auth.uid());

-- Users see referrals they made (as referrer)
CREATE POLICY "referral_uses_referrer" ON referral_uses
  FOR SELECT USING (referrer_id = auth.uid());

-- Admins see everything
CREATE POLICY "referral_codes_admin" ON referral_codes
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "referral_uses_admin" ON referral_uses
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );
