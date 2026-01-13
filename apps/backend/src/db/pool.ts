import pg from 'pg';
import { getEnv } from '../config/env.js';

const env = getEnv();

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
});

export async function query<T>(text: string, params: readonly unknown[] = []): Promise<pg.QueryResult<T>> {
  return pool.query(text, params as unknown[]);
}
