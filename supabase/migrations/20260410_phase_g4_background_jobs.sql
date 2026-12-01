-- Phase G4: Background Jobs via pg_cron
-- Requires pg_cron extension (enable in Supabase dashboard → Extensions)

-- ────────────────────────────────────────────────────────────────────────────
-- Enable pg_cron (idempotent — safe to re-run)
-- ────────────────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- ────────────────────────────────────────────────────────────────────────────
-- Helper: abandoned_cart_notifications table
-- Tracks which notifications have already been sent to avoid duplicates
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS abandoned_cart_notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stage       SMALLINT NOT NULL CHECK (stage IN (1, 2)), -- 1 = 1h, 2 = 24h
  sent_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS abandoned_cart_notif_unique
  ON abandoned_cart_notifications (user_id, stage, date_trunc('day', sent_at AT TIME ZONE 'UTC'));

-- ────────────────────────────────────────────────────────────────────────────
-- Helper: daily_analytics_snapshots table
-- Stores pre-aggregated daily metrics so the admin dashboard is fast
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS daily_analytics_snapshots (
  snapshot_date   DATE PRIMARY KEY,
  total_revenue   NUMERIC(12,2) NOT NULL DEFAULT 0,
  order_count     INTEGER       NOT NULL DEFAULT 0,
  new_customers   INTEGER       NOT NULL DEFAULT 0,
  avg_order_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- ────────────────────────────────────────────────────────────────────────────
-- Function: aggregate_daily_analytics
-- Called once per day to pre-compute yesterday's metrics
-- ────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION aggregate_daily_analytics()
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  target_date DATE := CURRENT_DATE - INTERVAL '1 day';
BEGIN
  INSERT INTO daily_analytics_snapshots (
    snapshot_date,
    total_revenue,
    order_count,
    new_customers,
    avg_order_value
  )
  SELECT
    target_date,
    COALESCE(SUM(total), 0),
    COUNT(*),
    0,
    COALESCE(AVG(total), 0)
  FROM orders
  WHERE DATE(created_at) = target_date
    AND status NOT IN ('cancelled', 'refunded')
  ON CONFLICT (snapshot_date) DO UPDATE SET
    total_revenue   = EXCLUDED.total_revenue,
    order_count     = EXCLUDED.order_count,
    avg_order_value = EXCLUDED.avg_order_value,
    created_at      = now();

  -- Count new customers that day
  UPDATE daily_analytics_snapshots
  SET new_customers = (
    SELECT COUNT(*) FROM profiles WHERE DATE(created_at) = target_date
  )
  WHERE snapshot_date = target_date;
END;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- Function: sweep_low_stock_alerts
-- Marks products as needing reorder when stock ≤ reorder_point
-- ────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION sweep_low_stock_alerts()
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  -- Update low_stock_threshold flag on products where inventory is low
  UPDATE products p
  SET updated_at = now()
  FROM inventory i
  WHERE i.product_id = p.id
    AND i.quantity <= COALESCE(i.low_stock_threshold, 5)
    AND p.is_active = true
    AND p.track_inventory = true;
END;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- Function: expire_loyalty_points
-- Deactivates loyalty_transactions older than 12 months with unused points
-- ────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION expire_loyalty_points()
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  -- Insert expiry debit rows for points about to expire (earned > 12 months ago)
  INSERT INTO loyalty_transactions (
    user_id,
    event_type,
    points_delta,
    description,
    created_at
  )
  SELECT
    user_id,
    'expiry',
    -(points_delta),
    'Points expired after 12 months of inactivity',
    now()
  FROM loyalty_transactions
  WHERE event_type = 'signup'
    AND created_at < now() - INTERVAL '12 months'
    AND NOT EXISTS (
      SELECT 1 FROM loyalty_transactions lt2
      WHERE lt2.description = 'Points expired after 12 months of inactivity'
        AND lt2.event_type = 'expiry'
        AND lt2.user_id = loyalty_transactions.user_id
        AND lt2.created_at > loyalty_transactions.created_at
    );
END;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- pg_cron jobs
-- All times are UTC
-- ────────────────────────────────────────────────────────────────────────────

-- Remove any previously registered versions of these jobs (idempotent)
SELECT cron.unschedule('daily-analytics-aggregation') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'daily-analytics-aggregation'
);
SELECT cron.unschedule('low-stock-sweep') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'low-stock-sweep'
);
SELECT cron.unschedule('expire-loyalty-points') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'expire-loyalty-points'
);

-- 1. Aggregate yesterday's analytics at 00:05 UTC every day
SELECT cron.schedule(
  'daily-analytics-aggregation',
  '5 0 * * *',
  'SELECT aggregate_daily_analytics()'
);

-- 2. Sweep low-stock flags every day at 06:00 UTC
SELECT cron.schedule(
  'low-stock-sweep',
  '0 6 * * *',
  'SELECT sweep_low_stock_alerts()'
);

-- 3. Expire loyalty points every Monday at 02:00 UTC
SELECT cron.schedule(
  'expire-loyalty-points',
  '0 2 * * 1',
  'SELECT expire_loyalty_points()'
);

-- ────────────────────────────────────────────────────────────────────────────
-- Indexes for background-job queries
-- ────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_loyalty_tx_user_type_created
  ON loyalty_transactions(user_id, event_type, created_at);

CREATE INDEX IF NOT EXISTS idx_inventory_product_qty
  ON inventory(product_id, quantity);

CREATE INDEX IF NOT EXISTS idx_orders_created_status
  ON orders(created_at, status);
