"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.database = void 0;
exports.getPool = getPool;
exports.withClient = withClient;
exports.query = query;
exports.migrate = migrate;
exports.closePool = closePool;
const tslib_1 = require("tslib");
const pg_1 = require("pg");
// Singleton Pool (lazy)
let _pool = null;
function getPool(config) {
    if (_pool)
        return _pool;
    const env = process.env;
    const connectionString = (config === null || config === void 0 ? void 0 : config.connectionString) || env['DATABASE_URL'] || undefined;
    _pool = new pg_1.Pool(connectionString
        ? { connectionString }
        : {
            host: (config === null || config === void 0 ? void 0 : config.host) || env['PGHOST'] || 'localhost',
            port: (config === null || config === void 0 ? void 0 : config.port) || Number(env['PGPORT']) || 5432,
            user: (config === null || config === void 0 ? void 0 : config.user) || env['PGUSER'] || 'postgres',
            password: (config === null || config === void 0 ? void 0 : config.password) || env['PGPASSWORD'] || 'postgres',
            database: (config === null || config === void 0 ? void 0 : config.database) || env['PGDATABASE'] || 'tasks',
            ssl: (config === null || config === void 0 ? void 0 : config.ssl) || /true/i.test(env['PGSSL'] || 'false') || false,
        });
    return _pool;
}
function withClient(fn) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const pool = getPool();
        const client = yield pool.connect();
        try {
            return yield fn(client);
        }
        finally {
            client.release();
        }
    });
}
function query(text, params) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const pool = getPool();
        return pool.query(text, params);
    });
}
function migrate() {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        // Minimal in-file migrations (idempotent) for core tables
        yield query(`CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL
  );`);
        yield query(`CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role_id INTEGER REFERENCES roles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now()
  );`);
        yield query(`CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );`);
        yield query(`CREATE OR REPLACE FUNCTION set_timestamp()
  RETURNS TRIGGER AS $$
  BEGIN
    NEW.updated_at = now();
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql;`);
        yield query(`DO $$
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
        yield query(`INSERT INTO roles (name) VALUES ('admin') ON CONFLICT DO NOTHING;`);
        yield query(`INSERT INTO roles (name) VALUES ('manager') ON CONFLICT DO NOTHING;`);
        yield query(`INSERT INTO roles (name) VALUES ('user') ON CONFLICT DO NOTHING;`);
    });
}
function closePool() {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        if (_pool) {
            yield _pool.end();
            _pool = null;
        }
    });
}
exports.database = { getPool, withClient, query, migrate, closePool };
exports.default = exports.database;
//# sourceMappingURL=database.js.map