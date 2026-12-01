-- Phase B & C: Customer Engagement + Operations
-- Run this in Supabase SQL Editor after the Phase A migration

-- ============================================================
-- B1. Product Reviews & Ratings
-- NOTE: The original schema has a reviews table with customer_id,
--       is_approved, and comment fields. We drop it and recreate
--       with the improved schema (user_id, status, body, etc.)
-- ============================================================

-- Drop old RLS policies on reviews (they reference old column names)
DROP POLICY IF EXISTS "Approved reviews viewable by everyone" ON reviews;
DROP POLICY IF EXISTS "Users can create reviews"              ON reviews;
DROP POLICY IF EXISTS "Users can update own reviews"          ON reviews;

-- Drop old table (CASCADE removes triggers and indexes automatically)
DROP TABLE IF EXISTS reviews CASCADE;

CREATE TABLE reviews (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id        UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  seller_id         UUID REFERENCES seller_profiles(id) ON DELETE SET NULL,
  rating            SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title             TEXT,
  body              TEXT,
  images            TEXT[] DEFAULT '{}',
  verified_purchase BOOLEAN DEFAULT false,
  status            TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending','approved','hidden')),
  seller_response   TEXT,
  seller_response_at TIMESTAMPTZ,
  helpful_count     INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, user_id)  -- one review per product per user
);

CREATE INDEX IF NOT EXISTS reviews_product_id_idx ON reviews(product_id);
CREATE INDEX IF NOT EXISTS reviews_user_id_idx ON reviews(user_id);
CREATE INDEX IF NOT EXISTS reviews_seller_id_idx ON reviews(seller_id);
CREATE INDEX IF NOT EXISTS reviews_status_idx ON reviews(status);

-- Materialized average rating on products (updated via trigger)
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS review_count   INTEGER DEFAULT 0;

-- Trigger: update product average rating when review is added/updated/deleted
CREATE OR REPLACE FUNCTION update_product_rating()
RETURNS TRIGGER AS $$
DECLARE
  v_product_id UUID;
  v_avg NUMERIC(3,2);
  v_count INTEGER;
BEGIN
  v_product_id := COALESCE(NEW.product_id, OLD.product_id);

  SELECT
    ROUND(AVG(rating)::NUMERIC, 2),
    COUNT(*)
  INTO v_avg, v_count
  FROM reviews
  WHERE product_id = v_product_id
    AND status = 'approved';

  UPDATE products
  SET average_rating = COALESCE(v_avg, 0),
      review_count   = COALESCE(v_count, 0)
  WHERE id = v_product_id;

  -- Update seller profile rating if review has a seller
  IF v_product_id IS NOT NULL THEN
    UPDATE seller_profiles sp
    SET rating       = (
          SELECT ROUND(AVG(r.rating)::NUMERIC, 2)
          FROM reviews r
          JOIN products p ON p.id = r.product_id
          WHERE p.seller_id = sp.id AND r.status = 'approved'
        ),
        review_count = (
          SELECT COUNT(*)
          FROM reviews r
          JOIN products p ON p.id = r.product_id
          WHERE p.seller_id = sp.id AND r.status = 'approved'
        )
    WHERE sp.id IN (SELECT seller_id FROM products WHERE id = v_product_id);
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER reviews_update_product_rating
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_product_rating();

-- RLS for reviews
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view approved reviews"
  ON reviews FOR SELECT
  USING (status = 'approved');

CREATE POLICY "Users can view own reviews"
  ON reviews FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own review"
  ON reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own review"
  ON reviews FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- B2. Wishlist
-- ============================================================

CREATE TABLE IF NOT EXISTS wishlists (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  added_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS wishlists_user_id_idx ON wishlists(user_id);

ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own wishlist"
  ON wishlists FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- C1. Returns & Refunds
-- ============================================================

CREATE TABLE IF NOT EXISTS returns (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id             UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id              UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  items                JSONB NOT NULL DEFAULT '[]', -- [{order_item_id, quantity, reason}]
  reason               TEXT NOT NULL,
  status               TEXT NOT NULL DEFAULT 'requested'
                       CHECK (status IN ('requested','approved','rejected','received','refunded','closed')),
  notes                TEXT,                        -- admin/seller notes
  return_tracking_num  TEXT,
  refund_amount        NUMERIC(10,2),
  refund_id            TEXT,                        -- Stripe/PayPal refund ID
  refunded_at          TIMESTAMPTZ,
  resolved_by          UUID REFERENCES profiles(id),
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS returns_order_id_idx ON returns(order_id);
CREATE INDEX IF NOT EXISTS returns_user_id_idx ON returns(user_id);
CREATE INDEX IF NOT EXISTS returns_status_idx ON returns(status);

ALTER TABLE returns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own returns"
  ON returns FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create return requests"
  ON returns FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all returns"
  ON returns FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- C5. Address Book
-- ============================================================

CREATE TABLE IF NOT EXISTS user_addresses (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  label          TEXT DEFAULT 'Home',       -- Home, Work, Other
  full_name      TEXT NOT NULL,
  phone          TEXT,
  address_line1  TEXT NOT NULL,
  address_line2  TEXT,
  city           TEXT NOT NULL,
  state          TEXT NOT NULL,
  postal_code    TEXT NOT NULL,
  country        TEXT NOT NULL DEFAULT 'US',
  is_default     BOOLEAN DEFAULT false,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_addresses_user_id_idx ON user_addresses(user_id);

ALTER TABLE user_addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own addresses"
  ON user_addresses FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Ensure only one default address per user
CREATE OR REPLACE FUNCTION ensure_single_default_address()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_default THEN
    UPDATE user_addresses
    SET is_default = false
    WHERE user_id = NEW.user_id AND id <> NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER user_addresses_single_default
  BEFORE INSERT OR UPDATE ON user_addresses
  FOR EACH ROW EXECUTE FUNCTION ensure_single_default_address();

-- updated_at triggers
CREATE TRIGGER reviews_updated_at
  BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER returns_updated_at
  BEFORE UPDATE ON returns
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER user_addresses_updated_at
  BEFORE UPDATE ON user_addresses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
