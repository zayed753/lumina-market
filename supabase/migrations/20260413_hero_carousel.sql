-- =====================================================
-- HERO CAROUSEL SLIDES
-- =====================================================
CREATE TABLE IF NOT EXISTS hero_slides (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  subtitle TEXT,
  cta_label TEXT,
  cta_url TEXT,
  bg_color TEXT DEFAULT '#e3e6e6',
  image_url TEXT,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE hero_slides ENABLE ROW LEVEL SECURITY;

-- Everyone can read active slides
CREATE POLICY "Hero slides viewable by everyone" ON hero_slides
  FOR SELECT USING (is_active = true);

-- Only admins can mutate slides
CREATE POLICY "Admins manage hero slides" ON hero_slides
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Seed with default slide so homepage doesn't break
INSERT INTO hero_slides (title, subtitle, cta_label, cta_url, bg_color, display_order)
VALUES
  ('Explore Mother''s Day deals', 'Find the perfect gift for Mom', 'Shop Now', '/products', 'linear-gradient(to right, #e8d5f5, #fce4ec, #fff3e0)', 1),
  ('New Arrivals This Season', 'Discover the latest trends', 'View All', '/products', 'linear-gradient(to right, #e3f2fd, #e8f5e9, #fff9c4)', 2),
  ('Best Sellers', 'Top-rated products loved by customers', 'Shop Best Sellers', '/products?sort=best_selling', 'linear-gradient(to right, #fce4ec, #f3e5f5, #e8eaf6)', 3)
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION update_hero_slides_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_hero_slides_updated_at ON hero_slides;
CREATE TRIGGER update_hero_slides_updated_at
  BEFORE UPDATE ON hero_slides
  FOR EACH ROW EXECUTE FUNCTION update_hero_slides_updated_at();
