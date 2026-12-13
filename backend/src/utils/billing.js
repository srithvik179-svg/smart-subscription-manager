import { CURRENCY_TO_USD } from '../constants/subscriptions.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Formats a Date or YYYY-MM-DD string into YYYY-MM-DD (UTC-safe).
 */
export function toDateOnlyString(input) {
  if (typeof input === 'string') {
    const match = input.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date value: ${input}`);
  }
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses YYYY-MM-DD into a UTC midnight timestamp.
 */
export function parseUtcDate(dateStr) {
  const normalized = toDateOnlyString(dateStr);
  const [y, m, d] = normalized.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/**
 * Computes today's date in YYYY-MM-DD (local calendar date).
 */
export function getTodayDateString(referenceDate = new Date()) {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Computes signed integer days from today (referenceDateStr) until renewalDateStr.
 * Negative = overdue, 0 = due today, positive = days remaining.
 */
export function getDaysUntilRenewal(renewalDateStr, referenceDateStr = getTodayDateString()) {
  const renewalUtc = parseUtcDate(renewalDateStr);
  const refUtc = parseUtcDate(referenceDateStr);
  return Math.round((renewalUtc.getTime() - refUtc.getTime()) / MS_PER_DAY);
}

/**
 * Advances a YYYY-MM-DD date by one billing cycle, clamping month-end days cleanly.
 */
export function calculateNextRenewalDate(currentDateStr, billingCycle) {
  const date = parseUtcDate(currentDateStr);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  if (billingCycle === 'weekly') {
    const next = new Date(date.getTime() + 7 * MS_PER_DAY);
    return toDateOnlyString(next);
  }

  const monthDelta =
    billingCycle === 'monthly'
      ? 1
      : billingCycle === 'quarterly'
        ? 3
        : billingCycle === 'yearly'
          ? 12
          : 0;

  if (monthDelta === 0) {
    throw new Error(`Unsupported billing cycle: ${billingCycle}`);
  }

  const targetMonthIndex = month + monthDelta;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDaysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, maxDaysInTargetMonth);

  return toDateOnlyString(new Date(Date.UTC(targetYear, targetMonth, clampedDay)));
}

/**
 * Normalizes any subscription amount to its monthly equivalent.
 */
export function calculateMonthlyEquivalent(amount, billingCycle) {
  const numericAmount = Number(amount) || 0;
  switch (billingCycle) {
    case 'weekly':
      return Number(((numericAmount * 52) / 12).toFixed(2));
    case 'monthly':
      return Number(numericAmount.toFixed(2));
    case 'quarterly':
      return Number((numericAmount / 3).toFixed(2));
    case 'yearly':
      return Number((numericAmount / 12).toFixed(2));
    default:
      return Number(numericAmount.toFixed(2));
  }
}

/**
 * Converts an amount in a given currency to USD equivalent for unified reporting.
 */
export function convertToUsd(amount, currency = 'USD') {
  const rate = CURRENCY_TO_USD[currency] ?? 1;
  return Number((Number(amount) * rate).toFixed(2));
}

/**
 * Determines reminder urgency state for an active subscription.
 */
export function getReminderUrgency(daysUntilRenewal, reminderDays = 7) {
  if (daysUntilRenewal < 0) return 'overdue';
  if (daysUntilRenewal === 0) return 'due_today';
  if (daysUntilRenewal <= Math.min(3, reminderDays)) return 'urgent';
  if (daysUntilRenewal <= reminderDays) return 'due_soon';
  return 'upcoming';
}

/**
 * Enriches a database subscription row with computed fields for API responses.
 */
export function enrichSubscription(row, referenceDateStr = getTodayDateString()) {
  const amount = Number(row.amount);
  const renewalDate = toDateOnlyString(row.renewal_date);
  const daysUntilRenewal = getDaysUntilRenewal(renewalDate, referenceDateStr);
  const monthlyEquivalent = calculateMonthlyEquivalent(amount, row.billing_cycle);
  const reminderDays = Number(row.reminder_days ?? 7);
  const isActive = row.status === 'active';

  return {
    id: row.id,
    name: row.name,
    provider: row.provider || '',
    category: row.category,
    amount,
    currency: row.currency || 'USD',
    billing_cycle: row.billing_cycle,
    renewal_date: renewalDate,
    reminder_days: reminderDays,
    status: row.status,
    auto_renew: Boolean(row.auto_renew),
    payment_method: row.payment_method || '',
    notes: row.notes || '',
    last_renewed_at: row.last_renewed_at ? toDateOnlyString(row.last_renewed_at) : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    monthly_equivalent: monthlyEquivalent,
    annual_equivalent: Number((monthlyEquivalent * 12).toFixed(2)),
    days_until_renewal: daysUntilRenewal,
    is_overdue: isActive && daysUntilRenewal < 0,
    is_due_soon: isActive && daysUntilRenewal >= 0 && daysUntilRenewal <= reminderDays,
    urgency: isActive ? getReminderUrgency(daysUntilRenewal, reminderDays) : 'inactive',
  };
}
