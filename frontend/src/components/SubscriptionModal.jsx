import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BILLING_CYCLES, CATEGORIES, CURRENCIES, STATUSES } from '../constants/categories.js';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DEFAULT_FORM = {
  name: '',
  provider: '',
  category: 'OTT',
  amount: '',
  currency: 'USD',
  billing_cycle: 'monthly',
  renewal_date: getTodayIso(),
  reminder_days: 7,
  status: 'active',
  auto_renew: true,
  payment_method: '',
  notes: '',
};

export function SubscriptionModal({ isOpen, initialData, onClose, onSave }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEditing = Boolean(initialData?.id);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setForm({
        name: initialData.name || '',
        provider: initialData.provider || '',
        category: initialData.category || 'OTT',
        amount: initialData.amount !== undefined ? String(initialData.amount) : '',
        currency: initialData.currency || 'USD',
        billing_cycle: initialData.billing_cycle || 'monthly',
        renewal_date: initialData.renewal_date || getTodayIso(),
        reminder_days: initialData.reminder_days ?? 7,
        status: initialData.status || 'active',
        auto_renew: initialData.auto_renew ?? true,
        payment_method: initialData.payment_method || '',
        notes: initialData.notes || '',
      });
    } else {
      setForm({ ...DEFAULT_FORM, renewal_date: getTodayIso() });
    }
    setErrors({});
    setSubmitError('');
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = 'Subscription name is required';
    }
    const parsedAmount = Number(form.amount);
    if (form.amount === '' || Number.isNaN(parsedAmount) || parsedAmount < 0) {
      nextErrors.amount = 'Enter a valid non-negative amount';
    }
    if (!form.renewal_date) {
      nextErrors.renewal_date = 'Renewal date is required';
    }
    const reminderNum = Number(form.reminder_days);
    if (!Number.isInteger(reminderNum) || reminderNum < 0 || reminderNum > 90) {
      nextErrors.reminder_days = 'Reminder days must be between 0 and 90';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave({
        name: form.name.trim(),
        provider: form.provider.trim(),
        category: form.category,
        amount: Number(Number(form.amount).toFixed(2)),
        currency: form.currency,
        billing_cycle: form.billing_cycle,
        renewal_date: form.renewal_date,
        reminder_days: Number(form.reminder_days),
        status: form.status,
        auto_renew: Boolean(form.auto_renew),
        payment_method: form.payment_method.trim(),
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      if (Array.isArray(err.details) && err.details.length > 0) {
        const fieldErrs = {};
        err.details.forEach((d) => {
          if (d.field) fieldErrs[d.field] = d.message;
        });
        setErrors(fieldErrs);
      }
      setSubmitError(err.message || 'Failed to save subscription');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {isEditing ? 'Edit Subscription' : 'Add New Subscription'}
            </h2>
            <p className="text-xs text-slate-500">
              Track recurring billing dates, categories, and renewal alerts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {submitError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Subscription Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g., Netflix 4K, Gold Gym"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Provider / Merchant
              </label>
              <input
                type="text"
                value={form.provider}
                onChange={(e) => handleChange('provider', e.target.value)}
                placeholder="e.g., Netflix Inc., Airtel"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Amount *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.amount}
                  onChange={(e) => handleChange('amount', e.target.value)}
                  placeholder="19.99"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                {errors.amount && <p className="mt-1 text-xs text-rose-600">{errors.amount}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Currency
                </label>
                <select
                  value={form.currency}
                  onChange={(e) => handleChange('currency', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur} value={cur}>
                      {cur}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Billing Cycle *
              </label>
              <select
                value={form.billing_cycle}
                onChange={(e) => handleChange('billing_cycle', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                {BILLING_CYCLES.map((cycle) => (
                  <option key={cycle.value} value={cycle.value}>
                    {cycle.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Next Renewal Date *
              </label>
              <input
                type="date"
                value={form.renewal_date}
                onChange={(e) => handleChange('renewal_date', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              {errors.renewal_date && (
                <p className="mt-1 text-xs text-rose-600">{errors.renewal_date}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Remind Before (Days)
              </label>
              <input
                type="number"
                min="0"
                max="90"
                value={form.reminder_days}
                onChange={(e) => handleChange('reminder_days', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              {errors.reminder_days && (
                <p className="mt-1 text-xs text-rose-600">{errors.reminder_days}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                {STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Payment Method
              </label>
              <input
                type="text"
                value={form.payment_method}
                onChange={(e) => handleChange('payment_method', e.target.value)}
                placeholder="e.g., Visa •••• 4242, UPI"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.auto_renew}
                  onChange={(e) => handleChange('auto_renew', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Auto-renew enabled
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Optional plan details, shared members, or cancellation notes..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
