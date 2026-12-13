const SORT_COLUMN_MAP = {
  renewal_date: 'renewal_date',
  amount: 'amount',
  name: 'LOWER(name)',
  created_at: 'created_at',
};

export function createSubscriptionRepository(pool) {
  return {
    async checkConnection() {
      await pool.query('SELECT 1');
      return true;
    },

    async findAll(filters = {}) {
      const conditions = [];
      const values = [];

      if (filters.search) {
        values.push(`%${filters.search}%`);
        const idx = values.length;
        conditions.push(
          `(name ILIKE $${idx} OR provider ILIKE $${idx} OR notes ILIKE $${idx} OR payment_method ILIKE $${idx})`
        );
      }

      if (filters.category) {
        values.push(filters.category);
        conditions.push(`category = $${values.length}`);
      }

      if (filters.status) {
        values.push(filters.status);
        conditions.push(`status = $${values.length}`);
      }

      if (filters.billing_cycle) {
        values.push(filters.billing_cycle);
        conditions.push(`billing_cycle = $${values.length}`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const sortColumn = SORT_COLUMN_MAP[filters.sort_by] || 'renewal_date';
      const sortDirection = filters.sort_order === 'desc' ? 'DESC' : 'ASC';

      const query = `
        SELECT *
        FROM subscriptions
        ${whereClause}
        ORDER BY ${sortColumn} ${sortDirection}, id ASC
      `;

      const { rows } = await pool.query(query, values);
      return rows;
    },

    async findById(id) {
      const { rows } = await pool.query('SELECT * FROM subscriptions WHERE id = $1', [id]);
      return rows[0] || null;
    },

    async findPaymentHistoryBySubscriptionId(subscriptionId) {
      const { rows } = await pool.query(
        `SELECT *
         FROM payment_history
         WHERE subscription_id = $1
         ORDER BY paid_on DESC, id DESC`,
        [subscriptionId]
      );
      return rows;
    },

    async findAllPaymentHistory({ months = 6 } = {}) {
      const { rows } = await pool.query(
        `SELECT ph.*, s.name AS subscription_name, s.category AS subscription_category
         FROM payment_history ph
         JOIN subscriptions s ON s.id = ph.subscription_id
         WHERE ph.paid_on >= (DATE_TRUNC('month', CURRENT_DATE) - ($1::int - 1) * INTERVAL '1 month')::date
         ORDER BY ph.paid_on ASC, ph.id ASC`,
        [months]
      );
      return rows;
    },

    async create(data) {
      const { rows } = await pool.query(
        `INSERT INTO subscriptions (
          name, provider, category, amount, currency, billing_cycle,
          renewal_date, reminder_days, status, auto_renew, payment_method, notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *`,
        [
          data.name,
          data.provider,
          data.category,
          data.amount,
          data.currency,
          data.billing_cycle,
          data.renewal_date,
          data.reminder_days,
          data.status,
          data.auto_renew,
          data.payment_method,
          data.notes,
        ]
      );
      return rows[0];
    },

    async update(id, data) {
      const entries = Object.entries(data).filter(([, value]) => value !== undefined);
      if (entries.length === 0) {
        return this.findById(id);
      }

      const setClauses = entries.map(([key], idx) => `${key} = $${idx + 1}`);
      setClauses.push('updated_at = NOW()');
      const values = entries.map(([, value]) => value);
      values.push(id);

      const { rows } = await pool.query(
        `UPDATE subscriptions
         SET ${setClauses.join(', ')}
         WHERE id = $${values.length}
         RETURNING *`,
        values
      );
      return rows[0] || null;
    },

    async updateStatus(id, status) {
      const { rows } = await pool.query(
        `UPDATE subscriptions
         SET status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [status, id]
      );
      return rows[0] || null;
    },

    async recordRenewalAndAdvanceDate(id, { paidOn, nextRenewalDate, amount, currency, billingCycle, notes }) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const paymentRes = await client.query(
          `INSERT INTO payment_history (subscription_id, amount, currency, paid_on, billing_cycle, notes)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING *`,
          [id, amount, currency, paidOn, billingCycle, notes || 'Subscription renewed']
        );

        const subRes = await client.query(
          `UPDATE subscriptions
           SET renewal_date = $1,
               last_renewed_at = $2,
               status = 'active',
               updated_at = NOW()
           WHERE id = $3
           RETURNING *`,
          [nextRenewalDate, paidOn, id]
        );

        await client.query('COMMIT');
        return {
          subscription: subRes.rows[0] || null,
          payment: paymentRes.rows[0] || null,
        };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async remove(id) {
      const { rows } = await pool.query(
        'DELETE FROM subscriptions WHERE id = $1 RETURNING *',
        [id]
      );
      return rows[0] || null;
    },
  };
}
