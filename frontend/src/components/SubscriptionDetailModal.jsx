import { Calendar, CreditCard, RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { formatCurrency, formatDate, formatDaysUntil } from '../utils/formatters.js';
import { CategoryBadge } from './CategoryBadge.jsx';
import { StatusBadge, UrgencyBadge } from './StatusBadge.jsx';

export function SubscriptionDetailModal({ subscriptionId, onClose, onRenew, onEdit }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!subscriptionId) return;
    let active = true;
    setLoading(true);
    setError('');

    api
      .getSubscriptionById(subscriptionId)
      .then((res) => {
        if (active) setDetail(res.data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load subscription details');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [subscriptionId]);

  if (!subscriptionId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Subscription Details</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {loading && <p className="text-sm text-slate-500">Loading subscription details...</p>}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {!loading && !error && detail && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{detail.name}</h3>
                  {detail.provider && (
                    <p className="text-sm text-slate-500">{detail.provider}</p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <CategoryBadge category={detail.category} />
                    <StatusBadge status={detail.status} />
                    {detail.status === 'active' && <UrgencyBadge urgency={detail.urgency} />}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-slate-900">
                    {formatCurrency(detail.amount, detail.currency)}
                  </p>
                  <p className="text-xs capitalize text-slate-500">
                    Billed {detail.billing_cycle} ({formatCurrency(detail.monthly_equivalent, detail.currency)}/mo)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div className="flex items-center gap-2 text-slate-700">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>
                    Next Renewal: <strong>{formatDate(detail.renewal_date)}</strong>
                  </span>
                </div>
                <div className="text-slate-700">
                  Countdown: <strong>{formatDaysUntil(detail.days_until_renewal)}</strong>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <CreditCard className="h-4 w-4 text-slate-400" />
                  <span>Method: {detail.payment_method || 'Not specified'}</span>
                </div>
                <div className="text-slate-700">
                  Reminder Window: <strong>{detail.reminder_days} days before</strong>
                </div>
                <div className="text-slate-700">
                  Auto-Renew: <strong>{detail.auto_renew ? 'Enabled' : 'Manual'}</strong>
                </div>
                <div className="text-slate-700">
                  Last Renewed: <strong>{formatDate(detail.last_renewed_at)}</strong>
                </div>
              </div>

              {detail.notes && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Notes
                  </h4>
                  <p className="mt-1 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
                    {detail.notes}
                  </p>
                </div>
              )}

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Renewal Payment History ({detail.payment_history?.length || 0})
                </h4>
                {detail.payment_history?.length > 0 ? (
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500">
                        <tr>
                          <th className="px-3 py-2 text-left font-semibold">Paid On</th>
                          <th className="px-3 py-2 text-left font-semibold">Amount</th>
                          <th className="px-3 py-2 text-left font-semibold">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {detail.payment_history.map((p) => (
                          <tr key={p.id}>
                            <td className="px-3 py-2 text-slate-700">{formatDate(p.paid_on)}</td>
                            <td className="px-3 py-2 font-medium text-slate-900">
                              {formatCurrency(p.amount, p.currency)}
                            </td>
                            <td className="px-3 py-2 text-slate-500">{p.notes || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
                    No renewal payments recorded yet. Click &quot;Mark Renewed&quot; after paying.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(detail);
                  }}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onRenew(detail.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <RefreshCw className="h-4 w-4" />
                  Mark Renewed
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
