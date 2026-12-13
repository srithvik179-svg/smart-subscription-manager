-- Database schema for Smart Subscription & Recurring Payment Manager

CREATE TABLE IF NOT EXISTS subscriptions (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  provider VARCHAR(120) NOT NULL DEFAULT '',
  category VARCHAR(40) NOT NULL CHECK (
    category IN ('OTT', 'Mobile Recharge', 'Gym', 'Software', 'Others')
  ),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'USD' CHECK (
    currency IN ('USD', 'INR', 'EUR', 'GBP')
  ),
  billing_cycle VARCHAR(20) NOT NULL CHECK (
    billing_cycle IN ('weekly', 'monthly', 'quarterly', 'yearly')
  ),
  renewal_date DATE NOT NULL,
  reminder_days INTEGER NOT NULL DEFAULT 7 CHECK (
    reminder_days >= 0 AND reminder_days <= 90
  ),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (
    status IN ('active', 'paused', 'cancelled')
  ),
  auto_renew BOOLEAN NOT NULL DEFAULT TRUE,
  payment_method VARCHAR(80) NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  last_renewed_at DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_history (
  id SERIAL PRIMARY KEY,
  subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  paid_on DATE NOT NULL,
  billing_cycle VARCHAR(20) NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_category ON subscriptions (category);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions (status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_renewal_date ON subscriptions (renewal_date);
CREATE INDEX IF NOT EXISTS idx_payment_history_subscription_id ON payment_history (subscription_id);
CREATE INDEX IF NOT EXISTS idx_payment_history_paid_on ON payment_history (paid_on);
