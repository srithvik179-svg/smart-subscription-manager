import {
  CreditCard,
  Download,
  Edit3,
  Eye,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { BILLING_CYCLES, CATEGORIES, STATUSES } from '../constants/categories.js';
import {
  downloadCsv,
  formatCurrency,
  formatDate,
  formatDaysUntil,
} from '../utils/formatters.js';
import { CategoryBadge } from '../components/CategoryBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { StatusBadge, UrgencyBadge } from '../components/StatusBadge.jsx';

export function SubscriptionsPage({
  subscriptions,
  loading,
  filters,
  onFilterChange,
  onResetFilters,
  onOpenCreate,
  onEdit,
  onDelete,
  onRenew,
  onToggleStatus,
  onViewDetail,
}) {
  const handleExportCsv = () => {
    const headers = [
      'Name',
      'Provider',
      'Category',
      'Amount',
      'Currency',
      'Billing Cycle',
      'Monthly Equivalent',
      'Renewal Date',
      'Status',
      'Auto Renew',
      'Payment Method',
    ];
    const rows = subscriptions.map((s) => [
      s.name,
      s.provider,
      s.category,
      s.amount,
      s.currency,
      s.billing_cycle,
      s.monthly_equivalent,
      s.renewal_date,
      s.status,
      s.auto_renew ? 'Yes' : 'No',
      s.payment_method,
    ]);
    downloadCsv('subscriptions-export.csv', headers, rows);
  };

  const hasActiveFilters =
    filters.search ||
    filters.category !== 'All' ||
    filters.status !== 'all' ||
    filters.billing_cycle !== 'all';

  return (
    <div className="space-y-5">
      {/* Search & Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange({ search: e.target.value })}
              placeholder="Search name, provider, payment method..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => onFilterChange({ category: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) => onFilterChange({ status: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by billing cycle"
              value={filters.billing_cycle}
              onChange={(e) => onFilterChange({ billing_cycle: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Cycles</option>
              {BILLING_CYCLES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort subscriptions"
              value={`${filters.sort_by}:${filters.sort_order}`}
              onChange={(e) => {
                const [sort_by, sort_order] = e.target.value.split(':');
                onFilterChange({ sort_by, sort_order });
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="renewal_date:asc">Renewal: Soonest</option>
              <option value="renewal_date:desc">Renewal: Latest</option>
              <option value="amount:desc">Amount: High to Low</option>
              <option value="amount:asc">Amount: Low to High</option>
              <option value="name:asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-slate-900">{subscriptions.length}</strong>{' '}
              {subscriptions.length === 1 ? 'subscription' : 'subscriptions'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-800"
              >
                <RotateCcw className="h-3 w-3" />
                Reset filters
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={subscriptions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Results Table / Cards */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-white p-6 shadow-sm" />
      ) : subscriptions.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={hasActiveFilters ? 'No subscriptions match your filters' : 'No subscriptions added yet'}
          description={
            hasActiveFilters
              ? 'Try clearing your search term or adjusting the category and status filters.'
              : 'Start tracking your OTT, mobile recharge, gym, software, and other recurring bills.'
          }
          actionLabel={hasActiveFilters ? 'Reset Filters' : 'Add Subscription'}
          onAction={hasActiveFilters ? onResetFilters : onOpenCreate}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Subscription</th>
                    <th className="px-4 py-3 text-left font-semibold">Category</th>
                    <th className="px-4 py-3 text-left font-semibold">Cost</th>
                    <th className="px-4 py-3 text-left font-semibold">Renewal Date</th>
                    <th className="px-4 py-3 text-left font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => onViewDetail(sub.id)}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {sub.name}
                        </button>
                        <p className="text-xs text-slate-500">
                          {sub.provider || 'No provider'}
                          {sub.payment_method ? ` · ${sub.payment_method}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <CategoryBadge category={sub.category} />
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {formatCurrency(sub.amount, sub.currency)}
                          <span className="ml-1 text-xs font-normal capitalize text-slate-500">
                            / {sub.billing_cycle}
                          </span>
                        </p>
                        {sub.billing_cycle !== 'monthly' && (
                          <p className="text-xs text-slate-400">
                            ~{formatCurrency(sub.monthly_equivalent, sub.currency)}/mo
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-800">{formatDate(sub.renewal_date)}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="text-xs text-slate-500">
                            {formatDaysUntil(sub.days_until_renewal)}
                          </span>
                          {sub.status === 'active' && (sub.is_overdue || sub.is_due_soon) && (
                            <UrgencyBadge urgency={sub.urgency} />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={sub.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewDetail(sub.id)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            title="View details & payment history"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {sub.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => onRenew(sub.id)}
                              className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                              title="Mark renewed & advance date"
                            >
                              <RefreshCw className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onToggleStatus(
                                sub.id,
                                sub.status === 'active' ? 'paused' : 'active'
                              )
                            }
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                            title={sub.status === 'active' ? 'Pause subscription' : 'Activate subscription'}
                          >
                            {sub.status === 'active' ? (
                              <PauseCircle className="h-4 w-4" />
                            ) : (
                              <PlayCircle className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(sub)}
                            className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                            title="Edit subscription"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(sub)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete subscription"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onViewDetail(sub.id)}
                      className="text-left text-base font-semibold text-slate-900"
                    >
                      {sub.name}
                    </button>
                    <p className="text-xs text-slate-500">{sub.provider || 'No provider'}</p>
                  </div>
                  <p className="text-base font-bold text-slate-900">
                    {formatCurrency(sub.amount, sub.currency)}
                    <span className="block text-right text-xs font-normal capitalize text-slate-500">
                      {sub.billing_cycle}
                    </span>
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <CategoryBadge category={sub.category} />
                  <StatusBadge status={sub.status} />
                  {sub.status === 'active' && (sub.is_overdue || sub.is_due_soon) && (
                    <UrgencyBadge urgency={sub.urgency} />
                  )}
                </div>

                <p className="mt-3 text-xs text-slate-600">
                  Next renewal: <strong>{formatDate(sub.renewal_date)}</strong> (
                  {formatDaysUntil(sub.days_until_renewal)})
                </p>

                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onViewDetail(sub.id)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    Details
                  </button>
                  {sub.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => onRenew(sub.id)}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700"
                    >
                      Renew
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEdit(sub)}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(sub)}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
