-- Phase I: Account & Security
-- I1: 2FA backup codes, I3: notification preferences, soft-delete, GDPR consent

-- ─── Backup Codes (for TOTP 2FA recovery) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS backup_codes (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code_hash   TEXT NOT NULL,         -- bcrypt / sha256 hash of the 8-char code
  used        BOOLEAN NOT NULL DEFAULT false,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_backup_codes_user ON backup_codes(user_id);

-- RLS
ALTER TABLE backup_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own backup codes"
  ON backup_codes FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── Notification Preferences ──────────────────────────────────────────────
-- Add column to profiles (safe IF NOT EXISTS check)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'notification_preferences'
  ) THEN
    ALTER TABLE profiles
      ADD COLUMN notification_preferences JSONB NOT NULL DEFAULT '{
        "email_orders": true,
        "email_promotions": true,
        "email_reviews": true,
        "email_loyalty": true,
        "email_support": true,
        "push_orders": false,
        "push_promotions": false,
        "sms_orders": false,
        "sms_promotions": false
      }'::JSONB;
  END IF;
END $$;

-- ─── Soft-delete / GDPR ────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'deleted_at'
  ) THEN
    ALTER TABLE profiles ADD COLUMN deleted_at TIMESTAMPTZ;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'gdpr_consent_at'
  ) THEN
    ALTER TABLE profiles ADD COLUMN gdpr_consent_at TIMESTAMPTZ;
  END IF;
END $$;

-- ─── Cookie Consent Log ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cookie_consents (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  session_id    TEXT,                -- for anonymous visitors
  essential     BOOLEAN NOT NULL DEFAULT true,
  analytics     BOOLEAN NOT NULL DEFAULT false,
  marketing     BOOLEAN NOT NULL DEFAULT false,
  consented_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_hash       TEXT                 -- hashed IP for compliance audit trail
);

CREATE INDEX IF NOT EXISTS idx_cookie_consents_user ON cookie_consents(user_id);

ALTER TABLE cookie_consents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own consents"
  ON cookie_consents FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Anyone can insert consent"
  ON cookie_consents FOR INSERT
  WITH CHECK (true);
