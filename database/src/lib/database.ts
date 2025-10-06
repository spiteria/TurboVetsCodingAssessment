import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

// Singleton Pool (lazy)
let _pool: Pool | null = null;

export interface DbConfig {
  connectionString?: string;
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  database?: string;
  //ssl?: boolean;
}

export function getPool(config?: DbConfig): Pool {
  if (_pool) return _pool;
  const env: NodeJS.ProcessEnv = process.env;
  const connectionString =
    config?.connectionString || env['DATABASE_URL'] || undefined;
  _pool = new Pool(
    connectionString
      ? { connectionString }
      : {
          host: 'localhost',
          port: 5432,
          user: 'postgres',
          password: 'password',
          database: 'tasks',
          //ssl: config?.ssl || /true/i.test(env['PGSSL'] || 'false') || false,
        }
  );
  return _pool;
}

export async function withClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export async function query<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
  const pool = getPool();
  return pool.query<T>(text, params);
}

export async function migrate(): Promise<void> {
  // Minimal in-file migrations (idempotent) for core tables
  await query(`CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL
  );`);

  await query(`CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role_id INTEGER REFERENCES roles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now()
  );`);

  await query(`CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );`);

  await query(`CREATE OR REPLACE FUNCTION set_timestamp()
  RETURNS TRIGGER AS $$
  BEGIN
    NEW.updated_at = now();
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql;`);

  await query(`DO $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger WHERE tgname = 'tasks_set_timestamp'
    ) THEN
      CREATE TRIGGER tasks_set_timestamp
      BEFORE UPDATE ON tasks
      FOR EACH ROW EXECUTE PROCEDURE set_timestamp();
    END IF;
  END;$$;`);

  // Seed roles
  await query(`INSERT INTO roles (name) VALUES ('admin') ON CONFLICT DO NOTHING;`);
  await query(`INSERT INTO roles (name) VALUES ('manager') ON CONFLICT DO NOTHING;`);
  await query(`INSERT INTO roles (name) VALUES ('user') ON CONFLICT DO NOTHING;`);
}

export async function closePool(): Promise<void> {
  if (_pool) {
    await _pool.end();
    _pool = null;
  }
}

export const database = { getPool, withClient, query, migrate, closePool };

export default database;
