import { BILLING_CYCLES, CATEGORIES, SUBSCRIPTION_STATUSES } from '../constants/subscriptions.js';
import {
  calculateNextRenewalDate,
  convertToUsd,
  enrichSubscription,
  getTodayDateString,
  toDateOnlyString,
} from '../utils/billing.js';
import { AppError, isValidIsoDate } from '../utils/validation.js';

export function createSubscriptionService(repository) {
  return {
    async checkHealth() {
      await repository.checkConnection();
      return {
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      };
    },

    async listSubscriptions(filters = {}) {
      const rows = await repository.findAll(filters);
      const today = getTodayDateString();
      return rows.map((row) => enrichSubscription(row, today));
    },

    async getSubscriptionById(id) {
      const row = await repository.findById(id);
      if (!row) {
        throw new AppError(`Subscription with id ${id} not found`, 404);
      }
      const history = await repository.findPaymentHistoryBySubscriptionId(id);
      return {
        ...enrichSubscription(row),
        payment_history: history.map((item) => ({
          id: item.id,
          subscription_id: item.subscription_id,
          amount: Number(item.amount),
          currency: item.currency,
          paid_on: toDateOnlyString(item.paid_on),
          billing_cycle: item.billing_cycle,
          notes: item.notes || '',
          created_at: item.created_at,
        })),
      };
    },

    async createSubscription(payload) {
      const created = await repository.create(payload);
      return enrichSubscription(created);
    },

    async updateSubscription(id, payload) {
      const existing = await repository.findById(id);
      if (!existing) {
        throw new AppError(`Subscription with id ${id} not found`, 404);
      }
      const updated = await repository.update(id, payload);
      return enrichSubscription(updated);
    },

    async updateSubscriptionStatus(id, status) {
      if (!SUBSCRIPTION_STATUSES.includes(status)) {
        throw new AppError(
          `Status must be one of: ${SUBSCRIPTION_STATUSES.join(', ')}`,
          400
        );
      }
      const updated = await repository.updateStatus(id, status);
      if (!updated) {
        throw new AppError(`Subscription with id ${id} not found`, 404);
      }
      return enrichSubscription(updated);
    },

    async renewSubscription(id, { paid_on: paidOnInput, notes } = {}) {
      const existing = await repository.findById(id);
      if (!existing) {
        throw new AppError(`Subscription with id ${id} not found`, 404);
      }

      const today = getTodayDateString();
      const paidOn = paidOnInput || today;
      if (!isValidIsoDate(paidOn)) {
        throw new AppError('paid_on must be a valid date in YYYY-MM-DD format', 400);
      }

      // Advance from whichever is later (current renewal_date or paidOn) if overdue,
      // or directly from renewal_date when renewed ahead of schedule.
      const baseDate = toDateOnlyString(existing.renewal_date);
      const nextRenewalDate = calculateNextRenewalDate(baseDate, existing.billing_cycle);

      const { subscription, payment } = await repository.recordRenewalAndAdvanceDate(id, {
        paidOn,
        nextRenewalDate,
        amount: Number(existing.amount),
        currency: existing.currency || 'USD',
        billingCycle: existing.billing_cycle,
        notes: typeof notes === 'string' ? notes.trim() : '',
      });

      return {
        subscription: enrichSubscription(subscription),
        payment: payment
          ? {
              ...payment,
              amount: Number(payment.amount),
              paid_on: toDateOnlyString(payment.paid_on),
            }
          : null,
      };
    },

    async deleteSubscription(id) {
      const removed = await repository.remove(id);
      if (!removed) {
        throw new AppError(`Subscription with id ${id} not found`, 404);
      }
      return enrichSubscription(removed);
    },

    async getDashboardSummary({ upcomingDays = 14 } = {}) {
      const rows = await repository.findAll({});
      const today = getTodayDateString();
      const items = rows.map((row) => enrichSubscription(row, today));

      const activeItems = items.filter((item) => item.status === 'active');
      const pausedItems = items.filter((item) => item.status === 'paused');
      const cancelledItems = items.filter((item) => item.status === 'cancelled');

      const monthlyExpense = Number(
        activeItems
          .reduce(
            (sum, item) => sum + convertToUsd(item.monthly_equivalent, item.currency),
            0
          )
          .toFixed(2)
      );

      const annualProjectedExpense = Number((monthlyExpense * 12).toFixed(2));

      const upcomingRenewals = activeItems
        .filter((item) => item.days_until_renewal <= upcomingDays)
        .sort((a, b) => a.days_until_renewal - b.days_until_renewal);

      const overdueItems = activeItems.filter((item) => item.is_overdue);
      const dueSoonAmount = Number(
        upcomingRenewals
          .reduce((sum, item) => sum + convertToUsd(item.amount, item.currency), 0)
          .toFixed(2)
      );

      const categoryTotals = CATEGORIES.map((category) => {
        const catItems = activeItems.filter((item) => item.category === category);
        const monthlyTotal = Number(
          catItems
            .reduce(
              (sum, item) => sum + convertToUsd(item.monthly_equivalent, item.currency),
              0
            )
            .toFixed(2)
        );
        return {
          category,
          count: catItems.length,
          monthlyTotal,
          annualTotal: Number((monthlyTotal * 12).toFixed(2)),
          sharePercent:
            monthlyExpense > 0
              ? Number(((monthlyTotal / monthlyExpense) * 100).toFixed(1))
              : 0,
        };
      });

      return {
        totalSubscriptions: items.length,
        activeSubscriptions: activeItems.length,
        pausedSubscriptions: pausedItems.length,
        cancelledSubscriptions: cancelledItems.length,
        monthlyExpense,
        annualProjectedExpense,
        upcomingRenewalsCount: upcomingRenewals.length,
        overdueCount: overdueItems.length,
        dueSoonAmount,
        upcomingRenewals: upcomingRenewals.slice(0, 8),
        categoryTotals,
      };
    },

    async getMonthlyReport({ months = 6 } = {}) {
      const clampedMonths = Math.min(Math.max(Number(months) || 6, 1), 12);
      const [rows, historyRows] = await Promise.all([
        repository.findAll({}),
        repository.findAllPaymentHistory({ months: clampedMonths }),
      ]);

      const today = getTodayDateString();
      const items = rows.map((row) => enrichSubscription(row, today));
      const activeItems = items.filter((item) => item.status === 'active');

      const totalMonthlyUsd = Number(
        activeItems
          .reduce(
            (sum, item) => sum + convertToUsd(item.monthly_equivalent, item.currency),
            0
          )
          .toFixed(2)
      );

      const categoryBreakdown = CATEGORIES.map((category) => {
        const catActive = activeItems.filter((item) => item.category === category);
        const monthlySpend = Number(
          catActive
            .reduce(
              (sum, item) => sum + convertToUsd(item.monthly_equivalent, item.currency),
              0
            )
            .toFixed(2)
        );
        return {
          category,
          count: catActive.length,
          monthlySpend,
          annualSpend: Number((monthlySpend * 12).toFixed(2)),
          sharePercent:
            totalMonthlyUsd > 0
              ? Number(((monthlySpend / totalMonthlyUsd) * 100).toFixed(1))
              : 0,
        };
      });

      const billingCycleBreakdown = BILLING_CYCLES.map((cycle) => {
        const cycleItems = activeItems.filter((item) => item.billing_cycle === cycle);
        const monthlySpend = Number(
          cycleItems
            .reduce(
              (sum, item) => sum + convertToUsd(item.monthly_equivalent, item.currency),
              0
            )
            .toFixed(2)
        );
        return {
          billing_cycle: cycle,
          count: cycleItems.length,
          monthlySpend,
        };
      });

      // Build month buckets for the trailing `clampedMonths` months
      const now = new Date();
      const monthBuckets = [];
      const bucketMap = new Map();

      for (let offset = clampedMonths - 1; offset >= 0; offset -= 1) {
        const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() - offset, 1));
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        });

        const bucket = {
          month: key,
          label,
          recordedTotal: 0,
          projectedRecurring: totalMonthlyUsd,
          byCategory: Object.fromEntries(CATEGORIES.map((c) => [c, 0])),
          paymentCount: 0,
        };
        monthBuckets.push(bucket);
        bucketMap.set(key, bucket);
      }

      for (const payment of historyRows) {
        const paidOn = toDateOnlyString(payment.paid_on);
        const monthKey = paidOn.slice(0, 7);
        const bucket = bucketMap.get(monthKey);
        if (!bucket) continue;

        const usdAmount = convertToUsd(payment.amount, payment.currency);
        bucket.recordedTotal = Number((bucket.recordedTotal + usdAmount).toFixed(2));
        bucket.paymentCount += 1;

        const cat = payment.subscription_category;
        if (bucket.byCategory[cat] !== undefined) {
          bucket.byCategory[cat] = Number((bucket.byCategory[cat] + usdAmount).toFixed(2));
        }
      }

      const topSubscriptions = [...activeItems]
        .sort(
          (a, b) =>
            convertToUsd(b.monthly_equivalent, b.currency) -
            convertToUsd(a.monthly_equivalent, a.currency)
        )
        .slice(0, 5);

      return {
        months: clampedMonths,
        totalMonthlySpend: totalMonthlyUsd,
        totalAnnualSpend: Number((totalMonthlyUsd * 12).toFixed(2)),
        activeCount: activeItems.length,
        categoryBreakdown,
        billingCycleBreakdown,
        monthlyTrend: monthBuckets,
        topSubscriptions,
      };
    },

    async getReminders({ days = 14, mode = 'window', includeOverdue = true } = {}) {
      const rows = await repository.findAll({ status: 'active' });
      const today = getTodayDateString();
      const items = rows.map((row) => enrichSubscription(row, today));

      const filtered = items.filter((item) => {
        if (item.days_until_renewal < 0) {
          return includeOverdue;
        }
        if (mode === 'custom') {
          return item.days_until_renewal <= item.reminder_days;
        }
        return item.days_until_renewal <= days;
      });

      filtered.sort((a, b) => a.days_until_renewal - b.days_until_renewal);

      const summary = {
        totalReminders: filtered.length,
        overdueCount: filtered.filter((i) => i.urgency === 'overdue').length,
        dueTodayCount: filtered.filter((i) => i.urgency === 'due_today').length,
        urgentCount: filtered.filter((i) => i.urgency === 'urgent').length,
        dueSoonCount: filtered.filter((i) => i.urgency === 'due_soon' || i.urgency === 'upcoming').length,
        totalAmountDue: Number(
          filtered
            .reduce((sum, i) => sum + convertToUsd(i.amount, i.currency), 0)
            .toFixed(2)
        ),
      };

      return {
        mode,
        windowDays: days,
        summary,
        reminders: filtered,
      };
    },
  };
}
