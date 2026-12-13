import { AlertCircle, BellRing, CalendarClock, Edit3, Eye, RefreshCw } from 'lucide-react';
import { formatCurrency, formatDate, formatDaysUntil } from '../utils/formatters.js';
import { CategoryBadge } from '../components/CategoryBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { UrgencyBadge } from '../components/StatusBadge.jsx';

export function RemindersPage({
  remindersData,
  loading,
  reminderConfig,
  onConfigChange,
  onRenew,
  onEdit,
  onViewDetail,
}) {
  const summary = remindersData?.summary;
  const reminders = remindersData?.reminders || [];

  return (
    <div className="space-y-6">
      {/* Reminder Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Upcoming Renewal Reminders</h2>
          <p className="text-xs text-slate-500">
            Stay ahead of recurring charges with window-based or per-subscription reminder alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Reminder mode"
            value={reminderConfig.mode}
            onChange={(e) => onConfigChange({ mode: e.target.value })}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="window">Upcoming Window</option>
            <option value="custom">Per-Subscription Threshold</option>
          </select>

          {reminderConfig.mode === 'window' && (
            <select
              aria-label="Reminder window days"
              value={reminderConfig.days}
              onChange={(e) => onConfigChange({ days: Number(e.target.value) })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value={3}>Next 3 Days</option>
              <option value={7}>Next 7 Days</option>
              <option value={14}>Next 14 Days</option>
              <option value={30}>Next 30 Days</option>
              <option value={60}>Next 60 Days</option>
            </select>
          )}

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={reminderConfig.includeOverdue}
              onChange={(e) => onConfigChange({ includeOverdue: e.target.checked })}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
            Include Overdue
          </label>
        </div>
      </div>

      {/* Summary Strip */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">Overdue</p>
            <p className="mt-1 text-2xl font-bold text-rose-900">{summary.overdueCount}</p>
          </div>
          <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">
              Due Today
            </p>
            <p className="mt-1 text-2xl font-bold text-orange-900">{summary.dueTodayCount}</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
              Urgent (≤3 Days)
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-900">{summary.urgentCount}</p>
          </div>
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
              Total Amount Due
            </p>
            <p className="mt-1 text-2xl font-bold text-indigo-900">
              {formatCurrency(summary.totalAmountDue, 'USD')}
            </p>
          </div>
        </div>
      )}

      {/* Reminder Cards */}
      {loading && !remindersData ? (
        <div className="h-56 animate-pulse rounded-2xl bg-white p-6 shadow-sm" />
      ) : reminders.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title="No upcoming renewal reminders"
          description="No active subscriptions fall inside your selected reminder window."
        />
      ) : (
        <div className="space-y-3">
          {reminders.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center ${
                item.is_overdue ? 'border-rose-300 bg-rose-50/20' : 'border-slate-200'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {item.is_overdue ? (
                    <AlertCircle className="h-4 w-4 text-rose-600" />
                  ) : (
                    <CalendarClock className="h-4 w-4 text-indigo-600" />
                  )}
                  <button
                    type="button"
                    onClick={() => onViewDetail(item.id)}
                    className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    {item.name}
                  </button>
                  <CategoryBadge category={item.category} />
                  <UrgencyBadge urgency={item.urgency} />
                </div>

                <p className="text-xs text-slate-600">
                  Renewal date: <strong>{formatDate(item.renewal_date)}</strong> (
                  {formatDaysUntil(item.days_until_renewal)}) · Alert threshold:{' '}
                  {item.reminder_days} days prior ·{' '}
                  {item.auto_renew ? 'Auto-renew on' : 'Manual payment'}
                </p>

                {item.payment_method && (
                  <p className="text-xs text-slate-500">Payment method: {item.payment_method}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                <div className="text-left sm:text-right">
                  <p className="text-lg font-bold text-slate-900">
                    {formatCurrency(item.amount, item.currency)}
                  </p>
                  <p className="text-xs capitalize text-slate-500">{item.billing_cycle}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewDetail(item.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onRenew(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Mark Renewed
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
