-- Phase B5, B6, B7, C4, C6: Missing Phases
-- Run this in Supabase SQL Editor

-- ============================================================
-- B5. Flash Sales & Advanced Promotions
-- ============================================================

CREATE TABLE IF NOT EXISTS flash_sales (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  description   TEXT,
  discount_type TEXT NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage','fixed')),
  discount_value NUMERIC(10,2) NOT NULL,
  starts_at     TIMESTAMPTZ NOT NULL,
  ends_at       TIMESTAMPTZ NOT NULL,
  is_active     BOOLEAN DEFAULT true,
  product_ids   UUID[] DEFAULT '{}',    -- empty = applies to all products
  category_ids  UUID[] DEFAULT '{}',
  max_uses      INTEGER,
  uses_count    INTEGER DEFAULT 0,
  created_by    UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT flash_sale_dates CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS flash_sales_active_idx ON flash_sales(is_active, starts_at, ends_at);

ALTER TABLE flash_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view active flash sales"
  ON flash_sales FOR SELECT USING (is_active = true AND NOW() BETWEEN starts_at AND ends_at);
CREATE POLICY "Admins manage flash sales"
  ON flash_sales FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Extend coupons table with missing B5 fields
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='coupons' AND column_name='type') THEN
    ALTER TABLE coupons ADD COLUMN type TEXT NOT NULL DEFAULT 'percentage'
      CHECK (type IN ('percentage','fixed','free_shipping','bogo'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='coupons' AND column_name='eligible_product_ids') THEN
    ALTER TABLE coupons ADD COLUMN eligible_product_ids UUID[] DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='coupons' AND column_name='eligible_category_ids') THEN
    ALTER TABLE coupons ADD COLUMN eligible_category_ids UUID[] DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='coupons' AND column_name='stackable') THEN
    ALTER TABLE coupons ADD COLUMN stackable BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='coupons' AND column_name='new_customers_only') THEN
    ALTER TABLE coupons ADD COLUMN new_customers_only BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='coupons' AND column_name='per_user_limit') THEN
    ALTER TABLE coupons ADD COLUMN per_user_limit INTEGER DEFAULT 1;
  END IF;
END $$;

-- ============================================================
-- B6. Product Q&A
-- ============================================================

CREATE TABLE IF NOT EXISTS product_questions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  question      TEXT NOT NULL,
  answer        TEXT,
  answered_by   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  answered_at   TIMESTAMPTZ,
  is_public     BOOLEAN DEFAULT false,   -- approved by admin/seller
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS product_questions_product_idx ON product_questions(product_id, is_public);
CREATE INDEX IF NOT EXISTS product_questions_user_idx ON product_questions(user_id);

ALTER TABLE product_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view public questions"
  ON product_questions FOR SELECT USING (is_public = true);
CREATE POLICY "Users can view own questions"
  ON product_questions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Authenticated users can ask questions"
  ON product_questions FOR INSERT
  WITH CHECK (auth.uid() = user_id AND auth.uid() IS NOT NULL);
CREATE POLICY "Admins and sellers can answer questions"
  ON product_questions FOR UPDATE
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','seller')));

-- ============================================================
-- B7. Recently Viewed (persisted for logged-in users)
-- ============================================================

CREATE TABLE IF NOT EXISTS recently_viewed (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  viewed_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS recently_viewed_user_idx ON recently_viewed(user_id, viewed_at DESC);

ALTER TABLE recently_viewed ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own viewed history"
  ON recently_viewed FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- C4. Order Tracking — add tracking fields to orders
-- ============================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='carrier') THEN
    ALTER TABLE orders ADD COLUMN carrier TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='tracking_number') THEN
    ALTER TABLE orders ADD COLUMN tracking_number TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='tracking_url') THEN
    ALTER TABLE orders ADD COLUMN tracking_url TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='estimated_delivery') THEN
    ALTER TABLE orders ADD COLUMN estimated_delivery DATE;
  END IF;
END $$;

-- Tracking events log
CREATE TABLE IF NOT EXISTS order_tracking_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status      TEXT NOT NULL,
  location    TEXT,
  description TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS order_tracking_order_idx ON order_tracking_events(order_id, occurred_at DESC);

ALTER TABLE order_tracking_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view tracking events via order"
  ON order_tracking_events FOR SELECT USING (true);  -- public tracking page
CREATE POLICY "Admins can manage tracking"
  ON order_tracking_events FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ============================================================
-- C6. Gift Cards & Store Credit
-- ============================================================

CREATE TABLE IF NOT EXISTS gift_cards (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT UNIQUE NOT NULL,
  amount      NUMERIC(10,2) NOT NULL,
  balance     NUMERIC(10,2) NOT NULL,
  issued_to   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  issued_by   UUID REFERENCES profiles(id) ON DELETE SET NULL,  -- admin who created it
  redeemed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  expires_at  TIMESTAMPTZ,
  is_active   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS gift_cards_code_idx ON gift_cards(code);
CREATE INDEX IF NOT EXISTS gift_cards_issued_to_idx ON gift_cards(issued_to);

ALTER TABLE gift_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own gift cards"
  ON gift_cards FOR SELECT USING (auth.uid() = issued_to OR auth.uid() = redeemed_by);
CREATE POLICY "Admins manage gift cards"
  ON gift_cards FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE TABLE IF NOT EXISTS store_credits (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  balance     NUMERIC(10,2) NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE TABLE IF NOT EXISTS store_credit_transactions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount      NUMERIC(10,2) NOT NULL,   -- positive = credit, negative = debit
  reason      TEXT NOT NULL,            -- 'return_refund', 'referral', 'manual', 'order_payment'
  order_id    UUID REFERENCES orders(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS store_credits_user_idx ON store_credits(user_id);
CREATE INDEX IF NOT EXISTS store_credit_tx_user_idx ON store_credit_transactions(user_id, created_at DESC);

ALTER TABLE store_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_credit_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own store credit"
  ON store_credits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users view own credit transactions"
  ON store_credit_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can manage store credits"
  ON store_credits FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin')))
  WITH CHECK (true);
CREATE POLICY "System can insert credit transactions"
  ON store_credit_transactions FOR INSERT WITH CHECK (true);
