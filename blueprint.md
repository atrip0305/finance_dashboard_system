# Master Blueprint: Finance Dashboard Backend

## 1. Project Overview
A production-grade NestJS backend for financial management using a modular layered architecture (Controller -> Service -> Prisma/Repository).

## 2. Tech Stack
- **Framework:** NestJS (TypeScript)
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** Passport.js + JWT (Stateless)
- **Validation:** class-validator + class-transformer (DTO-based)
- **Documentation:** Swagger (OpenAPI) at `/api/docs`

## 3. Database Schema (Prisma)
- **User**
    - `id`: UUID (Primary Key)
    - `email`: String (Unique)
    - `password`: String (Hashed with bcrypt)
    - `role`: Role Enum (ADMIN, ANALYST, VIEWER)
    - `isActive`: Boolean (Default: true)
    - `createdAt`: DateTime
- **FinancialRecord**
    - `id`: UUID (Primary Key)
    - `amount`: Float
    - `type`: RecordType Enum (INCOME, EXPENSE)
    - `category`: String
    - `date`: DateTime
    - `notes`: String (Optional)
    - `userId`: UUID (Relation to User)
    - `deletedAt`: DateTime (Optional - for Soft Deletes)

## 4. RBAC Permission Matrix (Strict Enforcement)
| Feature | Admin | Analyst | Viewer |
| :--- | :--- | :--- | :--- |
| **Manage Users** | Full Access | No Access | No Access |
| **Create/Edit Records**| Full Access | No Access | No Access |
| **Delete Records** | Soft Delete | No Access | No Access |
| **View Analytics** | Full Access | Full Access | No Access |
| **View Records** | Full Access | Full Access | Read-Only |

## 5. API Design & Requirements

### Auth & Users
- `POST /auth/register` & `POST /auth/login`
- `GET /users`: Admin only.
- `PATCH /users/:id`: Toggle `isActive` or change `role`.

### Financial Records
- `GET /records`: Support pagination (`page`, `limit`) and filters (`type`, `category`, `startDate`, `endDate`).
- `POST /records`: Admin only. Validate `amount > 0`.
- `DELETE /records/:id`: Implement as a Soft Delete (set `deletedAt`).

### Analytics (Logic Specs)
- `GET /analytics/summary`: Return `{ totalIncome, totalExpense, netBalance }`.
- `GET /analytics/categories`: Return sum of amounts grouped by `category`.
- `GET /analytics/trends`: Return data grouped by month for the current year.

## 6. Implementation Standards
1. **Error Handling:** Use a Global Exception Filter. Return standard `{ statusCode, message, timestamp, path }` objects.
2. **Security:** Use `RolesGuard` and `AuthGuard`. Passwords must never be returned in JSON responses.
3. **Validation:** All incoming requests must use DTOs. Use `Whitelist: true` in the Global Validation Pipe to strip unknown properties.
4. **Prisma:** Use Prisma Middleware or logic in Services to exclude records where `deletedAt` is not null.

### Critical Logic Rules for Implementation:
1. **Ownership:** All FinancialRecord queries must filter by `userId` (except for ADMIN).
2. **Soft Delete:** If `deletedAt` is present, the 'Delete' operation must update this timestamp instead of removing the row. All 'Find' queries must exclude records where `deletedAt` is NOT NULL.
3. **Password Security:** Use `@Exclude()` in the User Entity/DTO to ensure the password hash is never returned in API responses.
4. **Recent Activity:** The 'Recent Activity' endpoint should return the 5 most recent transactions sorted by date.