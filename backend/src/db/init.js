import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function initializeDatabase({ seed = false, forceSeed = false } = {}) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf8');
  await pool.query(schemaSql);

  if (seed) {
    const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM subscriptions');
    const existingCount = rows[0]?.count ?? 0;

    if (existingCount === 0 || forceSeed) {
      if (forceSeed) {
        await pool.query('TRUNCATE TABLE payment_history, subscriptions RESTART IDENTITY CASCADE');
      }
      const seedPath = path.join(__dirname, 'seed.sql');
      const seedSql = await fs.readFile(seedPath, 'utf8');
      await pool.query(seedSql);
      return { seeded: true, existingCount };
    }
    return { seeded: false, existingCount };
  }

  return { seeded: false };
}

const isCliRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isCliRun) {
  const shouldSeed = process.argv.includes('--seed');
  const forceSeed = process.argv.includes('--force');

  initializeDatabase({ seed: shouldSeed, forceSeed })
    .then((result) => {
      console.log('Database schema initialized successfully.', result);
      return pool.end();
    })
    .catch((err) => {
      console.error('Database initialization failed:', err.message);
      process.exitCode = 1;
      return pool.end();
    });
}
