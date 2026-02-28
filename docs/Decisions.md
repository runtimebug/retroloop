# Architecture Decisions & Design Rationale

> **Generated**: 2026-02-13
> **Scope**: Full repository audit — backend, frontend, shared-types, infrastructure

---

## Table of Contents

- [1. System-Level Decisions](#1-system-level-decisions)
- [2. Backend Decisions](#2-backend-decisions)
- [3. Frontend Decisions](#3-frontend-decisions)
- [4. Shared Types Decisions](#4-shared-types-decisions)
- [5. Security Decisions](#5-security-decisions)
- [6. Deployment Decisions](#6-deployment-decisions)
- [7. Documentation Gaps](#7-documentation-gaps)

---

## 1. System-Level Decisions

### 1.1 Monorepo with Yarn Workspaces

| Attribute                 | Detail                                                                                                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Use a monorepo with three packages: `apps/back`, `apps/front`, `packages/shared-types`                                                                                  |
| **Reasoning**             | Single repository enables atomic commits across frontend/backend, shared type definitions eliminate API contract drift, unified CI/CD, simplified dependency management |
| **Alternatives Rejected** | Polyrepo (higher coordination cost, type sync burden); Nx/Turborepo (added complexity for a two-app monorepo)                                                           |
| **Files Impacted**        | Root `package.json`, `.yarnrc.yml`, `yarn.lock`                                                                                                                         |
| **Trade-offs**            | Slightly larger clone size; all CI runs for any change (mitigated by concurrency groups)                                                                                |

### 1.2 Technology Stack

| Attribute                 | Detail                                                                                                                                                                                                                                                                                                                                               |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | NestJS 11 (backend), Next.js 16 App Router (frontend), PostgreSQL + Drizzle ORM, Socket.IO, Redis                                                                                                                                                                                                                                                    |
| **Reasoning**             | NestJS provides structured module system, DI, guards, and decorators matching enterprise patterns. Next.js 16 App Router enables server components and streaming. PostgreSQL is the standard for relational data with strong JSON support. Drizzle ORM offers type-safe SQL with zero overhead. Socket.IO handles WebSocket fallbacks automatically. |
| **Alternatives Rejected** | Express (too unstructured for this scale); Prisma (heavier migration overhead, less flexible raw SQL); tRPC (tight coupling, less suitable for WebSocket-heavy architecture); ws library (no fallback, no rooms)                                                                                                                                     |
| **Files Impacted**        | All `package.json` files, `apps/back/src/app.module.ts`, `apps/front/next.config.ts`                                                                                                                                                                                                                                                                 |

### 1.3 Shared Types Package (`@retro/shared-types`)

| Attribute                 | Detail                                                                                                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Separate `packages/shared-types` as a workspace dependency compiled via `tsc --build`                                                                                                             |
| **Reasoning**             | Ensures frontend and backend share identical TypeScript interfaces for API responses, WebSocket events, enums, and DTOs. Compile step (`build-lib`) generates `.d.ts` files consumed by both apps |
| **Alternatives Rejected** | Inline types in each app (drift risk); code generation from OpenAPI (overhead, doesn't cover WebSocket events)                                                                                    |
| **Files Impacted**        | `packages/shared-types/`, all import statements referencing `@retro/shared-types`                                                                                                                 |
| **Dependencies**          | Must be built before either app: `yarn workspace @retro/shared-types build-lib`                                                                                                                   |

### 1.4 Build Order Constraint

| Attribute          | Detail                                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Enforce strict build order: shared-types → backend → frontend                                                         |
| **Reasoning**      | Both apps depend on compiled shared-types output. Frontend build also requires `NEXT_PUBLIC_*` env vars at build time |
| **Files Impacted** | CI workflows (`.github/workflows/ci.yml`), deploy scripts                                                             |

---

## 2. Backend Decisions

### 2.1 Modular Monolith Architecture

| Attribute          | Detail                                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Organize backend as NestJS modules: Auth, Users, Workspaces, Retrospectives, Boards, Cards, Voting, Reactions, ActionItems, Insights, Metrics, Health, Email, EventTracking, Audit, Admin, Growth |
| **Reasoning**      | Each domain has its own module with controller, service, and DTOs. Enables independent testing, clear dependency graph, and potential future extraction to microservices                          |
| **Files Impacted** | `apps/back/src/modules/*/`, `apps/back/src/app.module.ts`                                                                                                                                         |
| **Trade-offs**     | Some cross-module imports needed (e.g., CardsService in GatewaysModule)                                                                                                                           |

### 2.2 Global Repository Pattern

| Attribute                 | Detail                                                                                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Extract data access into a global `RepositoriesModule` with 9 repository classes, using `@Global()` decorator                                                                      |
| **Reasoning**             | Repositories encapsulate all Drizzle ORM queries, providing a clean separation between business logic (services) and data access. Global scope avoids re-importing in every module |
| **Alternatives Rejected** | Inline Drizzle queries in services (poor testability); TypeORM Repository pattern (unnecessary abstraction with Drizzle)                                                           |
| **Files Impacted**        | `apps/back/src/repositories/`, all service files                                                                                                                                   |

### 2.3 WebSocket Gateway Decomposition (7 Handlers)

| Attribute                 | Detail                                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Decompose `RetroGateway` into 7 focused handler classes: Session, Card, Vote, Reaction, Timer, Column, ActionItem                               |
| **Reasoning**             | Gateway file was growing unmanageably. Each handler owns a single domain. Gateway delegates to handlers, maintaining single responsibility      |
| **Alternatives Rejected** | Monolithic gateway (unmaintainable at scale); separate gateways per domain (Socket.IO doesn't support multiple gateways on same namespace well) |
| **Files Impacted**        | `apps/back/src/gateways/retro.gateway.ts`, `apps/back/src/gateways/handlers/*`                                                                  |

### 2.4 WsAuthorizationService for WebSocket Access Control

| Attribute          | Detail                                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Create `WsAuthorizationService` to verify retro/workspace access in WebSocket handlers                                     |
| **Reasoning**      | WebSocket events bypass HTTP middleware (guards, pipes). A dedicated service centralizes access checks for all WS handlers |
| **Files Impacted** | `apps/back/src/gateways/ws-authorization.service.ts`, all handler files                                                    |

### 2.5 Dual-Port Architecture (App + Internal)

| Attribute                 | Detail                                                                                                                     |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Run two NestJS applications: main app on `PORT` (3001) and internal observability on `INTERNAL_PORT` (9090)                |
| **Reasoning**             | Prometheus metrics endpoint (`/metrics`) must never be publicly accessible. Separate port enables firewall-level isolation |
| **Alternatives Rejected** | Same port with auth middleware (metrics scraping tools don't support auth well); separate metrics service (overhead)       |
| **Files Impacted**        | `apps/back/src/main.ts`, `apps/back/src/internal.module.ts`, `apps/back/src/modules/metrics/`                              |

### 2.6 Event Tracking & Audit Modules

| Attribute          | Detail                                                                                                                                                                      |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Separate `EventTrackingModule` (user behavior analytics) from `AuditModule` (security audit trail)                                                                          |
| **Reasoning**      | Different purposes: event tracking feeds growth analytics dashboards; audit logs are for security compliance (GDPR, SOC2). Different retention policies and access patterns |
| **Files Impacted** | `apps/back/src/modules/event-tracking/`, `apps/back/src/modules/audit/`                                                                                                     |

### 2.7 Growth Analytics with Pre-Aggregated Stats

| Attribute          | Detail                                                                                                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Pre-aggregate daily/weekly stats into dedicated `daily_stats` and `weekly_stats` database tables, with a `@nestjs/schedule` cron job                                             |
| **Reasoning**      | Real-time aggregation of growth metrics across millions of events is too slow for dashboard rendering. Pre-aggregation reduces dashboard query time from seconds to milliseconds |
| **Files Impacted** | `apps/back/src/modules/growth/`, database schema (`daily-stats.ts`, `weekly-stats.ts`)                                                                                           |

### 2.8 Optional Redis (Graceful Degradation)

| Attribute          | Detail                                                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Redis is optional for single-instance deployments. If `REDIS_URL` is not set, the app falls back to in-memory rate limiting and no Socket.IO adapter |
| **Reasoning**      | Lowers the barrier for development and small deployments. Redis only becomes required when running multiple backend instances behind a load balancer |
| **Files Impacted** | `apps/back/src/gateways/redis/`, `apps/back/src/gateways/retro.gateway.ts` (onModuleInit)                                                            |

### 2.9 Drizzle ORM over Prisma/TypeORM

| Attribute                 | Detail                                                                                                                                                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Use Drizzle ORM with PostgreSQL dialect, strict mode enabled                                                                                                                     |
| **Reasoning**             | Type-safe SQL queries with zero runtime overhead. Schema defined in TypeScript files. Forward-only migrations with `drizzle-kit`. No query builder abstraction — SQL is explicit |
| **Alternatives Rejected** | Prisma (heavier runtime, separate schema language); TypeORM (decorator-based, less type-safe); raw pg (no type safety)                                                           |
| **Files Impacted**        | `apps/back/src/database/`, `apps/back/drizzle/`, `drizzle.config.ts`                                                                                                             |

---

## 3. Frontend Decisions

### 3.1 Next.js 16 App Router (Server Components)

| Attribute          | Detail                                                                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Decision**       | Use Next.js 16 App Router with route groups: `(auth)`, `(app)`, `(public-app)`, `(admin)`                                                                                |
| **Reasoning**      | Route groups enable different layouts per section (auth pages have no sidebar, admin has sidebar, public-app has minimal chrome). Server Components reduce client bundle |
| **Files Impacted** | `apps/front/app/` directory structure                                                                                                                                    |

### 3.2 SWR for Server State

| Attribute                 | Detail                                                                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Use SWR (stale-while-revalidate) for all REST API data fetching                                                               |
| **Reasoning**             | Automatic caching, revalidation, and focus/reconnect refetching. Lightweight vs React Query. Works well with Next.js patterns |
| **Alternatives Rejected** | React Query/TanStack Query (heavier, more features than needed); raw fetch (no caching)                                       |
| **Files Impacted**        | `apps/front/hooks/api/`, `apps/front/lib/api-client.ts`                                                                       |

### 3.3 WebSocket Context Provider

| Attribute          | Detail                                                                                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Centralize all Socket.IO logic in `WebSocketProvider` context                                                                                                                |
| **Reasoning**      | Single connection per client, shared across all components. Provider manages join/leave, reconnection, and event subscriptions. Components consume via `useWebSocket()` hook |
| **Files Impacted** | `apps/front/contexts/websocket-context.tsx`, retro board components                                                                                                          |

### 3.4 Framer Motion for Animations

| Attribute          | Detail                                                                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Use Framer Motion with centralized animation variants in `lib/animations.ts`                                                                                   |
| **Reasoning**      | Declarative animations with React integration. `useReducedMotion` hook respects user accessibility preferences. Animation variants keep motion definitions DRY |
| **Files Impacted** | `apps/front/lib/animations.ts`, various components                                                                                                             |
| **Note**           | Several animation variants are currently unused — see Dead Code Audit                                                                                          |

### 3.5 Custom `useForm` Hook over Formik/React Hook Form

| Attribute                 | Detail                                                                                                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Build custom `useForm` hook with validation rules                                                                                                        |
| **Reasoning**             | Simpler API for the forms in this app. No external dependency. Validation rules defined inline or via validation utility functions in `lib/validations/` |
| **Alternatives Rejected** | React Hook Form (overhead for simple forms); Formik (heavier)                                                                                            |
| **Files Impacted**        | `apps/front/hooks/use-form.ts`, `apps/front/lib/validations/`                                                                                            |

### 3.6 Radix UI for Accessible Primitives

| Attribute          | Detail                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| **Decision**       | Use Radix UI for Dialog, Dropdown Menu, and Tooltip primitives                                               |
| **Reasoning**      | Fully accessible, unstyled components that integrate with Tailwind CSS. WCAG 2.1 AA compliant out of the box |
| **Files Impacted** | `apps/front/components/ui/modal.tsx`, `apps/front/components/ui/dropdown-menu.tsx`                           |

### 3.7 Direct Lucide Icon Imports (No Barrel)

| Attribute          | Detail                                                                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Import icons directly from `lucide-react/dist/esm/icons/*` instead of barrel import                                                 |
| **Reasoning**      | Barrel imports from `lucide-react` pull in all 1000+ icons, dramatically increasing bundle size. Direct imports enable tree-shaking |
| **Files Impacted** | All component files using icons                                                                                                     |

### 3.8 Undo/Redo System (30-Second Window)

| Attribute          | Detail                                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Implement `useUndo` hook with a 30-second undo window and toast notification                                         |
| **Reasoning**      | Card deletion is destructive. A time-limited undo window provides safety without the complexity of a full undo stack |
| **Files Impacted** | `apps/front/hooks/use-undo.ts`, retro board page                                                                     |

---

## 4. Shared Types Decisions

### 4.1 Single Source of Truth for API Contracts

| Attribute       | Detail                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| **Decision**    | All API response types, WebSocket events, and enums defined in `@retro/shared-types`                         |
| **Reasoning**   | Prevents type drift between frontend and backend. Breaking changes are caught at compile time                |
| **Known Issue** | Admin types are currently duplicated in `apps/back/src/modules/admin/admin.service.ts` — see Dead Code Audit |

### 4.2 WebSocket Event Typing

| Attribute          | Detail                                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| **Decision**       | Define `ClientToServerEvents` and `ServerToClientEvents` interfaces in shared-types                         |
| **Reasoning**      | Type-safe Socket.IO: both frontend `useWebSocket` and backend gateway handlers use the same event contracts |
| **Files Impacted** | `packages/shared-types/src/events/websocket-events.ts`                                                      |

### 4.3 PaginatedResponse as Standard Pagination Type

| Attribute       | Detail                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Decision**    | Use `PaginatedResponse<T>` with `{ data: T[], meta: { total, page, limit, totalPages, hasNextPage, hasPreviousPage } }` |
| **Reasoning**   | Rich metadata enables frontend pagination controls without extra computation                                            |
| **Known Issue** | Legacy `PaginatedResult<T>` (different structure) still exported with `@deprecated` tag                                 |

---

## 5. Security Decisions

### 5.1 JWT in httpOnly Cookies

| Attribute          | Detail                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Store JWT access token in httpOnly, sameSite=strict cookies instead of localStorage                            |
| **Reasoning**      | Prevents XSS-based token theft. httpOnly cookies are inaccessible to JavaScript. sameSite=strict prevents CSRF |
| **Files Impacted** | `apps/back/src/modules/auth/`, cookie-parser middleware in `main.ts`                                           |

### 5.2 JWT Secret Validation at Startup

| Attribute          | Detail                                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Reject weak JWT_SECRET values ("change-me", "secret", etc.) and enforce 32+ character minimum via Joi validation |
| **Reasoning**      | Prevents accidentally deploying with insecure defaults                                                           |
| **Files Impacted** | `apps/back/src/app.module.ts` (Joi validation schema)                                                            |

### 5.3 Helmet Security Headers

| Attribute          | Detail                                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| **Decision**       | Apply Helmet middleware globally for security headers (X-Content-Type-Options, X-Frame-Options, etc.) |
| **Files Impacted** | `apps/back/src/main.ts`                                                                               |

### 5.4 Rate Limiting (Dual Layer)

| Attribute          | Detail                                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Apply `@nestjs/throttler` at HTTP level (100 req/min general) and `WsRateLimitGuard` at WebSocket level                       |
| **Reasoning**      | Prevents abuse on both REST and real-time channels. WebSocket rate limiter uses Redis when available, falls back to in-memory |
| **Files Impacted** | `apps/back/src/app.module.ts`, `apps/back/src/gateways/guards/ws-rate-limit.guard.ts`                                         |

### 5.5 Input Validation (ValidationPipe + class-validator)

| Attribute          | Detail                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------- |
| **Decision**       | Global `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true`           |
| **Reasoning**      | Strips unknown properties and rejects unexpected fields. Prevents mass assignment attacks |
| **Files Impacted** | `apps/back/src/main.ts`, all DTO classes                                                  |

### 5.6 CORS with Explicit Origin

| Attribute          | Detail                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------- |
| **Decision**       | CORS restricted to `FRONTEND_URL` with `credentials: true`                               |
| **Reasoning**      | Prevents cross-origin requests from unauthorized domains. Required for cookie-based auth |
| **Files Impacted** | `apps/back/src/main.ts`                                                                  |

### 5.7 Sanitized Error Responses (AllExceptionsFilter)

| Attribute          | Detail                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Global exception filter that sanitizes error responses, hiding internal stack traces in production                  |
| **Reasoning**      | Prevents information leakage. Internal errors return generic messages; validation errors return field-level details |
| **Files Impacted** | `apps/back/src/common/filters/all-exceptions.filter.ts`                                                             |

### 5.8 Structured Logging with Sensitive Data Redaction

| Attribute          | Detail                                                                               |
| ------------------ | ------------------------------------------------------------------------------------ |
| **Decision**       | Use Pino with redact paths for `authorization`, `cookie`, `password`, `token` fields |
| **Reasoning**      | Prevents secrets from appearing in logs. Correlation IDs enable request tracing      |
| **Files Impacted** | `apps/back/src/app.module.ts` (LoggerModule config)                                  |

### 5.9 Maintenance Mode Guard

| Attribute          | Detail                                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| **Decision**       | Global `MaintenanceModeGuard` returns 503 when system is under maintenance                                  |
| **Reasoning**      | Allows admin to toggle maintenance mode for deployments or emergency shutdowns without stopping the process |
| **Files Impacted** | `apps/back/src/common/guards/maintenance-mode.guard.ts`, `apps/back/src/main.ts`                            |

---

## 6. Deployment Decisions

### 6.1 Single VPS with Cloudflare Tunnel

| Attribute                 | Detail                                                                                                                                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Deploy to a single Ubuntu VPS using Cloudflare Tunnel (no public ports except SSH)                                                                                    |
| **Reasoning**             | VPS IP is never exposed in DNS. Zero open HTTP ports. Free DDoS protection via Cloudflare edge. Simpler than container orchestration for a single-instance deployment |
| **Alternatives Rejected** | Docker Compose (heavier for single VPS); Kubernetes (overkill); Vercel + Railway (split deployment complexity)                                                        |
| **Files Impacted**        | `docs/DEPLOYMENT.md`, `.github/workflows/deploy.yml`                                                                                                                  |

### 6.2 systemd Services (Not Docker)

| Attribute          | Detail                                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Run backend and frontend as systemd services (`retro-backend.service`, `retro-frontend.service`)                                                                                      |
| **Reasoning**      | Native process management with auto-restart, resource limits (MemoryMax, CPUQuota), security hardening (NoNewPrivileges, ProtectSystem=strict). Simpler than Docker for single-server |
| **Files Impacted** | `docs/DEPLOYMENT.md` (service unit files)                                                                                                                                             |

### 6.3 Nginx Reverse Proxy

| Attribute          | Detail                                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| **Decision**       | Nginx proxies frontend (:3000) and backend (:3001) on port 80, with WebSocket upgrade support                                 |
| **Reasoning**      | Rate limiting, gzip compression, static asset caching, WebSocket proxy with 24hr timeout. Cloudflare Tunnel connects to Nginx |
| **Files Impacted** | `docs/DEPLOYMENT.md` (Nginx config)                                                                                           |

### 6.4 CI/CD: GitHub Actions → SSH Deploy

| Attribute                 | Detail                                                                                                                                              |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Decision**              | Push to `master` triggers CI (lint, types, tests, e2e, build) then deploys via SSH                                                                  |
| **Reasoning**             | Simple, reliable. CI gates ensure only passing code deploys. SSH deploy runs the same commands a manual deploy would. Health check verifies success |
| **Alternatives Rejected** | Docker image push + pull (heavier); Webhook-based deploy (less reliable)                                                                            |
| **Files Impacted**        | `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`                                                                                          |

### 6.5 Telegram Notifications for Deploys

| Attribute          | Detail                                                                    |
| ------------------ | ------------------------------------------------------------------------- |
| **Decision**       | Optional Telegram notifications on deploy success/failure                 |
| **Reasoning**      | Immediate team awareness. Skipped gracefully if secrets aren't configured |
| **Files Impacted** | `.github/workflows/deploy.yml`                                            |

### 6.6 Sentry Error Tracking (Optional)

| Attribute          | Detail                                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| **Decision**       | Optional Sentry integration for both backend and frontend                                                   |
| **Reasoning**      | Captures unhandled exceptions, performance metrics, and profiling data. Only enabled if `SENTRY_DSN` is set |
| **Files Impacted** | `apps/back/src/main.ts`, `apps/front/sentry.*.config.ts`, `apps/front/instrumentation.ts`                   |

---

## 7. Documentation Gaps

### 7.1 Missing Rationale

| Gap                 | Description                                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Recurring schedules | `packages/shared-types/src/types/recurring-schedule/` exists but no documentation explains the feature or its status   |
| Boards module       | `apps/back/src/modules/boards/` exists separately from `retrospectives` — the architectural boundary is not documented |
| Proxy file          | `apps/front/proxy.ts` purpose is not documented                                                                        |

### 7.2 Outdated Documentation

| Doc                             | Issue                                                                                                                                        |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/front/README.md`          | References `NEXT_PUBLIC_WS_URL` env var, but the actual frontend code doesn't seem to use a separate WS URL (WebSocket connects via API URL) |
| `apps/front/README.md`          | Lists `type-check` script but frontend `package.json` doesn't have this script                                                               |
| `apps/front/docs/COMPONENTS.md` | References `useForm` with `validationRules` API but actual hook uses `validate` callback                                                     |
| `README.md`                     | Lists 4 migration files but there are more in the actual `drizzle/` directory                                                                |

### 7.3 Undocumented Features

| Feature                | Location                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| Admin dashboard        | Full admin panel with user management, audit logs, growth analytics — not mentioned in root README |
| Maintenance mode       | `MaintenanceModeGuard` and admin toggle — not documented                                           |
| GDPR data export       | `GdprDataExport` type exists — implementation status unclear                                       |
| Custom retro templates | `lib/custom-templates.ts` — localStorage-based custom template system                              |
| Onboarding tour        | `components/onboarding/` — guided tour feature not documented                                      |
