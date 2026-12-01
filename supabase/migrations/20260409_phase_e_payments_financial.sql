-- Phase E: Payments & Financial
-- Run after the earlier Phase A-D migrations

-- ============================================================
-- Compatibility columns used by the current app code
-- ============================================================

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS preferred_currency TEXT DEFAULT 'USD';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS is_subscription BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS subscription_plans JSONB DEFAULT '[]'::jsonb;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS session_id TEXT,
  ADD COLUMN IF NOT EXISTS shipping_address JSONB,
  ADD COLUMN IF NOT EXISTS billing_address JSONB,
  ADD COLUMN IF NOT EXISTS shipping_method_id TEXT,
  ADD COLUMN IF NOT EXISTS shipping_amount NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS payment_gateway TEXT,
  ADD COLUMN IF NOT EXISTS customer_notes TEXT,
  ADD COLUMN IF NOT EXISTS base_currency TEXT DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS display_currency TEXT DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC(18,8) DEFAULT 1,
  ADD COLUMN IF NOT EXISTS display_subtotal NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS display_shipping_amount NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS display_tax_amount NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS display_discount_amount NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS display_total_amount NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS b2b_company_name TEXT,
  ADD COLUMN IF NOT EXISTS b2b_tax_id TEXT,
  ADD COLUMN IF NOT EXISTS vat_number TEXT,
  ADD COLUMN IF NOT EXISTS gst_number TEXT,
  ADD COLUMN IF NOT EXISTS subscription_metadata JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS invoice_number TEXT,
  ADD COLUMN IF NOT EXISTS invoice_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS receipt_sent_at TIMESTAMPTZ;

UPDATE orders
SET
  total_amount            = COALESCE(total_amount, total),
  shipping_amount         = COALESCE(shipping_amount, shipping_total, 0),
  tax_amount              = COALESCE(tax_amount, tax_total, 0),
  discount_amount         = COALESCE(discount_amount, discount_total, 0),
  base_currency           = COALESCE(base_currency, 'USD'),
  display_currency        = COALESCE(display_currency, 'USD'),
  exchange_rate           = COALESCE(exchange_rate, 1),
  display_subtotal        = COALESCE(display_subtotal, subtotal),
  display_shipping_amount = COALESCE(display_shipping_amount, shipping_amount, shipping_total, 0),
  display_tax_amount      = COALESCE(display_tax_amount, tax_amount, tax_total, 0),
  display_discount_amount = COALESCE(display_discount_amount, discount_amount, discount_total, 0),
  display_total_amount    = COALESCE(display_total_amount, total_amount, total),
  customer_notes          = COALESCE(customer_notes, admin_notes),
  shipping_address        = COALESCE(
    shipping_address,
    jsonb_strip_nulls(
      jsonb_build_object(
        'addressLine1', shipping_address_line1,
        'addressLine2', shipping_address_line2,
        'city', shipping_city,
        'state', shipping_state,
        'postalCode', shipping_zip,
        'country', shipping_country
      )
    )
  ),
  billing_address         = COALESCE(
    billing_address,
    jsonb_strip_nulls(
      jsonb_build_object(
        'addressLine1', billing_address_line1,
        'addressLine2', billing_address_line2,
        'city', billing_city,
        'state', billing_state,
        'postalCode', billing_zip,
        'country', billing_country
      )
    )
  );

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS subtotal NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS product_name TEXT,
  ADD COLUMN IF NOT EXISTS variant_title TEXT,
  ADD COLUMN IF NOT EXISTS sku TEXT;

UPDATE order_items
SET
  subtotal      = COALESCE(subtotal, total_price, unit_price * quantity),
  total_price    = COALESCE(total_price, subtotal, unit_price * quantity),
  product_name   = COALESCE(product_name, 'Product'),
  variant_title  = COALESCE(variant_title, ''),
  discount_amount = COALESCE(discount_amount, 0),
  tax_amount      = COALESCE(tax_amount, 0);

ALTER TABLE payment_transactions
  ADD COLUMN IF NOT EXISTS gateway_transaction_id TEXT,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

UPDATE payment_transactions
SET
  gateway_transaction_id = COALESCE(gateway_transaction_id, transaction_id),
  metadata               = COALESCE(metadata, gateway_response::jsonb, '{}'::jsonb);

CREATE UNIQUE INDEX IF NOT EXISTS payment_transactions_gateway_transaction_id_idx
  ON payment_transactions(gateway_transaction_id)
  WHERE gateway_transaction_id IS NOT NULL;

-- ============================================================
-- E1. Subscriptions
-- ============================================================

CREATE TABLE IF NOT EXISTS subscriptions (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id             UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  order_id               UUID REFERENCES orders(id) ON DELETE SET NULL,
  plan                   TEXT NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'pending'
                         CHECK (status IN ('pending','active','paused','cancelled','past_due','incomplete')),
  stripe_customer_id     TEXT,
  stripe_subscription_id TEXT UNIQUE,
  stripe_price_id        TEXT,
  price_amount           NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency               TEXT NOT NULL DEFAULT 'USD',
  next_billing_date      TIMESTAMPTZ,
  last_billing_date      TIMESTAMPTZ,
  cancel_at_period_end   BOOLEAN DEFAULT false,
  plan_snapshot          JSONB DEFAULT '{}'::jsonb,
  metadata               JSONB DEFAULT '{}'::jsonb,
  paused_at              TIMESTAMPTZ,
  cancelled_at           TIMESTAMPTZ,
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS subscriptions_user_id_idx ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS subscriptions_product_id_idx ON subscriptions(product_id);
CREATE INDEX IF NOT EXISTS subscriptions_status_idx ON subscriptions(status);

CREATE TABLE IF NOT EXISTS subscription_billing_history (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id     UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  order_id            UUID REFERENCES orders(id) ON DELETE SET NULL,
  invoice_document_id UUID,
  amount              NUMERIC(12,2) NOT NULL,
  currency            TEXT NOT NULL DEFAULT 'USD',
  status              TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending','paid','failed','refunded')),
  billing_reason      TEXT DEFAULT 'recurring',
  gateway_reference   TEXT,
  period_start        TIMESTAMPTZ,
  period_end          TIMESTAMPTZ,
  billed_at           TIMESTAMPTZ DEFAULT NOW(),
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS subscription_billing_history_subscription_id_idx
  ON subscription_billing_history(subscription_id);

-- ============================================================
-- E2. Multi-currency
-- ============================================================

CREATE TABLE IF NOT EXISTS exchange_rates (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_currency  TEXT NOT NULL DEFAULT 'USD',
  quote_currency TEXT NOT NULL,
  rate           NUMERIC(18,8) NOT NULL,
  source         TEXT DEFAULT 'fallback',
  fetched_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(base_currency, quote_currency)
);

CREATE INDEX IF NOT EXISTS exchange_rates_fetched_at_idx ON exchange_rates(fetched_at DESC);

INSERT INTO exchange_rates (base_currency, quote_currency, rate, source)
VALUES
  ('USD', 'USD', 1.00000000, 'seed'),
  ('USD', 'EUR', 0.92000000, 'seed'),
  ('USD', 'GBP', 0.79000000, 'seed'),
  ('USD', 'CAD', 1.35000000, 'seed'),
  ('USD', 'AUD', 1.53000000, 'seed'),
  ('USD', 'INR', 83.10000000, 'seed'),
  ('USD', 'BDT', 109.50000000, 'seed')
ON CONFLICT (base_currency, quote_currency) DO NOTHING;

-- ============================================================
-- E4. Invoices
-- ============================================================

CREATE TABLE IF NOT EXISTS invoice_documents (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id          UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  invoice_number    TEXT NOT NULL UNIQUE,
  order_currency    TEXT NOT NULL DEFAULT 'USD',
  exchange_rate     NUMERIC(18,8) DEFAULT 1,
  subtotal_amount   NUMERIC(12,2) NOT NULL DEFAULT 0,
  shipping_amount   NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax_amount        NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_amount   NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount      NUMERIC(12,2) NOT NULL DEFAULT 0,
  company_name      TEXT,
  tax_id            TEXT,
  vat_number        TEXT,
  gst_number        TEXT,
  customer_snapshot JSONB DEFAULT '{}'::jsonb,
  metadata          JSONB DEFAULT '{}'::jsonb,
  generated_at      TIMESTAMPTZ DEFAULT NOW(),
  emailed_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS invoice_documents_generated_at_idx ON invoice_documents(generated_at DESC);

ALTER TABLE subscription_billing_history
  ADD CONSTRAINT subscription_billing_history_invoice_document_id_fkey
  FOREIGN KEY (invoice_document_id) REFERENCES invoice_documents(id) ON DELETE SET NULL;

-- ============================================================
-- RLS
-- ============================================================

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_billing_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own subscriptions" ON subscriptions;
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Users can update own subscriptions" ON subscriptions;
CREATE POLICY "Users can update own subscriptions"
  ON subscriptions FOR UPDATE
  USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "System can insert subscriptions" ON subscriptions;
CREATE POLICY "System can insert subscriptions"
  ON subscriptions FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    OR auth.role() = 'service_role'
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Users can view own billing history" ON subscription_billing_history;
CREATE POLICY "Users can view own billing history"
  ON subscription_billing_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM subscriptions s
      WHERE s.id = subscription_id
        AND (
          s.user_id = auth.uid()
          OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
        )
    )
  );

DROP POLICY IF EXISTS "Public can read exchange rates" ON exchange_rates;
CREATE POLICY "Public can read exchange rates"
  ON exchange_rates FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage exchange rates" ON exchange_rates;
CREATE POLICY "Admins can manage exchange rates"
  ON exchange_rates FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "Users can view own invoices" ON invoice_documents;
CREATE POLICY "Users can view own invoices"
  ON invoice_documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = order_id
        AND (
          o.user_id = auth.uid()
          OR o.customer_id = auth.uid()
          OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
        )
    )
  );

DROP POLICY IF EXISTS "System can manage invoices" ON invoice_documents;
CREATE POLICY "System can manage invoices"
  ON invoice_documents FOR ALL
  USING (
    auth.role() = 'service_role'
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    auth.role() = 'service_role'
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- updated_at triggers
-- ============================================================

DROP TRIGGER IF EXISTS subscriptions_updated_at ON subscriptions;
CREATE TRIGGER subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS invoice_documents_updated_at ON invoice_documents;
CREATE TRIGGER invoice_documents_updated_at
  BEFORE UPDATE ON invoice_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
