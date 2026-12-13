-- Sample seed data for Smart Subscription & Recurring Payment Manager
-- Uses relative dates so reminders and monthly reports remain realistic on any date.

INSERT INTO subscriptions (
  name,
  provider,
  category,
  amount,
  currency,
  billing_cycle,
  renewal_date,
  reminder_days,
  status,
  auto_renew,
  payment_method,
  notes,
  last_renewed_at
)
VALUES
  (
    'Netflix 4K Ultra',
    'Netflix Inc.',
    'OTT',
    22.99,
    'USD',
    'monthly',
    CURRENT_DATE + INTERVAL '2 days',
    7,
    'active',
    TRUE,
    'Visa •••• 4242',
    'Family 4-screen plan',
    CURRENT_DATE - INTERVAL '28 days'
  ),
  (
    'Spotify Duo',
    'Spotify AB',
    'OTT',
    14.99,
    'USD',
    'monthly',
    CURRENT_DATE + INTERVAL '9 days',
    5,
    'active',
    TRUE,
    'Visa •••• 4242',
    'Music & podcasts streaming',
    CURRENT_DATE - INTERVAL '21 days'
  ),
  (
    'Unlimited 5G Plan',
    'T-Mobile / Jio',
    'Mobile Recharge',
    35.00,
    'USD',
    'monthly',
    CURRENT_DATE + INTERVAL '4 days',
    7,
    'active',
    TRUE,
    'Apple Pay',
    'Primary mobile data + unlimited calls',
    CURRENT_DATE - INTERVAL '26 days'
  ),
  (
    'Secondary SIM Data Pack',
    'AT&T Prepaid',
    'Mobile Recharge',
    45.00,
    'USD',
    'quarterly',
    CURRENT_DATE + INTERVAL '18 days',
    10,
    'active',
    FALSE,
    'Debit •••• 8810',
    'Travel backup SIM recharge',
    CURRENT_DATE - INTERVAL '72 days'
  ),
  (
    'Equinox / Gold Gym Membership',
    'Gold Fitness Club',
    'Gym',
    65.00,
    'USD',
    'monthly',
    CURRENT_DATE,
    7,
    'active',
    TRUE,
    'Bank Autopay',
    'Includes sauna and group classes',
    CURRENT_DATE - INTERVAL '1 month'
  ),
  (
    'GitHub Copilot Pro',
    'GitHub',
    'Software',
    10.00,
    'USD',
    'monthly',
    CURRENT_DATE + INTERVAL '6 days',
    7,
    'active',
    TRUE,
    'Mastercard •••• 1190',
    'AI coding assistant',
    CURRENT_DATE - INTERVAL '24 days'
  ),
  (
    'JetBrains All Products',
    'JetBrains',
    'Software',
    179.00,
    'USD',
    'yearly',
    CURRENT_DATE + INTERVAL '42 days',
    14,
    'active',
    TRUE,
    'Visa •••• 4242',
    'Annual IDE suite renewal',
    CURRENT_DATE - INTERVAL '323 days'
  ),
  (
    'Cloud Storage 2TB',
    'Google One',
    'Software',
    9.99,
    'USD',
    'monthly',
    CURRENT_DATE - INTERVAL '1 day',
    5,
    'active',
    FALSE,
    'Google Pay',
    'Backup & photo archive (check card update)',
    CURRENT_DATE - INTERVAL '31 days'
  ),
  (
    'Prime Membership',
    'Amazon',
    'Others',
    139.00,
    'USD',
    'yearly',
    CURRENT_DATE + INTERVAL '25 days',
    14,
    'active',
    TRUE,
    'Visa •••• 4242',
    'Fast shipping & Prime benefits',
    CURRENT_DATE - INTERVAL '340 days'
  ),
  (
    'Meditation & Sleep App',
    'Headspace',
    'Others',
    12.99,
    'USD',
    'monthly',
    CURRENT_DATE + INTERVAL '15 days',
    7,
    'paused',
    FALSE,
    'PayPal',
    'Paused during travel month',
    CURRENT_DATE - INTERVAL '45 days'
  );

-- Seed historical payments across the past 5 months for monthly spending reports
INSERT INTO payment_history (subscription_id, amount, currency, paid_on, billing_cycle, notes)
SELECT id, amount, currency, (CURRENT_DATE - INTERVAL '4 months')::date, billing_cycle, 'Historical billing cycle'
FROM subscriptions WHERE billing_cycle = 'monthly' AND status = 'active';

INSERT INTO payment_history (subscription_id, amount, currency, paid_on, billing_cycle, notes)
SELECT id, amount, currency, (CURRENT_DATE - INTERVAL '3 months')::date, billing_cycle, 'Historical billing cycle'
FROM subscriptions WHERE billing_cycle = 'monthly' AND status = 'active';

INSERT INTO payment_history (subscription_id, amount, currency, paid_on, billing_cycle, notes)
SELECT id, amount, currency, (CURRENT_DATE - INTERVAL '2 months')::date, billing_cycle, 'Historical billing cycle'
FROM subscriptions WHERE billing_cycle IN ('monthly', 'quarterly') AND status = 'active';

INSERT INTO payment_history (subscription_id, amount, currency, paid_on, billing_cycle, notes)
SELECT id, amount, currency, (CURRENT_DATE - INTERVAL '1 month')::date, billing_cycle, 'Previous renewal payment'
FROM subscriptions WHERE billing_cycle = 'monthly' AND status = 'active';

INSERT INTO payment_history (subscription_id, amount, currency, paid_on, billing_cycle, notes)
SELECT id, amount, currency, (CURRENT_DATE - INTERVAL '1 month')::date, billing_cycle, 'Annual renewal'
FROM subscriptions WHERE name = 'JetBrains All Products';
