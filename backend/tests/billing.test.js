import { describe, expect, it } from 'vitest';
import {
  calculateMonthlyEquivalent,
  calculateNextRenewalDate,
  enrichSubscription,
  getDaysUntilRenewal,
  getReminderUrgency,
} from '../src/utils/billing.js';

describe('Billing & Renewal Utilities', () => {
  it('calculates monthly equivalents across all billing cycles', () => {
    expect(calculateMonthlyEquivalent(10, 'monthly')).toBe(10);
    expect(calculateMonthlyEquivalent(120, 'yearly')).toBe(10);
    expect(calculateMonthlyEquivalent(30, 'quarterly')).toBe(10);
    expect(calculateMonthlyEquivalent(12, 'weekly')).toBe(52);
  });

  it('advances renewal dates accurately including month-end clamping and leap years', () => {
    expect(calculateNextRenewalDate('2026-01-31', 'monthly')).toBe('2026-02-28');
    expect(calculateNextRenewalDate('2024-01-31', 'monthly')).toBe('2024-02-29');
    expect(calculateNextRenewalDate('2026-12-13', 'weekly')).toBe('2026-12-20');
    expect(calculateNextRenewalDate('2026-11-15', 'quarterly')).toBe('2027-02-15');
    expect(calculateNextRenewalDate('2024-02-29', 'yearly')).toBe('2025-02-28');
  });

  it('computes days until renewal and urgency accurately', () => {
    expect(getDaysUntilRenewal('2026-12-13', '2026-12-13')).toBe(0);
    expect(getDaysUntilRenewal('2026-12-18', '2026-12-13')).toBe(5);
    expect(getDaysUntilRenewal('2026-12-10', '2026-12-13')).toBe(-3);

    expect(getReminderUrgency(-2, 7)).toBe('overdue');
    expect(getReminderUrgency(0, 7)).toBe('due_today');
    expect(getReminderUrgency(2, 7)).toBe('urgent');
    expect(getReminderUrgency(6, 7)).toBe('due_soon');
    expect(getReminderUrgency(14, 7)).toBe('upcoming');
  });

  it('enriches subscription rows with computed metrics', () => {
    const enriched = enrichSubscription(
      {
        id: 1,
        name: 'Netflix',
        provider: 'Netflix Inc.',
        category: 'OTT',
        amount: '15.99',
        currency: 'USD',
        billing_cycle: 'monthly',
        renewal_date: '2026-12-16',
        reminder_days: 7,
        status: 'active',
        auto_renew: true,
        payment_method: 'Visa',
        notes: '',
        last_renewed_at: null,
      },
      '2026-12-13'
    );

    expect(enriched.amount).toBe(15.99);
    expect(enriched.monthly_equivalent).toBe(15.99);
    expect(enriched.annual_equivalent).toBe(191.88);
    expect(enriched.days_until_renewal).toBe(3);
    expect(enriched.is_due_soon).toBe(true);
    expect(enriched.is_overdue).toBe(false);
    expect(enriched.urgency).toBe('urgent');
  });
});
