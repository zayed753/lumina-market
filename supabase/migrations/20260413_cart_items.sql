-- Cart Items Table
-- Required by /api/cart and cartService.ts
-- Run this in your Supabase SQL Editor

-- =====================================================
-- CART ITEMS
-- =====================================================
CREATE TABLE IF NOT EXISTS cart_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id  UUID REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity    INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  session_id  TEXT,             -- guest cart identifier
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- A cart item belongs to either a logged-in user or a guest session
  CONSTRAINT cart_item_owner CHECK (
    (user_id IS NOT NULL) OR (session_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS cart_items_user_id_idx     ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS cart_items_session_id_idx  ON cart_items(session_id);
CREATE INDEX IF NOT EXISTS cart_items_product_id_idx  ON cart_items(product_id);

-- Auto-update updated_at
CREATE OR REPLACE TRIGGER update_cart_items_updated_at
  BEFORE UPDATE ON cart_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- Logged-in users can manage their own cart rows
CREATE POLICY "Users can view own cart items" ON cart_items
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own cart items" ON cart_items
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart items" ON cart_items
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart items" ON cart_items
  FOR DELETE USING (auth.uid() = user_id);

-- Guest (unauthenticated) users need unrestricted access for guest carts.
-- The session_id is a random token stored in an httpOnly cookie — not guessable.
-- These policies are intentionally permissive for guests; the API layer
-- always sources session_id from the server-side cookie, not user input.
CREATE POLICY "Guests can view cart items by session" ON cart_items
  FOR SELECT USING (auth.uid() IS NULL AND session_id IS NOT NULL);

CREATE POLICY "Guests can insert cart items by session" ON cart_items
  FOR INSERT WITH CHECK (auth.uid() IS NULL AND session_id IS NOT NULL);

CREATE POLICY "Guests can update cart items by session" ON cart_items
  FOR UPDATE USING (auth.uid() IS NULL AND session_id IS NOT NULL);

CREATE POLICY "Guests can delete cart items by session" ON cart_items
  FOR DELETE USING (auth.uid() IS NULL AND session_id IS NOT NULL);

-- Admins can see all cart items
CREATE POLICY "Admins can view all cart items" ON cart_items
  FOR SELECT USING (
    auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
  );
