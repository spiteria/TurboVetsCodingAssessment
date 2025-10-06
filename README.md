# Task Management Monorepo (Nx)

A secure task management application with:
- React + TypeScript frontend (Vite)
- Node.js + Express + TypeScript backend (REST)
- PostgreSQL database (pg) via shared `database` library
- Role Based Access Control (RBAC) with roles: admin, manager, user
- JWT authentication, bcrypt password hashing, schema validation (zod)
- Helmet, CORS hardening

## Quick Start

1. Copy environment file
```
cp .env.example .env
```
Adjust `DATABASE_URL` and `JWT_SECRET`.

2. Start Postgres (example with Docker):
```
docker run --name tasks-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=tasks -p 5432:5432 -d postgres:16
```

3. Install dependencies:
```
npm install
```

4. Run backend:
```
npx nx serve backend
```

5. Run frontend (new terminal):
```
npx nx serve frontend
```

6. Open http://localhost:5173 (or printed Vite port) and register then manage tasks.

## RBAC Semantics
- user: CRUD only own tasks
- manager: Read all tasks, CRUD own tasks
- admin: Read all tasks, full CRUD on all tasks (via future enhancement endpoints)

Deletion & update of others' tasks currently restricted to admin/manager via owner check logic; user limited to own tasks.

## Directory Highlights
- `backend/src/main.ts` Express server + routes
- `database/src/lib/database.ts` Pool + migrations
- `libs/src/lib/models.ts` Shared DTOs
- `frontend/src/app/api.ts` API client wrappers
- `frontend/src/app/app.tsx` Minimal UI

## Future Enhancements
- Refresh tokens & logout blacklisting
- Centralized error handling middleware
- Request rate limiting (express-rate-limit)
- More granular permissions table instead of role name conditionals
- OpenAPI spec generation (e.g., with `zod-to-openapi`)
- Vitest / Jest tests for routes & React components
- E2E tests covering RBAC scenarios

## Migrations
Current simple auto-migration is idempotent and runs at server start. For production, consider a tool such as `node-pg-migrate` or `Prisma`.

## Security Notes
- Ensure strong `JWT_SECRET` in production
- Set explicit CORS origins
- Consider HTTPS termination upstream
- Move dynamic role/permission logic to dedicated tables for fine-grained control

---
MIT License
