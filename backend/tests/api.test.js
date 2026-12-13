import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

/**
 * Lightweight in-memory PostgreSQL pool double for deterministic API integration tests.
 */
function createMockPool(initialSubscriptions = []) {
  let nextSubId = initialSubscriptions.length + 1;
  let nextPayId = 1;
  const subscriptions = initialSubscriptions.map((item) => ({ ...item }));
  const payments = [];

  const runQuery = async (sql, params = []) => {
    const normalized = sql.replace(/\s+/g, ' ').trim();

    if (normalized === 'SELECT 1') {
      return { rows: [{ '?column?': 1 }] };
    }

    if (normalized.startsWith('SELECT * FROM subscriptions WHERE id = $1')) {
      const id = Number(params[0]);
      const found = subscriptions.find((s) => s.id === id);
      return { rows: found ? [{ ...found }] : [] };
    }

    if (normalized.startsWith('SELECT * FROM subscriptions')) {
      let result = [...subscriptions];

      // Parse parameter filters in order of repository construction
      if (normalized.includes('ILIKE')) {
        const searchTerm = String(params[0]).replace(/%/g, '').toLowerCase();
        result = result.filter(
          (s) =>
            s.name.toLowerCase().includes(searchTerm) ||
            (s.provider || '').toLowerCase().includes(searchTerm) ||
            (s.notes || '').toLowerCase().includes(searchTerm)
        );
      }

      const categoryMatch = normalized.match(/category = \$(\d+)/);
      if (categoryMatch) {
        const val = params[Number(categoryMatch[1]) - 1];
        result = result.filter((s) => s.category === val);
      }

      const statusMatch = normalized.match(/status = \$(\d+)/);
      if (statusMatch) {
        const val = params[Number(statusMatch[1]) - 1];
        result = result.filter((s) => s.status === val);
      }

      const cycleMatch = normalized.match(/billing_cycle = \$(\d+)/);
      if (cycleMatch) {
        const val = params[Number(cycleMatch[1]) - 1];
        result = result.filter((s) => s.billing_cycle === val);
      }

      return { rows: result.map((r) => ({ ...r })) };
    }

    if (normalized.startsWith('INSERT INTO subscriptions')) {
      const created = {
        id: nextSubId++,
        name: params[0],
        provider: params[1],
        category: params[2],
        amount: String(params[3]),
        currency: params[4],
        billing_cycle: params[5],
        renewal_date: params[6],
        reminder_days: params[7],
        status: params[8],
        auto_renew: params[9],
        payment_method: params[10],
        notes: params[11],
        last_renewed_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      subscriptions.push(created);
      return { rows: [{ ...created }] };
    }

    if (normalized.startsWith('UPDATE subscriptions SET status = $1')) {
      const [status, id] = params;
      const target = subscriptions.find((s) => s.id === Number(id));
      if (!target) return { rows: [] };
      target.status = status;
      target.updated_at = new Date().toISOString();
      return { rows: [{ ...target }] };
    }

    if (normalized.startsWith('UPDATE subscriptions SET renewal_date = $1')) {
      const [nextRenewalDate, paidOn, id] = params;
      const target = subscriptions.find((s) => s.id === Number(id));
      if (!target) return { rows: [] };
      target.renewal_date = nextRenewalDate;
      target.last_renewed_at = paidOn;
      target.status = 'active';
      target.updated_at = new Date().toISOString();
      return { rows: [{ ...target }] };
    }

    if (normalized.startsWith('UPDATE subscriptions SET')) {
      const id = Number(params[params.length - 1]);
      const target = subscriptions.find((s) => s.id === id);
      if (!target) return { rows: [] };

      const setSection = normalized
        .replace(/^UPDATE subscriptions SET\s+/, '')
        .split(' WHERE ')[0];
      const assignments = setSection.split(',').map((s) => s.trim());

      for (const assign of assignments) {
        const match = assign.match(/^([a-z_]+) = \$(\d+)$/);
        if (match) {
          const [, col, paramIdx] = match;
          target[col] = params[Number(paramIdx) - 1];
        }
      }
      target.updated_at = new Date().toISOString();
      return { rows: [{ ...target }] };
    }

    if (normalized.startsWith('DELETE FROM subscriptions WHERE id = $1')) {
      const id = Number(params[0]);
      const idx = subscriptions.findIndex((s) => s.id === id);
      if (idx === -1) return { rows: [] };
      const [removed] = subscriptions.splice(idx, 1);
      return { rows: [removed] };
    }

    if (normalized.startsWith('SELECT * FROM payment_history WHERE subscription_id = $1')) {
      const subId = Number(params[0]);
      return { rows: payments.filter((p) => p.subscription_id === subId) };
    }

    if (normalized.startsWith('SELECT ph.*, s.name AS subscription_name')) {
      return {
        rows: payments.map((p) => {
          const sub = subscriptions.find((s) => s.id === p.subscription_id);
          return {
            ...p,
            subscription_name: sub?.name || 'Unknown',
            subscription_category: sub?.category || 'Others',
          };
        }),
      };
    }

    if (normalized.startsWith('INSERT INTO payment_history')) {
      const payment = {
        id: nextPayId++,
        subscription_id: Number(params[0]),
        amount: String(params[1]),
        currency: params[2],
        paid_on: params[3],
        billing_cycle: params[4],
        notes: params[5],
        created_at: new Date().toISOString(),
      };
      payments.push(payment);
      return { rows: [{ ...payment }] };
    }

    if (normalized === 'BEGIN' || normalized === 'COMMIT' || normalized === 'ROLLBACK') {
      return { rows: [] };
    }

    throw new Error(`Unhandled mock SQL: ${normalized}`);
  };

  return {
    query: runQuery,
    async connect() {
      return {
        query: runQuery,
        release() {},
      };
    },
  };
}

function daysFromToday(delta) {
  const d = new Date();
  d.setDate(d.getDate() + delta);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

describe('Smart Subscription Manager REST API', () => {
  let app;

  beforeEach(() => {
    const mockPool = createMockPool([
      {
        id: 1,
        name: 'Netflix 4K',
        provider: 'Netflix',
        category: 'OTT',
        amount: '20.00',
        currency: 'USD',
        billing_cycle: 'monthly',
        renewal_date: daysFromToday(3),
        reminder_days: 7,
        status: 'active',
        auto_renew: true,
        payment_method: 'Visa 4242',
        notes: 'Family plan',
        last_renewed_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 2,
        name: 'Gold Gym',
        provider: 'Gold Fitness',
        category: 'Gym',
        amount: '60.00',
        currency: 'USD',
        billing_cycle: 'monthly',
        renewal_date: daysFromToday(-1),
        reminder_days: 5,
        status: 'active',
        auto_renew: true,
        payment_method: 'Bank',
        notes: '',
        last_renewed_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]);

    app = createApp({ pool: mockPool, enableLogging: false });
  });

  it('GET /api/health returns database connection status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('GET /api/subscriptions supports search and category filters', async () => {
    const allRes = await request(app).get('/api/subscriptions');
    expect(allRes.status).toBe(200);
    expect(allRes.body.count).toBe(2);

    const ottRes = await request(app).get('/api/subscriptions?category=OTT&search=net');
    expect(ottRes.status).toBe(200);
    expect(ottRes.body.count).toBe(1);
    expect(ottRes.body.data[0].name).toBe('Netflix 4K');
  });

  it('POST /api/subscriptions creates a subscription and validates bad inputs', async () => {
    const badRes = await request(app).post('/api/subscriptions').send({
      name: '',
      category: 'Unknown',
      amount: -10,
    });
    expect(badRes.status).toBe(400);
    expect(badRes.body.error).toBe('Validation failed');
    expect(badRes.body.details.length).toBeGreaterThan(0);

    const goodRes = await request(app).post('/api/subscriptions').send({
      name: 'GitHub Copilot',
      provider: 'GitHub',
      category: 'Software',
      amount: 10,
      billing_cycle: 'monthly',
      renewal_date: daysFromToday(10),
      reminder_days: 7,
    });

    expect(goodRes.status).toBe(201);
    expect(goodRes.body.data.name).toBe('GitHub Copilot');
    expect(goodRes.body.data.monthly_equivalent).toBe(10);
  });

  it('PUT /api/subscriptions/:id and PATCH status update an existing record', async () => {
    const updateRes = await request(app).put('/api/subscriptions/1').send({
      amount: 24.99,
      notes: 'Updated plan',
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.amount).toBe(24.99);
    expect(updateRes.body.data.notes).toBe('Updated plan');

    const statusRes = await request(app)
      .patch('/api/subscriptions/1/status')
      .send({ status: 'paused' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('paused');
  });

  it('POST /api/subscriptions/:id/renew records payment and advances renewal date', async () => {
    const before = await request(app).get('/api/subscriptions/1');
    const oldRenewal = before.body.data.renewal_date;

    const renewRes = await request(app).post('/api/subscriptions/1/renew').send({
      notes: 'Paid via card',
    });
    expect(renewRes.status).toBe(200);
    expect(renewRes.body.data.renewal_date).not.toBe(oldRenewal);
    expect(renewRes.body.payment.amount).toBe(20);

    const detailRes = await request(app).get('/api/subscriptions/1');
    expect(detailRes.body.data.payment_history).toHaveLength(1);
  });

  it('DELETE /api/subscriptions/:id deletes a subscription and returns 404 thereafter', async () => {
    const delRes = await request(app).delete('/api/subscriptions/2');
    expect(delRes.status).toBe(200);

    const missingRes = await request(app).get('/api/subscriptions/2');
    expect(missingRes.status).toBe(404);
  });

  it('GET /api/dashboard/summary, /api/reports/monthly, and /api/reminders return analytics', async () => {
    const dashRes = await request(app).get('/api/dashboard/summary');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.totalSubscriptions).toBe(2);
    expect(dashRes.body.data.monthlyExpense).toBe(80);
    expect(dashRes.body.data.overdueCount).toBe(1);

    const reportRes = await request(app).get('/api/reports/monthly?months=6');
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.data.totalMonthlySpend).toBe(80);
    expect(reportRes.body.data.monthlyTrend).toHaveLength(6);

    const remRes = await request(app).get('/api/reminders?days=14');
    expect(remRes.status).toBe(200);
    expect(remRes.body.data.summary.totalReminders).toBe(2);
    expect(remRes.body.data.summary.overdueCount).toBe(1);
  });
});
