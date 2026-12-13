import pg from 'pg';
import { env } from '../config/env.js';

const { Pool, types } = pg;

// Return PostgreSQL DATE (OID 1082) as raw YYYY-MM-DD strings to avoid timezone drift.
types.setTypeParser(1082, (value) => value);

export function createPool() {
  if (env.databaseUrl) {
    return new Pool({
      connectionString: env.databaseUrl,
    });
  }

  return new Pool({
    host: env.pg.host,
    port: env.pg.port,
    database: env.pg.database,
    user: env.pg.user,
    password: env.pg.password || undefined,
  });
}

export const pool = createPool();
