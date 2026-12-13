import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CalendarClock,
  CreditCard,
  DollarSign,
  RefreshCw,
} from 'lucide-react';
import { CATEGORY_META } from '../constants/categories.js';
import { formatCurrency, formatDate, formatDaysUntil } from '../utils/formatters.js';
import { CategoryBadge } from '../components/CategoryBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { StatCard } from '../components/StatCard.jsx';
import { UrgencyBadge } from '../components/StatusBadge.jsx';

export function DashboardPage({
  summary,
  loading,
  onNavigateTab,
  onFilterCategory,
  onOpenCreate,
  onRenew,
  onViewDetail,
}) {
  if (loading && !summary) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-32 animate-pulse rounded-2xl bg-white p-5 shadow-sm" />
        ))}
      </div>
    );
  }

  if (!summary) {
    return (
      <EmptyState
        icon={CreditCard}
        title="Unable to load dashboard"
        description="Check that the backend API and PostgreSQL database are running."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Subscriptions"
          value={summary.totalSubscriptions}
          subtitle={`${summary.activeSubscriptions} active · ${summary.pausedSubscriptions} paused · ${summary.cancelledSubscriptions} cancelled`}
          icon={CreditCard}
          tone="indigo"
          onClick={() => onNavigateTab('subscriptions')}
        />
        <StatCard
          title="Monthly Recurring Spend"
          value={formatCurrency(summary.monthlyExpense, 'USD')}
          subtitle={`Projected annual: ${formatCurrency(summary.annualProjectedExpense, 'USD')}`}
          icon={DollarSign}
          tone="emerald"
          onClick={() => onNavigateTab('reports')}
        />
        <StatCard
          title="Upcoming Renewals (14d)"
          value={summary.upcomingRenewalsCount}
          subtitle={`Total due: ${formatCurrency(summary.dueSoonAmount, 'USD')}`}
          icon={CalendarClock}
          tone="sky"
          onClick={() => onNavigateTab('reminders')}
        />
        <StatCard
          title="Overdue Renewals"
          value={summary.overdueCount}
          subtitle={
            summary.overdueCount > 0
              ? 'Requires immediate payment or update'
              : 'All active plans are on schedule'
          }
          icon={AlertTriangle}
          tone={summary.overdueCount > 0 ? 'rose' : 'amber'}
          onClick={() => onNavigateTab('reminders')}
        />
      </div>

      {/* Main Grid: Upcoming Renewals & Category Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming Renewals List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Upcoming &amp; Overdue Renewals</h2>
              <p className="text-xs text-slate-500">
                Active subscriptions renewing within the next 14 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('reminders')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              View all reminders
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {summary.upcomingRenewals.length === 0 ? (
            <EmptyState
              icon={BellRing}
              title="No upcoming renewals in the next 14 days"
              description="You are all caught up. Add a new subscription or inspect your full list."
              actionLabel="Add Subscription"
              onAction={onOpenCreate}
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {summary.upcomingRenewals.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewDetail(sub.id)}
                        className="truncate text-sm font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {sub.name}
                      </button>
                      <CategoryBadge category={sub.category} />
                      <UrgencyBadge urgency={sub.urgency} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Renews {formatDate(sub.renewal_date)} ({formatDaysUntil(sub.days_until_renewal)})
                      {sub.payment_method ? ` · ${sub.payment_method}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">
                        {formatCurrency(sub.amount, sub.currency)}
                      </p>
                      <p className="text-xs capitalize text-slate-500">{sub.billing_cycle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRenew(sub.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      title="Record payment and advance renewal date"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Renew
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Category Spending Overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Spend by Category</h2>
              <p className="text-xs text-slate-500">Monthly equivalent across active plans</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Full report
            </button>
          </div>

          <div className="space-y-4">
            {summary.categoryTotals.map((cat) => {
              const meta = CATEGORY_META[cat.category] || CATEGORY_META.Others;
              return (
                <button
                  key={cat.category}
                  type="button"
                  onClick={() => onFilterCategory(cat.category)}
                  className="block w-full rounded-xl p-2 text-left transition hover:bg-slate-50"
                >
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                      <span className="font-medium text-slate-800">{cat.category}</span>
                      <span className="text-xs text-slate-400">({cat.count})</span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(cat.monthlyTotal, 'USD')}
                      </span>
                      <span className="ml-1.5 text-xs text-slate-400">{cat.sharePercent}%</span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${meta.bar} transition-all`}
                      style={{ width: `${Math.min(100, cat.sharePercent)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
