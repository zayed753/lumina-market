-- Phase B3: Loyalty & Rewards Program
-- Run after phase_b_c_engagement migration

-- ============================================================
-- Loyalty Points Balance (one row per user)
-- ============================================================

CREATE TABLE IF NOT EXISTS loyalty_points (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  points_balance   INTEGER NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  lifetime_earned  INTEGER NOT NULL DEFAULT 0,
  tier             TEXT NOT NULL DEFAULT 'bronze' CHECK (tier IN ('bronze','silver','gold','platinum')),
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS loyalty_points_user_id_idx ON loyalty_points(user_id);

-- ============================================================
-- Loyalty Transactions (audit log)
-- ============================================================

CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  event_type   TEXT NOT NULL CHECK (event_type IN ('purchase','review','referral','signup','redeem','admin','expiry')),
  points_delta INTEGER NOT NULL,  -- positive = earned, negative = spent
  order_id     UUID REFERENCES orders(id) ON DELETE SET NULL,
  description  TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS loyalty_tx_user_id_idx ON loyalty_transactions(user_id);
CREATE INDEX IF NOT EXISTS loyalty_tx_order_id_idx ON loyalty_transactions(order_id);
CREATE INDEX IF NOT EXISTS loyalty_tx_created_at_idx ON loyalty_transactions(created_at DESC);

-- ============================================================
-- Function: award loyalty points (idempotent per order+event)
-- ============================================================

CREATE OR REPLACE FUNCTION award_loyalty_points(
  p_user_id    UUID,
  p_event_type TEXT,
  p_points     INTEGER,
  p_order_id   UUID DEFAULT NULL,
  p_description TEXT DEFAULT NULL
)
RETURNS INTEGER AS $$
DECLARE
  v_new_balance   INTEGER;
  v_lifetime      INTEGER;
  v_tier          TEXT;
BEGIN
  -- Prevent duplicate earn for same order+event
  IF p_order_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM loyalty_transactions
      WHERE user_id = p_user_id
        AND order_id = p_order_id
        AND event_type = p_event_type
        AND points_delta > 0
    ) THEN
      RETURN 0;
    END IF;
  END IF;

  -- Upsert balance row
  INSERT INTO loyalty_points(user_id, points_balance, lifetime_earned)
  VALUES (p_user_id, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  -- Update balance
  UPDATE loyalty_points
  SET points_balance  = points_balance  + p_points,
      lifetime_earned = lifetime_earned + GREATEST(p_points, 0),
      updated_at      = NOW()
  WHERE user_id = p_user_id
  RETURNING points_balance, lifetime_earned INTO v_new_balance, v_lifetime;

  -- Determine tier based on lifetime earned
  v_tier := CASE
    WHEN v_lifetime >= 10000 THEN 'platinum'
    WHEN v_lifetime >= 3000  THEN 'gold'
    WHEN v_lifetime >= 500   THEN 'silver'
    ELSE 'bronze'
  END;

  UPDATE loyalty_points SET tier = v_tier WHERE user_id = p_user_id;

  -- Record transaction
  INSERT INTO loyalty_transactions(user_id, event_type, points_delta, order_id, description)
  VALUES (p_user_id, p_event_type, p_points, p_order_id, p_description);

  RETURN v_new_balance;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- Function: redeem loyalty points
-- ============================================================

CREATE OR REPLACE FUNCTION redeem_loyalty_points(
  p_user_id    UUID,
  p_points     INTEGER,
  p_order_id   UUID DEFAULT NULL,
  p_description TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_balance   INTEGER;
  v_new_bal   INTEGER;
  v_discount  NUMERIC(10,2);
BEGIN
  SELECT points_balance INTO v_balance
  FROM loyalty_points
  WHERE user_id = p_user_id;

  IF v_balance IS NULL OR v_balance < p_points THEN
    RETURN jsonb_build_object('success', false, 'error', 'Insufficient points');
  END IF;

  UPDATE loyalty_points
  SET points_balance = points_balance - p_points,
      updated_at     = NOW()
  WHERE user_id = p_user_id
  RETURNING points_balance INTO v_new_bal;

  INSERT INTO loyalty_transactions(user_id, event_type, points_delta, order_id, description)
  VALUES (p_user_id, 'redeem', -p_points, p_order_id, COALESCE(p_description, 'Points redeemed'));

  -- 100 pts = $1
  v_discount := (p_points::NUMERIC / 100.0);

  RETURN jsonb_build_object(
    'success',       true,
    'points_spent',  p_points,
    'new_balance',   v_new_bal,
    'discount_usd',  v_discount
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- RLS Policies
-- ============================================================

ALTER TABLE loyalty_points       ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_transactions ENABLE ROW LEVEL SECURITY;

-- Users see only their own data
CREATE POLICY "loyalty_points_owner" ON loyalty_points
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "loyalty_tx_owner" ON loyalty_transactions
  FOR ALL USING (user_id = auth.uid());

-- Admins see everything
CREATE POLICY "loyalty_points_admin" ON loyalty_points
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "loyalty_tx_admin" ON loyalty_transactions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- Award signup bonus for existing users (one-time backfill)
-- Note: for new users this is triggered via API on first sign-in
-- ============================================================
-- (intentionally left as manual — run selectively in production)
