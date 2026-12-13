import {
  BILLING_CYCLES,
  CATEGORIES,
  CURRENCIES,
  SORT_FIELDS,
  SORT_ORDERS,
  SUBSCRIPTION_STATUSES,
} from '../constants/subscriptions.js';

export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr.trim())) {
    return false;
  }
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

/**
 * Validates and normalizes create/update subscription payloads.
 */
export function validateSubscriptionPayload(payload, { partial = false } = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError('Request body must be a valid JSON object', 400);
  }

  const errors = [];
  const clean = {};

  if (!partial || payload.name !== undefined) {
    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    if (!name) {
      errors.push({ field: 'name', message: 'Subscription name is required' });
    } else if (name.length > 120) {
      errors.push({ field: 'name', message: 'Subscription name must be 120 characters or fewer' });
    } else {
      clean.name = name;
    }
  }

  if (payload.provider !== undefined) {
    const provider = typeof payload.provider === 'string' ? payload.provider.trim() : '';
    if (provider.length > 120) {
      errors.push({ field: 'provider', message: 'Provider must be 120 characters or fewer' });
    } else {
      clean.provider = provider;
    }
  } else if (!partial) {
    clean.provider = '';
  }

  if (!partial || payload.category !== undefined) {
    if (!CATEGORIES.includes(payload.category)) {
      errors.push({
        field: 'category',
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      });
    } else {
      clean.category = payload.category;
    }
  }

  if (!partial || payload.amount !== undefined) {
    const num = Number(payload.amount);
    if (payload.amount === '' || payload.amount === null || payload.amount === undefined || Number.isNaN(num)) {
      errors.push({ field: 'amount', message: 'Amount must be a valid number' });
    } else if (num < 0 || num > 1000000) {
      errors.push({ field: 'amount', message: 'Amount must be between 0 and 1,000,000' });
    } else {
      clean.amount = Number(num.toFixed(2));
    }
  }

  if (payload.currency !== undefined) {
    if (!CURRENCIES.includes(payload.currency)) {
      errors.push({
        field: 'currency',
        message: `Currency must be one of: ${CURRENCIES.join(', ')}`,
      });
    } else {
      clean.currency = payload.currency;
    }
  } else if (!partial) {
    clean.currency = 'USD';
  }

  if (!partial || payload.billing_cycle !== undefined) {
    if (!BILLING_CYCLES.includes(payload.billing_cycle)) {
      errors.push({
        field: 'billing_cycle',
        message: `Billing cycle must be one of: ${BILLING_CYCLES.join(', ')}`,
      });
    } else {
      clean.billing_cycle = payload.billing_cycle;
    }
  }

  if (!partial || payload.renewal_date !== undefined) {
    if (!isValidIsoDate(payload.renewal_date)) {
      errors.push({
        field: 'renewal_date',
        message: 'Renewal date must be a valid date in YYYY-MM-DD format',
      });
    } else {
      clean.renewal_date = payload.renewal_date.trim();
    }
  }

  if (payload.reminder_days !== undefined) {
    const days = Number(payload.reminder_days);
    if (!Number.isInteger(days) || days < 0 || days > 90) {
      errors.push({
        field: 'reminder_days',
        message: 'Reminder days must be a whole number between 0 and 90',
      });
    } else {
      clean.reminder_days = days;
    }
  } else if (!partial) {
    clean.reminder_days = 7;
  }

  if (payload.status !== undefined) {
    if (!SUBSCRIPTION_STATUSES.includes(payload.status)) {
      errors.push({
        field: 'status',
        message: `Status must be one of: ${SUBSCRIPTION_STATUSES.join(', ')}`,
      });
    } else {
      clean.status = payload.status;
    }
  } else if (!partial) {
    clean.status = 'active';
  }

  if (payload.auto_renew !== undefined) {
    if (typeof payload.auto_renew !== 'boolean') {
      errors.push({ field: 'auto_renew', message: 'auto_renew must be a boolean' });
    } else {
      clean.auto_renew = payload.auto_renew;
    }
  } else if (!partial) {
    clean.auto_renew = true;
  }

  if (payload.payment_method !== undefined) {
    const method = typeof payload.payment_method === 'string' ? payload.payment_method.trim() : '';
    if (method.length > 80) {
      errors.push({ field: 'payment_method', message: 'Payment method must be 80 characters or fewer' });
    } else {
      clean.payment_method = method;
    }
  } else if (!partial) {
    clean.payment_method = '';
  }

  if (payload.notes !== undefined) {
    const notes = typeof payload.notes === 'string' ? payload.notes.trim() : '';
    if (notes.length > 1000) {
      errors.push({ field: 'notes', message: 'Notes must be 1000 characters or fewer' });
    } else {
      clean.notes = notes;
    }
  } else if (!partial) {
    clean.notes = '';
  }

  if (errors.length > 0) {
    throw new AppError('Validation failed', 400, errors);
  }

  return clean;
}

export function validatePositiveIntId(rawId, label = 'id') {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}: must be a positive integer`, 400);
  }
  return id;
}

export function validateSubscriptionFilters(query = {}) {
  const filters = {
    search: typeof query.search === 'string' ? query.search.trim() : '',
    category: query.category && query.category !== 'All' ? query.category : '',
    status: query.status && query.status !== 'all' ? query.status : '',
    billing_cycle: query.billing_cycle && query.billing_cycle !== 'all' ? query.billing_cycle : '',
    sort_by: SORT_FIELDS.includes(query.sort_by) ? query.sort_by : 'renewal_date',
    sort_order: SORT_ORDERS.includes(query.sort_order?.toLowerCase())
      ? query.sort_order.toLowerCase()
      : 'asc',
  };

  if (filters.category && !CATEGORIES.includes(filters.category)) {
    throw new AppError(`Invalid category filter: ${filters.category}`, 400);
  }
  if (filters.status && !SUBSCRIPTION_STATUSES.includes(filters.status)) {
    throw new AppError(`Invalid status filter: ${filters.status}`, 400);
  }
  if (filters.billing_cycle && !BILLING_CYCLES.includes(filters.billing_cycle)) {
    throw new AppError(`Invalid billing_cycle filter: ${filters.billing_cycle}`, 400);
  }

  return filters;
}
