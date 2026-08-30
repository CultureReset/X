import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema';

const globalForDb = globalThis as unknown as { sql?: postgres.Sql };

function getConnectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and configure it.');
  }
  return url;
}

// Reuse the connection across hot reloads in dev instead of exhausting
// Postgres connections on every module reload.
const sql = globalForDb.sql ?? postgres(getConnectionString(), { max: 10 });
if (process.env.NODE_ENV !== 'production') {
  globalForDb.sql = sql;
}

export const db = drizzle(sql, { schema });
export { schema };
