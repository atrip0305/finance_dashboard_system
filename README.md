# 💰 Finance Dashboard — Backend API

### Why I Built This
Let’s be honest: tracking money is usually a headache. Most of us have stared at a bank statement or a messy spreadsheet wondering where the "miscellaneous" expenses went. I built this project because I wanted to see if I could turn that chaos into a structured, secure, and actually useful system.

My goal wasn't just to make a CRUD app. I wanted to tackle the "real-world" stuff that tutorials usually skip:
* **The Trust Issue:** How do you ensure an Analyst can see trends but can't accidentally delete the CEO's records? (Enter: **RBAC**)
* **The "Oops" Factor:** How do you handle a user hitting 'delete' by mistake without losing data forever? (Enter: **Soft Deletes**)
* **The Big Picture:** How do you transform thousands of raw transactions into a 5-second dashboard summary? (Enter: **Prisma Aggregations**)

This backend is my take on a production-ready financial engine—built to be fast, locked-down, and clean enough for a frontend to love.

---

## 🛠 The Tech Stack: My Reasoning

| Technology | Why I Chose It |
| :--- | :--- |
| **NestJS 11** | I wanted a modular "Lego-brick" architecture that doesn't turn into spaghetti as the app grows. |
| **Prisma 7** | Type-safety is a lifesaver. If I change a database column, I want my code to tell me exactly what I broke before I even hit "save." |
| **PostgreSQL** | When it comes to people's money, ACID compliance and relational integrity aren't optional. |
| **JWT + Passport** | Stateless security. It's the industry standard for a reason—it keeps the server light and the users secure. |

---

## 🗂 Project Structure

```text
src/
├── analytics/         # Phase 4 — Aggregation & Dashboard Logic
├── auth/              # JWT Register / Login & Passport Strategies
├── common/            # Shared Decorators, Guards, and Enums
├── finance/           # Financial Records CRUD & Ownership Logic
├── prisma/            # Database Connection & Global Service
└── users/             # User Profile & Role Management

---

## 📋 Table of Contents

- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Database Setup](#-database-setup)
- [Running the Server](#-running-the-server)
- [API Reference](#-api-reference)
- [Role-Based Access Control](#-role-based-access-control)
- [Key Features](#-key-features)
- [Testing the JWT Flow](#-testing-the-jwt-flow)


## 🗂 Project Structure

```
src/
├── analytics/          # Phase 4 — Aggregation endpoints
│   ├── dto/
│   │   └── analytics-response.dto.ts
│   ├── analytics.controller.ts
│   ├── analytics.module.ts
│   └── analytics.service.ts
├── auth/               # JWT register / login
│   ├── dto/
│   ├── auth.controller.ts
│   ├── auth.module.ts
│   ├── auth.service.ts
│   └── jwt.strategy.ts
├── common/             # Shared building blocks
│   ├── decorators/     # @Roles()
│   ├── enums/          # Role enum (ADMIN | ANALYST | VIEWER)
│   └── guards/         # JwtAuthGuard, RolesGuard
├── finance/            # Financial records CRUD
│   ├── dto/
│   ├── finance.controller.ts
│   ├── finance.module.ts
│   └── finance.service.ts
├── prisma/             # PrismaService (global module)
│   ├── prisma.module.ts
│   └── prisma.service.ts
├── users/              # User management (Admin only)
│   ├── dto/
│   ├── users.controller.ts
│   ├── users.module.ts
│   └── users.service.ts
├── app.module.ts
└── main.ts
prisma/
└── schema.prisma       # Database schema & migrations
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v22 or later
- **PostgreSQL** instance (local or cloud — e.g. Supabase, Neon, Railway)
- **npm** v10+

### 1. Clone & Install

```bash
git clone <repository-url>
cd finance_dashboard_system
npm install
```

---

## 🔑 Environment Variables

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

`.env` template:

```env
# ── Database ──────────────────────────────────────────────────────────────────
# Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public
DATABASE_URL="postgresql://postgres:password@localhost:5432/finance_dashboard?schema=public"

# ── JWT ───────────────────────────────────────────────────────────────────────
# Use a strong random secret — minimum 32 characters recommended
JWT_SECRET="REPLACE_WITH_A_STRONG_RANDOM_SECRET"
JWT_EXPIRES_IN="1d"

# ── Application ───────────────────────────────────────────────────────────────
PORT=3000
NODE_ENV=development
```

> **Never commit your `.env` file.** It is already listed in `.gitignore`.

---

## 🗄 Database Setup

Run Prisma migrations to create all tables:

```bash
npx prisma migrate dev --name init
```

To inspect the database visually via Prisma Studio:

```bash
npx prisma studio
```

To reset the database during development (⚠️ destructive):

```bash
npx prisma migrate reset
```

---

## ▶️ Running the Server

```bash
# Development (watch mode — auto-restarts on file changes)
npm run start:dev

# Production
npm run build
npm run start:prod
```

Once running:

| Resource | URL |
|---|---|
| **API Base** | `http://localhost:3000` |
| **Swagger UI** | `http://localhost:3000/api/docs` |

---

## 📡 API Reference

All protected routes require a `Authorization: Bearer <token>` header. The interactive Swagger UI at `/api/docs` includes an **Authorize** button to set your token globally.

### 🔐 Auth

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | None | Register a new user. Returns a JWT immediately. |
| `POST` | `/auth/login` | None | Login with email & password. Returns a JWT. |

**Register body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Login response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

### 👤 Users

> All endpoints require **Admin** role.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/users` | Admin | Retrieve a list of all registered users. |
| `PATCH` | `/users/:id` | Admin | Update a user's `role` or toggle their `isActive` status. |

---

### 📁 Financial Records

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/records` | Admin | Create a new financial record (`amount > 0` enforced). |
| `GET` | `/records` | All | List records. Supports pagination (`page`, `limit`) and filters (`type`, `category`, `startDate`, `endDate`). |
| `GET` | `/records/:id` | All | Retrieve a single record by ID. |
| `PATCH` | `/records/:id` | Admin | Update an existing record. |
| `DELETE` | `/records/:id` | Admin | **Soft-delete** — sets `deletedAt` timestamp; row is never removed from the DB. |

**Supported query parameters for `GET /records`:**

| Parameter | Type | Example |
|---|---|---|
| `page` | number | `1` |
| `limit` | number | `20` |
| `type` | `INCOME` \| `EXPENSE` | `EXPENSE` |
| `category` | string | `Groceries` |
| `startDate` | ISO 8601 | `2025-01-01` |
| `endDate` | ISO 8601 | `2025-12-31` |

---

### 📊 Analytics

> All endpoints require **Admin** or **Analyst** role. Viewers receive `403 Forbidden`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/analytics/summary` | Admin, Analyst | Returns `totalIncome`, `totalExpense`, `netBalance` (all 2 d.p.). |
| `GET` | `/analytics/category` | Admin, Analyst | Returns amounts grouped by `(category, type)`, sorted by total descending. |
| `GET` | `/analytics/trends` | Admin, Analyst | Returns monthly income/expense totals for the **current calendar year**. |

**`GET /analytics/summary` response:**
```json
{
  "totalIncome": 15000.50,
  "totalExpense": 8200.75,
  "netBalance": 6799.75
}
```

**`GET /analytics/category` response:**
```json
{
  "data": [
    { "category": "Salary",    "type": "INCOME",  "total": 12000.00 },
    { "category": "Groceries", "type": "EXPENSE",  "total": 1850.25 }
  ]
}
```

**`GET /analytics/trends` response:**
```json
{
  "data": [
    { "year": 2025, "month": 1, "type": "INCOME",  "total": 5000.00 },
    { "year": 2025, "month": 1, "type": "EXPENSE", "total": 2100.50 },
    { "year": 2025, "month": 2, "type": "INCOME",  "total": 4800.00 }
  ]
}
```

---

## 🛡 Role-Based Access Control

The system has three roles assigned at registration and modifiable by an Admin.

| Feature | Admin | Analyst | Viewer |
|---|:---:|:---:|:---:|
| Register / Login | ✅ | ✅ | ✅ |
| Create records | ✅ | ❌ | ❌ |
| Update records | ✅ | ❌ | ❌ |
| Delete records (soft) | ✅ | ❌ | ❌ |
| View records (all users) | ✅ | ❌ | ❌ |
| View records (own only) | ✅ | ✅ | ✅ |
| View analytics | ✅ | ✅ | ❌ |
| Manage users | ✅ | ❌ | ❌ |

> **Enforcement is dual-layer:** the `RolesGuard` rejects unauthorised roles at the HTTP layer *before* any service logic executes. The service layer additionally scopes database queries by `userId` as a defence-in-depth safety net.

---

## ✨ Key Features

### Soft Delete

Records are **never physically deleted** from the database. A `DELETE /records/:id` request sets the `deletedAt` timestamp on the row. All subsequent `SELECT` queries — including analytics — automatically filter with `WHERE "deletedAt" IS NULL`, making deleted records invisible to the API while preserving audit history in the database.

### Ownership-Based Filtering

Financial record visibility is automatically scoped based on the caller's role:

- **Admin** — sees every record across all users.
- **Analyst / Viewer** — can only see records belonging to their own `userId`.

This filtering happens at the Prisma query level (`where: { userId: user.id }`), not in application memory, ensuring it cannot be bypassed.

### Analytics Data Scope

Analytics endpoints follow the same ownership rules:

- **Admin / Analyst** — aggregations run **globally** across all users' records using `prisma.financialRecord.aggregate` and `$queryRaw`.
- All monetary values are rounded to **exactly 2 decimal places** before sending the response.

### Security Practices

- Passwords are hashed with **bcrypt** (10 salt rounds) and **never returned** in any API response.
- JWTs are **stateless** and signed with a configurable `JWT_SECRET`. Tokens expire after `JWT_EXPIRES_IN` (default: 1 day).
- The global `ValidationPipe` runs in `whitelist: true` + `forbidNonWhitelisted: true` mode — any unknown property in a request body is stripped and rejected.

---

## 🧪 Testing the JWT Flow

### Step 1 — Register

```http
POST /auth/register
Content-Type: application/json

{
  "email": "admin@zorvyn.dev",
  "password": "SecurePass123"
}
```

Response:
```json
{ "access_token": "<your-jwt-here>" }
```

### Step 2 — Login (subsequent sessions)

```http
POST /auth/login
Content-Type: application/json

{
  "email": "admin@zorvyn.dev",
  "password": "SecurePass123"
}
```

### Step 3 — Use the Token

Add the token to every protected request:

```http
Authorization: Bearer <your-jwt-here>
```

### Using Swagger UI

1. Navigate to `http://localhost:3000/api/docs`
2. Click **Authorize** (🔒 icon, top right)
3. Paste your token (without the `Bearer ` prefix — Swagger adds it automatically)
4. All protected endpoints are now unlocked for interactive testing

### Using Postman / curl

```bash
# Get analytics summary
curl -X GET http://localhost:3000/analytics/summary \
  -H "Authorization: Bearer <your-jwt-here>"

# Create a record (Admin token required)
curl -X POST http://localhost:3000/records \
  -H "Authorization: Bearer <your-admin-jwt>" \
  -H "Content-Type: application/json" \
  -d '{"amount": 5000, "type": "INCOME", "category": "Salary", "date": "2025-04-01"}'
```

---

## 📜 Available Scripts

```bash
npm run start:dev      # Start in watch mode
npm run start:prod     # Start compiled production build
npm run build          # Compile TypeScript → dist/
npm run lint           # ESLint with auto-fix
npm run test           # Unit tests (Jest)
npm run test:cov       # Unit tests with coverage report
npm run test:e2e       # End-to-end tests
```

---

## 📄 License

UNLICENSED — Private project.
