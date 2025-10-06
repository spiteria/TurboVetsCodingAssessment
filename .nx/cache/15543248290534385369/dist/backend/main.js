/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ([
/* 0 */,
/* 1 */
/***/ ((module) => {

module.exports = require("tslib");

/***/ }),
/* 2 */
/***/ ((module) => {

module.exports = require("express");

/***/ }),
/* 3 */
/***/ ((module) => {

module.exports = require("path");

/***/ }),
/* 4 */
/***/ ((module) => {

module.exports = require("cors");

/***/ }),
/* 5 */
/***/ ((module) => {

module.exports = require("helmet");

/***/ }),
/* 6 */
/***/ ((module) => {

module.exports = require("dotenv");

/***/ }),
/* 7 */
/***/ ((module) => {

module.exports = require("bcryptjs");

/***/ }),
/* 8 */
/***/ ((module) => {

module.exports = require("jsonwebtoken");

/***/ }),
/* 9 */
/***/ ((module) => {

module.exports = require("zod");

/***/ }),
/* 10 */
/***/ ((__unused_webpack_module, exports, __webpack_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const tslib_1 = __webpack_require__(1);
tslib_1.__exportStar(__webpack_require__(11), exports);


/***/ }),
/* 11 */
/***/ ((__unused_webpack_module, exports, __webpack_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.database = void 0;
exports.getPool = getPool;
exports.withClient = withClient;
exports.query = query;
exports.migrate = migrate;
exports.closePool = closePool;
const tslib_1 = __webpack_require__(1);
const pg_1 = __webpack_require__(12);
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
exports["default"] = exports.database;


/***/ }),
/* 12 */
/***/ ((module) => {

module.exports = require("pg");

/***/ })
/******/ 	]);
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};
// This entry needs to be wrapped in an IIFE because it needs to be isolated against other modules in the chunk.
(() => {
var exports = __webpack_exports__;

/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */
var _a;
Object.defineProperty(exports, "__esModule", ({ value: true }));
const tslib_1 = __webpack_require__(1);
const express_1 = tslib_1.__importDefault(__webpack_require__(2));
const path = tslib_1.__importStar(__webpack_require__(3));
const cors_1 = tslib_1.__importDefault(__webpack_require__(4));
const helmet_1 = tslib_1.__importDefault(__webpack_require__(5));
const dotenv_1 = tslib_1.__importDefault(__webpack_require__(6));
const bcryptjs_1 = tslib_1.__importDefault(__webpack_require__(7));
const jsonwebtoken_1 = tslib_1.__importDefault(__webpack_require__(8));
const zod_1 = __webpack_require__(9);
const database_1 = __webpack_require__(10);
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({ origin: ((_a = process.env.CORS_ORIGIN) === null || _a === void 0 ? void 0 : _a.split(',')) || '*' }));
app.use(express_1.default.json());
app.use('/assets', express_1.default.static(path.join(__dirname, 'assets')));
// Simple logger
app.use((req, _res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});
function authMiddleware(req, res, next) {
    const header = req.headers.authorization;
    if (!header)
        return res.status(401).json({ error: 'Missing Authorization header' });
    const token = header.replace(/^Bearer\s+/, '');
    try {
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET || 'devsecret');
        req.user = decoded;
        return next();
    }
    catch (e) {
        return res.status(401).json({ error: 'Invalid token' });
    }
}
function requireRole(roles) {
    return (req, res, next) => {
        if (!req.user)
            return res.status(401).json({ error: 'Unauthorized' });
        if (!roles.includes(req.user.role))
            return res.status(403).json({ error: 'Forbidden' });
        next();
    };
}
// Schemas
const registerSchema = zod_1.z.object({ email: zod_1.z.string().email(), password: zod_1.z.string().min(6), role: zod_1.z.enum(['admin', 'manager', 'user']).optional() });
const loginSchema = zod_1.z.object({ email: zod_1.z.string().email(), password: zod_1.z.string() });
const taskCreateSchema = zod_1.z.object({ title: zod_1.z.string().min(1), description: zod_1.z.string().optional() });
const taskUpdateSchema = zod_1.z.object({ title: zod_1.z.string().min(1).optional(), description: zod_1.z.string().optional(), status: zod_1.z.enum(['pending', 'in_progress', 'done']).optional() });
// Auth routes
app.post('/api/auth/register', (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.flatten() });
    const { email, password, role } = parsed.data;
    try {
        const roleName = role || 'user';
        const roleResult = yield (0, database_1.query)('SELECT id FROM roles WHERE name = $1', [roleName]);
        if (roleName !== 'user' && roleResult.rowCount === 0)
            return res.status(400).json({ error: 'Role not allowed' });
        const roleId = roleResult.rows[0].id;
        const hash = yield bcryptjs_1.default.hash(password, 10);
        const inserted = yield (0, database_1.query)('INSERT INTO users (email, password_hash, role_id) VALUES ($1,$2,$3) RETURNING id, role_id', [email, hash, roleId]);
        const token = jsonwebtoken_1.default.sign({ userId: inserted.rows[0].id, role: roleName }, process.env.JWT_SECRET || 'devsecret', { expiresIn: '1h' });
        res.json({ token });
    }
    catch (e) {
        if (/(unique)/i.test(e.message))
            return res.status(409).json({ error: 'Email already registered' });
        console.error(e);
        res.status(500).json({ error: 'Registration failed' });
    }
}));
app.post('/api/auth/login', (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.flatten() });
    const { email, password } = parsed.data;
    try {
        const result = yield (0, database_1.query)(`SELECT u.id, u.password_hash, u.role_id, r.name as role FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.email=$1`, [email]);
        if (result.rowCount === 0)
            return res.status(401).json({ error: 'Invalid credentials' });
        const user = result.rows[0];
        const ok = yield bcryptjs_1.default.compare(password, user.password_hash);
        if (!ok)
            return res.status(401).json({ error: 'Invalid credentials' });
        const token = jsonwebtoken_1.default.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET || 'devsecret', { expiresIn: '1h' });
        res.json({ token });
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Login failed' });
    }
}));
// Task routes
app.get('/api/tasks', authMiddleware, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c;
    try {
        let rows;
        if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) === 'admin' || ((_b = req.user) === null || _b === void 0 ? void 0 : _b.role) === 'manager') {
            rows = (yield (0, database_1.query)('SELECT * FROM tasks ORDER BY created_at DESC')).rows;
        }
        else {
            rows = (yield (0, database_1.query)('SELECT * FROM tasks WHERE owner_id=$1 ORDER BY created_at DESC', [(_c = req.user) === null || _c === void 0 ? void 0 : _c.userId])).rows;
        }
        res.json(rows);
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to fetch tasks' });
    }
}));
app.post('/api/tasks', authMiddleware, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const parsed = taskCreateSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.flatten() });
    try {
        const { title, description } = parsed.data;
        const inserted = yield (0, database_1.query)('INSERT INTO tasks (title, description, owner_id) VALUES ($1,$2,$3) RETURNING *', [title, description || null, req.user.userId]);
        res.status(201).json(inserted.rows[0]);
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to create task' });
    }
}));
app.put('/api/tasks/:id', authMiddleware, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const parsed = taskUpdateSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.flatten() });
    const id = Number(req.params.id);
    try {
        const existing = yield (0, database_1.query)('SELECT * FROM tasks WHERE id=$1', [id]);
        if (existing.rowCount === 0)
            return res.status(404).json({ error: 'Not found' });
        const task = existing.rows[0];
        if (req.user.role === 'user' && task.owner_id !== req.user.userId)
            return res.status(403).json({ error: 'Forbidden' });
        const fields = [];
        const values = [];
        let idx = 1;
        for (const [k, v] of Object.entries(parsed.data)) {
            fields.push(`${k}=$${idx++}`);
            values.push(v);
        }
        values.push(id);
        const updated = yield (0, database_1.query)(`UPDATE tasks SET ${fields.join(',')}, updated_at=now() WHERE id=$${idx} RETURNING *`, values);
        res.json(updated.rows[0]);
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to update task' });
    }
}));
app.delete('/api/tasks/:id', authMiddleware, (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const id = Number(req.params.id);
    try {
        const existing = yield (0, database_1.query)('SELECT * FROM tasks WHERE id=$1', [id]);
        if (existing.rowCount === 0)
            return res.status(404).json({ error: 'Not found' });
        const task = existing.rows[0];
        if (req.user.role === 'user' && task.owner_id !== req.user.userId)
            return res.status(403).json({ error: 'Forbidden' });
        yield (0, database_1.query)('DELETE FROM tasks WHERE id=$1', [id]);
        res.status(204).end();
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to delete task' });
    }
}));
app.get('/api', (_req, res) => {
    res.send({ message: 'Task Management API' });
});
// Startup
function start() {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        yield (0, database_1.migrate)();
        const port = process.env.PORT || 3333;
        app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
    });
}
start().catch((e) => {
    console.error('Failed to start server', e);
    process.exit(1);
});

})();

/******/ })()
;