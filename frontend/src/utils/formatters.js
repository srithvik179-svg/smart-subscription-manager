const CURRENCY_LOCALE = {
  USD: 'en-US',
  INR: 'en-IN',
  EUR: 'en-IE',
  GBP: 'en-GB',
};

export function formatCurrency(amount, currency = 'USD') {
  const num = Number(amount) || 0;
  const locale = CURRENCY_LOCALE[currency] || 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDaysUntil(days) {
  if (days === null || days === undefined) return '—';
  if (days < -1) return `${Math.abs(days)} days overdue`;
  if (days === -1) return '1 day overdue';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `In ${days} days`;
}

export function getUrgencyMeta(urgency) {
  switch (urgency) {
    case 'overdue':
      return {
        label: 'Overdue',
        classes: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    case 'due_today':
      return {
        label: 'Due Today',
        classes: 'bg-orange-50 text-orange-700 border-orange-200',
      };
    case 'urgent':
      return {
        label: 'Due Soon',
        classes: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    case 'due_soon':
      return {
        label: 'Reminder',
        classes: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    case 'upcoming':
      return {
        label: 'Upcoming',
        classes: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    default:
      return {
        label: 'Inactive',
        classes: 'bg-slate-100 text-slate-500 border-slate-200',
      };
  }
}

export function downloadCsv(filename, headers, rows) {
  const escapeCell = (value) => {
    const str = value === null || value === undefined ? '' : String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
