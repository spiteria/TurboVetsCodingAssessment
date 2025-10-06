/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import express, { Request, Response, NextFunction } from 'express';
import * as path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { migrate, query } from 'database';

dotenv.config();

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || '*'}));
app.use(express.json());
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// Simple logger
app.use((req, _res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// RBAC helpers
type Role = 'admin' | 'manager' | 'user';
interface JwtPayload { userId: number; role: Role; }

function authMiddleware(req: Request & { user?: JwtPayload }, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Missing Authorization header' });
  const token = header.replace(/^Bearer\s+/, '');
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'devsecret') as JwtPayload;
    req.user = decoded;
    return next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function requireRole(roles: Role[]) {
  return (req: Request & { user?: JwtPayload }, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}

// Schemas
const registerSchema = z.object({ email: z.string().email(), password: z.string().min(6), role: z.enum(['admin','manager','user']).optional() });
const loginSchema = z.object({ email: z.string().email(), password: z.string() });
const taskCreateSchema = z.object({ title: z.string().min(1), description: z.string().optional() });
const taskUpdateSchema = z.object({ title: z.string().min(1).optional(), description: z.string().optional(), status: z.enum(['pending','in_progress','done']).optional() });

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { email, password, role } = parsed.data;
  try {
    const roleName = role || 'user';
    const roleResult = await query<{ id: number }>('SELECT id FROM roles WHERE name = $1', [roleName]);
    if (roleName !== 'user' && roleResult.rowCount === 0) return res.status(400).json({ error: 'Role not allowed' });
    const roleId = roleResult.rows[0].id;
    const hash = await bcrypt.hash(password, 10);
    const inserted = await query<{ id: number; role_id: number }>('INSERT INTO users (email, password_hash, role_id) VALUES ($1,$2,$3) RETURNING id, role_id', [email, hash, roleId]);
    const token = jwt.sign({ userId: inserted.rows[0].id, role: roleName }, process.env.JWT_SECRET || 'devsecret', { expiresIn: '1h' });
    res.json({ token });
  } catch (e: any) {
    if (/(unique)/i.test(e.message)) return res.status(409).json({ error: 'Email already registered' });
    console.error(e);
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { email, password } = parsed.data;
  try {
    const result = await query<{ id: number; password_hash: string; role_id: number; role: string }>(`SELECT u.id, u.password_hash, u.role_id, r.name as role FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.email=$1`, [email]);
    if (result.rowCount === 0) return res.status(401).json({ error: 'Invalid credentials' });
    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET || 'devsecret', { expiresIn: '1h' });
    res.json({ token });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Task routes
app.get('/api/tasks', authMiddleware, async (req: Request & { user?: JwtPayload }, res) => {
  try {
    let rows;
    if (req.user?.role === 'admin' || req.user?.role === 'manager') {
      rows = (await query('SELECT * FROM tasks ORDER BY created_at DESC')).rows;
    } else {
      rows = (await query('SELECT * FROM tasks WHERE owner_id=$1 ORDER BY created_at DESC', [req.user?.userId])).rows;
    }
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

app.post('/api/tasks', authMiddleware, async (req: Request & { user?: JwtPayload }, res) => {
  const parsed = taskCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const { title, description } = parsed.data;
    const inserted = await query('INSERT INTO tasks (title, description, owner_id) VALUES ($1,$2,$3) RETURNING *', [title, description || null, req.user!.userId]);
    res.status(201).json(inserted.rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

app.put('/api/tasks/:id', authMiddleware, async (req: Request & { user?: JwtPayload }, res) => {
  const parsed = taskUpdateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const id = Number(req.params.id);
  try {
    const existing = await query('SELECT * FROM tasks WHERE id=$1', [id]);
    if (existing.rowCount === 0) return res.status(404).json({ error: 'Not found' });
    const task = existing.rows[0];
    if (req.user!.role === 'user' && task.owner_id !== req.user!.userId) return res.status(403).json({ error: 'Forbidden' });
    const fields: string[] = []; const values: any[] = []; let idx = 1;
    for (const [k,v] of Object.entries(parsed.data)) { fields.push(`${k}=$${idx++}`); values.push(v); }
    values.push(id);
    const updated = await query(`UPDATE tasks SET ${fields.join(',')}, updated_at=now() WHERE id=$${idx} RETURNING *`, values);
    res.json(updated.rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

app.delete('/api/tasks/:id', authMiddleware, async (req: Request & { user?: JwtPayload }, res) => {
  const id = Number(req.params.id);
  try {
    const existing = await query('SELECT * FROM tasks WHERE id=$1', [id]);
    if (existing.rowCount === 0) return res.status(404).json({ error: 'Not found' });
    const task = existing.rows[0];
    if (req.user!.role === 'user' && task.owner_id !== req.user!.userId) return res.status(403).json({ error: 'Forbidden' });
    await query('DELETE FROM tasks WHERE id=$1', [id]);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

app.get('/api', (_req, res) => {
  res.send({ message: 'Task Management API' });
});

// Startup
async function start() {
  await migrate();
  const port = process.env.PORT || 3333;
  app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
}

start().catch((e) => {
  console.error('Failed to start server', e);
  process.exit(1);
});
