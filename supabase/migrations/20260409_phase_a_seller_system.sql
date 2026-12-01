-- Phase A: Seller / Vendor Marketplace System
-- Run this migration in the Supabase SQL Editor

-- ============================================================
-- 1. Extend profiles role enum to include 'seller'
-- ============================================================

-- First update the check constraint (Supabase stores roles as text with a check)
ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('customer', 'admin', 'seller'));

-- ============================================================
-- 2. seller_profiles — extended seller-specific info
-- ============================================================

CREATE TABLE IF NOT EXISTS seller_profiles (
  id                  UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  business_name       TEXT NOT NULL,
  slug                TEXT NOT NULL UNIQUE,
  bio                 TEXT,
  logo_url            TEXT,
  banner_url          TEXT,
  website_url         TEXT,
  tax_id              TEXT,
  bank_account_name   TEXT,
  bank_account_number TEXT,
  bank_routing_number TEXT,
  stripe_account_id   TEXT,           -- Stripe Connect account id
  commission_rate     NUMERIC(5,2) DEFAULT 10.00, -- platform % fee
  payout_schedule     TEXT DEFAULT 'weekly' CHECK (payout_schedule IN ('daily','weekly','monthly','manual')),
  status              TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','suspended','rejected')),
  rejection_reason    TEXT,
  approved_at         TIMESTAMPTZ,
  approved_by         UUID REFERENCES profiles(id),
  total_sales         NUMERIC(12,2) DEFAULT 0,
  total_payouts       NUMERIC(12,2) DEFAULT 0,
  pending_balance     NUMERIC(12,2) DEFAULT 0,
  rating              NUMERIC(3,2) DEFAULT 0,
  review_count        INTEGER DEFAULT 0,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS seller_profiles_status_idx ON seller_profiles(status);
CREATE INDEX IF NOT EXISTS seller_profiles_slug_idx ON seller_profiles(slug);

-- ============================================================
-- 3. seller_payouts — payout history
-- ============================================================

CREATE TABLE IF NOT EXISTS seller_payouts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id       UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
  amount          NUMERIC(12,2) NOT NULL,
  currency        TEXT DEFAULT 'USD',
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','paid','failed')),
  payout_method   TEXT DEFAULT 'stripe' CHECK (payout_method IN ('stripe','bank_transfer','manual')),
  stripe_payout_id TEXT,
  notes           TEXT,
  period_start    DATE,
  period_end      DATE,
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS seller_payouts_seller_id_idx ON seller_payouts(seller_id);
CREATE INDEX IF NOT EXISTS seller_payouts_status_idx ON seller_payouts(status);

-- ============================================================
-- 4. Add seller_id FK to products table
-- ============================================================

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS seller_id UUID REFERENCES seller_profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS products_seller_id_idx ON products(seller_id);

-- ============================================================
-- 5. Add seller earnings tracking to order_items
-- ============================================================

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS seller_id        UUID REFERENCES seller_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS commission_rate  NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS platform_fee     NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS seller_earnings  NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS payout_id        UUID REFERENCES seller_payouts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payout_status    TEXT DEFAULT 'pending' CHECK (payout_status IN ('pending','processing','paid'));

CREATE INDEX IF NOT EXISTS order_items_seller_id_idx ON order_items(seller_id);
CREATE INDEX IF NOT EXISTS order_items_payout_status_idx ON order_items(payout_status);

-- ============================================================
-- 6. RLS Policies for seller tables
-- ============================================================

ALTER TABLE seller_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_payouts ENABLE ROW LEVEL SECURITY;

-- seller_profiles: anyone can read approved sellers (for public storefront)
CREATE POLICY "Public can view approved sellers"
  ON seller_profiles FOR SELECT
  USING (status = 'approved');

-- seller can read/update their own profile
CREATE POLICY "Sellers can view own profile"
  ON seller_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Sellers can update own profile"
  ON seller_profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert their own seller profile"
  ON seller_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- seller_payouts: sellers see own payouts, admins see all
CREATE POLICY "Sellers can view own payouts"
  ON seller_payouts FOR SELECT
  USING (
    seller_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================
-- 7. Updated_at trigger (reuse pattern from existing tables)
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER seller_profiles_updated_at
  BEFORE UPDATE ON seller_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER seller_payouts_updated_at
  BEFORE UPDATE ON seller_payouts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- 8. Helper function: calculate and credit seller earnings
--    Called after an order item is fulfilled / order completed
-- ============================================================

CREATE OR REPLACE FUNCTION credit_seller_earnings(p_order_item_id UUID)
RETURNS VOID AS $$
DECLARE
  v_item RECORD;
  v_commission NUMERIC(5,2);
  v_fee NUMERIC(10,2);
  v_earnings NUMERIC(10,2);
BEGIN
  SELECT oi.*, sp.commission_rate
  INTO v_item
  FROM order_items oi
  JOIN seller_profiles sp ON sp.id = oi.seller_id
  WHERE oi.id = p_order_item_id;

  IF v_item IS NULL OR v_item.seller_id IS NULL THEN
    RETURN;
  END IF;

  v_commission := COALESCE(v_item.commission_rate, 10.00);
  v_fee        := ROUND((v_item.total_price * v_commission / 100)::NUMERIC, 2);
  v_earnings   := v_item.total_price - v_fee;

  UPDATE order_items
  SET commission_rate  = v_commission,
      platform_fee     = v_fee,
      seller_earnings  = v_earnings,
      payout_status    = 'pending'
  WHERE id = p_order_item_id;

  UPDATE seller_profiles
  SET pending_balance = pending_balance + v_earnings,
      total_sales     = total_sales + v_item.total_price
  WHERE id = v_item.seller_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
