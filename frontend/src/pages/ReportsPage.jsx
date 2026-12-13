import { BarChart3, Download, TrendingUp } from 'lucide-react';
import { CATEGORY_META } from '../constants/categories.js';
import { downloadCsv, formatCurrency, formatDate } from '../utils/formatters.js';
import { CategoryBadge } from '../components/CategoryBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export function ReportsPage({ report, loading, months, onChangeMonths, onViewDetail }) {
  if (loading && !report) {
    return <div className="h-72 animate-pulse rounded-2xl bg-white p-6 shadow-sm" />;
  }

  if (!report) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No spending report available"
        description="Add active subscriptions or check backend connectivity to generate monthly spending reports."
      />
    );
  }

  const maxTrendValue = Math.max(
    1,
    ...report.monthlyTrend.flatMap((m) => [m.recordedTotal, m.projectedRecurring])
  );

  const highestCategory = [...report.categoryBreakdown].sort(
    (a, b) => b.monthlySpend - a.monthlySpend
  )[0];

  const handleExportReport = () => {
    const headers = ['Month', 'Recorded Spend (USD)', 'Projected Recurring (USD)', 'Payment Count'];
    const rows = report.monthlyTrend.map((m) => [
      m.label,
      m.recordedTotal,
      m.projectedRecurring,
      m.paymentCount,
    ]);
    downloadCsv(`monthly-spending-report-${months}m.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Monthly Subscription Spending Reports
          </h2>
          <p className="text-xs text-slate-500">
            Compare recorded renewal payments against your normalized monthly recurring baseline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[3, 6, 12].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeMonths(m)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                months === m
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Last {m} Months
            </button>
          ))}
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Report Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Monthly Recurring Baseline
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(report.totalMonthlySpend, 'USD')}
          </p>
          <p className="mt-1 text-xs text-slate-500">{report.activeCount} active subscriptions</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Annualized Projection
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(report.totalAnnualSpend, 'USD')}
          </p>
          <p className="mt-1 text-xs text-slate-500">Estimated 12-month recurring cost</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Top Spend Category
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {highestCategory && highestCategory.monthlySpend > 0
              ? highestCategory.category
              : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {highestCategory && highestCategory.monthlySpend > 0
              ? `${formatCurrency(highestCategory.monthlySpend, 'USD')}/mo (${highestCategory.sharePercent}%)`
              : 'No active spending'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Recorded Payments ({months}m)
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(
              report.monthlyTrend.reduce((sum, m) => sum + m.recordedTotal, 0),
              'USD'
            )}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {report.monthlyTrend.reduce((sum, m) => sum + m.paymentCount, 0)} logged renewals
          </p>
        </div>
      </div>

      {/* Monthly Trend Bar Visualization */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Monthly Spend Trend ({months} Months)
              </h3>
              <p className="text-xs text-slate-500">
                Recorded renewal spend vs projected monthly recurring baseline
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-indigo-600" />
              Recorded Payments
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-emerald-400" />
              Recurring Baseline
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-12">
          {report.monthlyTrend.map((bucket) => {
            const recordedPct = Math.round((bucket.recordedTotal / maxTrendValue) * 100);
            const baselinePct = Math.round((bucket.projectedRecurring / maxTrendValue) * 100);

            return (
              <div
                key={bucket.month}
                className="flex flex-col items-center rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="flex h-36 w-full items-end justify-center gap-1.5">
                  <div
                    className="w-4 rounded-t-md bg-indigo-600 transition-all"
                    style={{ height: `${Math.max(recordedPct, bucket.recordedTotal > 0 ? 6 : 2)}%` }}
                    title={`Recorded: ${formatCurrency(bucket.recordedTotal, 'USD')}`}
                  />
                  <div
                    className="w-4 rounded-t-md bg-emerald-400 transition-all"
                    style={{
                      height: `${Math.max(baselinePct, bucket.projectedRecurring > 0 ? 6 : 2)}%`,
                    }}
                    title={`Baseline: ${formatCurrency(bucket.projectedRecurring, 'USD')}`}
                  />
                </div>
                <p className="mt-2 text-center text-xs font-semibold text-slate-800">
                  {bucket.label}
                </p>
                <p className="text-[11px] font-medium text-indigo-700">
                  {formatCurrency(bucket.recordedTotal, 'USD')}
                </p>
                <p className="text-[10px] text-slate-400">
                  {bucket.paymentCount} {bucket.paymentCount === 1 ? 'pmt' : 'pmts'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Category Breakdown & Billing Cycle / Top Subscriptions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-base font-semibold text-slate-900">
            Category Spending Breakdown
          </h3>
          <div className="space-y-4">
            {report.categoryBreakdown.map((item) => {
              const meta = CATEGORY_META[item.category] || CATEGORY_META.Others;
              return (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <CategoryBadge category={item.category} />
                      <span className="text-xs text-slate-500">
                        {item.count} {item.count === 1 ? 'plan' : 'plans'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(item.monthlySpend, 'USD')}/mo
                      </span>
                      <span className="ml-2 text-xs text-slate-400">
                        ({formatCurrency(item.annualSpend, 'USD')}/yr · {item.sharePercent}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${meta.bar}`}
                      style={{ width: `${Math.min(100, item.sharePercent)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-base font-semibold text-slate-900">
              Billing Cycle Distribution
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {report.billingCycleBreakdown.map((cycle) => (
                <div
                  key={cycle.billing_cycle}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {cycle.billing_cycle}
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">{cycle.count}</p>
                  <p className="text-xs text-slate-600">
                    {formatCurrency(cycle.monthlySpend, 'USD')}/mo
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-base font-semibold text-slate-900">
              Highest-Cost Active Subscriptions
            </h3>
            {report.topSubscriptions.length === 0 ? (
              <p className="text-sm text-slate-500">No active subscriptions found.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {report.topSubscriptions.map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <button
                        type="button"
                        onClick={() => onViewDetail(sub.id)}
                        className="font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {sub.name}
                      </button>
                      <p className="text-xs text-slate-500">
                        {sub.category} · Renews {formatDate(sub.renewal_date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">
                        {formatCurrency(sub.monthly_equivalent, sub.currency)}/mo
                      </p>
                      <p className="text-xs capitalize text-slate-400">
                        {formatCurrency(sub.amount, sub.currency)} / {sub.billing_cycle}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
