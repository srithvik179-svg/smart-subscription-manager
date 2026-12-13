export const CATEGORIES = ['OTT', 'Mobile Recharge', 'Gym', 'Software', 'Others'];

export const BILLING_CYCLES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

export const STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP'];

export const CATEGORY_META = {
  OTT: {
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    bar: 'bg-purple-600',
    dot: 'bg-purple-500',
    accentText: 'text-purple-700',
  },
  'Mobile Recharge': {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    bar: 'bg-sky-500',
    dot: 'bg-sky-500',
    accentText: 'text-sky-700',
  },
  Gym: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'bg-emerald-500',
    dot: 'bg-emerald-500',
    accentText: 'text-emerald-700',
  },
  Software: {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    bar: 'bg-indigo-600',
    dot: 'bg-indigo-500',
    accentText: 'text-indigo-700',
  },
  Others: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    bar: 'bg-amber-500',
    dot: 'bg-amber-500',
    accentText: 'text-amber-700',
  },
};
