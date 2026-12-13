const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    const networkError = new Error(
      'Unable to reach the backend API server. Make sure the backend is running on port 5050.'
    );
    networkError.isNetworkError = true;
    throw networkError;
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(payload.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.details = payload.details || [];
    throw error;
  }

  return payload;
}

export const api = {
  getHealth() {
    return request('/health');
  },

  getSubscriptions(params = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'All' && value !== 'all') {
        searchParams.set(key, String(value));
      }
    });
    const qs = searchParams.toString();
    return request(`/subscriptions${qs ? `?${qs}` : ''}`);
  },

  getSubscriptionById(id) {
    return request(`/subscriptions/${id}`);
  },

  createSubscription(data) {
    return request('/subscriptions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateSubscription(id, data) {
    return request(`/subscriptions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  updateSubscriptionStatus(id, status) {
    return request(`/subscriptions/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  renewSubscription(id, data = {}) {
    return request(`/subscriptions/${id}/renew`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  deleteSubscription(id) {
    return request(`/subscriptions/${id}`, {
      method: 'DELETE',
    });
  },

  getDashboardSummary(upcomingDays = 14) {
    return request(`/dashboard/summary?upcomingDays=${upcomingDays}`);
  },

  getMonthlyReport(months = 6) {
    return request(`/reports/monthly?months=${months}`);
  },

  getReminders({ days = 14, mode = 'window', includeOverdue = true } = {}) {
    return request(
      `/reminders?days=${days}&mode=${encodeURIComponent(mode)}&includeOverdue=${includeOverdue}`
    );
  },
};
