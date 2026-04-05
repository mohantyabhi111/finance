# Finance Dashboard Backend

A RESTful backend for a multi-role finance dashboard. Supports financial record management, role-based access control, and aggregated analytics.

## Stack

| Layer       | Technology              |
|-------------|-------------------------|
| Runtime     | Node.js 18+             |
| Framework   | Express.js              |
| Database    | SQLite (better-sqlite3) |
| Auth        | JWT (jsonwebtoken)      |
| Validation  | Zod                     |
| Passwords   | bcryptjs                |
| Testing     | Jest + supertest        |

---

## Quick Start

```bash
# 1. Clone & install
git clone https://github.com/your-username/finance-backend.git
cd finance-backend
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — set JWT_SECRET to a long random string

# 3. Initialise database
npm run db:init

# 4. Seed sample data (optional)
npm run db:seed

# 5. Start development server
npm run dev
```

Server starts at `http://localhost:3000`

---

## Environment Variables

| Variable    | Required | Default        | Description                     |
|-------------|----------|----------------|---------------------------------|
| JWT_SECRET  | Yes      | —              | HS256 signing secret (≥32 chars)|
| JWT_EXPIRES | No       | 7d             | Token expiry                    |
| PORT        | No       | 3000           | HTTP server port                |
| NODE_ENV    | No       | development    | Controls log verbosity          |
| DB_PATH     | No       | ./finance.db   | SQLite file path                |

---

## Default Seeded Accounts

| Email                  | Password      | Role    |
|------------------------|---------------|---------|
| admin@finance.dev      | Admin@1234    | admin   |
| analyst@finance.dev    | Analyst@1234  | analyst |
| viewer@finance.dev     | Viewer@1234   | viewer  |

---

## API Reference

**Base URL:** `http://localhost:3000/api/v1`

All responses use the envelope:
```json
{ "success": true, "data": { ... } }
{ "success": false, "error": { "code": "...", "message": "..." } }
```

### Authentication

| Method | Endpoint         | Access | Description              |
|--------|------------------|--------|--------------------------|
| POST   | /auth/register   | Public | Create account           |
| POST   | /auth/login      | Public | Returns JWT token        |

**Register body:**
```json
{ "name": "Jane Smith", "email": "jane@example.com", "password": "SecureP@ss1" }
```

**Login response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGci...",
    "user": { "id": "...", "name": "Jane Smith", "role": "viewer" }
  }
}
```

### Users (Admin only)

| Method | Endpoint              | Description            |
|--------|-----------------------|------------------------|
| GET    | /users                | List all users         |
| GET    | /users/me             | Current user profile   |
| GET    | /users/:id            | Get user by ID         |
| PATCH  | /users/:id/role       | Change role            |
| PATCH  | /users/:id/status     | Activate / deactivate  |

### Financial Records

| Method | Endpoint        | Access          | Description       |
|--------|-----------------|-----------------|-------------------|
| GET    | /records        | all roles       | List with filters |
| GET    | /records/:id    | all roles       | Single record     |
| POST   | /records        | analyst, admin  | Create record     |
| PATCH  | /records/:id    | analyst, admin  | Update record     |
| DELETE | /records/:id    | admin           | Soft delete       |

**Create / update body:**
```json
{
  "amount": 1500.00,
  "type": "income",
  "category": "Salary",
  "date": "2024-03-15",
  "notes": "Q1 bonus"
}
```

**Query parameters for GET /records:**

| Param    | Example        | Description                          |
|----------|----------------|--------------------------------------|
| type     | income         | Filter by income or expense          |
| category | Salary         | Exact category match                 |
| from     | 2024-01-01     | Start date (inclusive, YYYY-MM-DD)   |
| to       | 2024-03-31     | End date (inclusive)                 |
| search   | bonus          | Matches notes and category           |
| page     | 1              | Page number (default 1)              |
| limit    | 20             | Per page, max 100 (default 20)       |
| sort     | date:desc      | date or amount + :asc/:desc          |

### Dashboard

| Method | Endpoint               | Access         | Description              |
|--------|------------------------|----------------|--------------------------|
| GET    | /dashboard/summary     | all roles      | Income, expenses, net    |
| GET    | /dashboard/categories  | all roles      | Totals by category       |
| GET    | /dashboard/trends      | analyst, admin | Monthly trends (12 mo)   |
| GET    | /dashboard/recent      | all roles      | 10 most recent records   |

**Summary response:**
```json
{
  "success": true,
  "data": {
    "totalIncome": 45000.00,
    "totalExpenses": 28500.00,
    "netBalance": 16500.00,
    "recordCount": 42
  }
}
```

---

## Role Permissions

| Action                  | viewer | analyst | admin |
|-------------------------|--------|---------|-------|
| Register / Login        | ✓      | ✓       | ✓     |
| View own profile        | ✓      | ✓       | ✓     |
| List all users          | ✗      | ✗       | ✓     |
| Change user role/status | ✗      | ✗       | ✓     |
| Create record           | ✗      | ✓       | ✓     |
| View records            | ✓      | ✓       | ✓     |
| Update record           | ✗      | ✓       | ✓     |
| Delete record           | ✗      | ✗       | ✓     |
| Dashboard summary       | ✓      | ✓       | ✓     |
| Category breakdown      | ✓      | ✓       | ✓     |
| Monthly trends          | ✗      | ✓       | ✓     |

---

## Project Structure

```
src/
  app.js                  # Express setup, middleware chain
  server.js               # Entry point
  db.js                   # SQLite connection
  db/
    init.js               # Schema initialisation script
    seed.js               # Sample data seeder
  routes/
    auth.routes.js
    users.routes.js
    records.routes.js
    dashboard.routes.js
  services/
    auth.service.js
    user.service.js
    record.service.js
    dashboard.service.js
  middleware/
    auth.middleware.js     # JWT verification
    rbac.middleware.js     # requireRole() factory
    error.middleware.js    # Global error handler
  validators/
    index.js               # All Zod schemas + validate() middleware
  models/
    schema.sql             # CREATE TABLE statements
    errors.js              # Custom error classes
tests/
  helpers.js               # Shared test utilities
  auth.test.js
  records.test.js
  dashboard.test.js
```

---

## Running Tests

```bash
npm test
```

Tests use an **in-memory SQLite database** — no setup required, no side effects on your dev database.

---

## Design Decisions & Tradeoffs

**SQLite over PostgreSQL** — Zero infrastructure for local development. The database layer is isolated to `src/db.js`; swapping to PostgreSQL requires only changing that file and the connection string.

**Soft deletes** — Records are never hard-deleted. `deleted_at IS NULL` is the canonical "active record" filter on every query. This supports audit trails and accidental-delete recovery.

**Aggregation in SQL** — All dashboard summaries use a single SQL query with `SUM(CASE WHEN ...)`. No JavaScript loops, no in-memory grouping.

**RBAC at middleware layer** — Access control is enforced before route handlers execute via `requireRole(...roles)`. Business logic in services never needs to check roles — the guard already rejected unauthorised callers.

**Stateless JWT** — No session table. Token payload carries `{ id, email, role }`. The tradeoff: tokens cannot be revoked before expiry. For production, add a short expiry + refresh token flow.

**Zod validation** — Schemas are co-located in `validators/index.js`. The `validate()` factory middleware replaces `req.body` with the parsed, type-safe result — downstream handlers receive clean data by design.
