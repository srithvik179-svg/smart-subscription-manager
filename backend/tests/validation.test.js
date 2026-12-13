import { describe, expect, it } from 'vitest';
import {
  AppError,
  isValidIsoDate,
  validatePositiveIntId,
  validateSubscriptionFilters,
  validateSubscriptionPayload,
} from '../src/utils/validation.js';

describe('Input Validation', () => {
  it('validates ISO dates strictly', () => {
    expect(isValidIsoDate('2026-12-13')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('13-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('normalizes valid subscription create payloads', () => {
    const clean = validateSubscriptionPayload({
      name: '  GitHub Copilot  ',
      provider: '  GitHub  ',
      category: 'Software',
      amount: '10',
      billing_cycle: 'monthly',
      renewal_date: '2026-12-20',
      reminder_days: 5,
    });

    expect(clean).toEqual({
      name: 'GitHub Copilot',
      provider: 'GitHub',
      category: 'Software',
      amount: 10,
      currency: 'USD',
      billing_cycle: 'monthly',
      renewal_date: '2026-12-20',
      reminder_days: 5,
      status: 'active',
      auto_renew: true,
      payment_method: '',
      notes: '',
    });
  });

  it('rejects invalid categories, negative amounts, and malformed dates', () => {
    expect(() =>
      validateSubscriptionPayload({
        name: '',
        category: 'InvalidCat',
        amount: -5,
        billing_cycle: 'hourly',
        renewal_date: '2026-13-45',
      })
    ).toThrow(AppError);
  });

  it('validates partial update payloads without requiring omitted fields', () => {
    const partial = validateSubscriptionPayload({ amount: 19.5 }, { partial: true });
    expect(partial).toEqual({ amount: 19.5 });
  });

  it('validates route IDs and query filters', () => {
    expect(validatePositiveIntId('42')).toBe(42);
    expect(() => validatePositiveIntId('abc')).toThrow(AppError);
    expect(() => validatePositiveIntId('0')).toThrow(AppError);

    const filters = validateSubscriptionFilters({
      search: ' net ',
      category: 'OTT',
      status: 'active',
      sort_by: 'amount',
      sort_order: 'DESC',
    });
    expect(filters).toEqual({
      search: 'net',
      category: 'OTT',
      status: 'active',
      billing_cycle: '',
      sort_by: 'amount',
      sort_order: 'desc',
    });

    expect(() => validateSubscriptionFilters({ category: 'Unknown' })).toThrow(AppError);
  });
});
