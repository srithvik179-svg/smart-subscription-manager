export const CATEGORIES = ['OTT', 'Mobile Recharge', 'Gym', 'Software', 'Others'];

export const BILLING_CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];

export const SUBSCRIPTION_STATUSES = ['active', 'paused', 'cancelled'];

export const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP'];

// Approximate static exchange factors to USD for multi-currency rollups when needed
export const CURRENCY_TO_USD = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  INR: 0.012,
};

export const SORT_FIELDS = ['renewal_date', 'amount', 'name', 'created_at'];
export const SORT_ORDERS = ['asc', 'desc'];
