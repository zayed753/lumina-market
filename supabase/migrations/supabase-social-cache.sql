-- Social Feed Cache Table
-- Stores cached Instagram and Facebook feeds to avoid rate limits

CREATE TABLE IF NOT EXISTS social_feed_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  platform TEXT NOT NULL UNIQUE CHECK (platform IN ('instagram', 'facebook', 'twitter')),
  data JSONB NOT NULL DEFAULT '[]'::jsonb,
  cached_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_social_feed_cache_platform ON social_feed_cache(platform);
CREATE INDEX IF NOT EXISTS idx_social_feed_cache_expires ON social_feed_cache(expires_at);

-- Auto-update timestamp trigger
CREATE OR REPLACE FUNCTION update_social_feed_cache_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER social_feed_cache_updated
  BEFORE UPDATE ON social_feed_cache
  FOR EACH ROW
  EXECUTE FUNCTION update_social_feed_cache_timestamp();

-- Note: Run this SQL in your Supabase SQL editor to create the table
