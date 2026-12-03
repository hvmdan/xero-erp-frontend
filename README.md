# Xero ERP — Frontend

[![Frontend CI](https://github.com/hvmdan/xero-erp-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/hvmdan/xero-erp-frontend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](package.json)
[![React 18](https://img.shields.io/badge/React-18-61dafb.svg)](https://react.dev)

The React and Vite single-page app for Xero ERP. It talks to the NestJS backend in the sibling `xero-erp-backend` repository, so clone both side by side.

## What this app does

- Signs in to the NestJS API, including two-factor challenge handling, email verification and password reset. Access and refresh tokens are held in memory only — they are never written to `localStorage`/`sessionStorage`, so reloading the page requires signing in again.
- Covers dashboards, partners (customers, suppliers), catalog (products, categories, units of measure), inventory (warehouses, stock), sales (orders, deliveries, invoices, customer payments), purchasing (purchase orders, goods receipts, bills, supplier payments), finance (chart of accounts, journals, expenses), manufacturing (BOMs, work orders), HR (employees, attendance, leave, payroll), reports, and administration (departments, roles & permissions, users, audit logs).
- Adds an enterprise layer: live in-app notifications over SSE (bell in the header), attachments and generated PDF documents on records, global command-palette search, an AI copilot with forecasting, developer-platform screens for API keys and webhooks, CSV import/export, plus multi-company and multi-currency administration.
- Supports English and Spanish through an in-app language switcher, with locale preference persisted locally.
- Gates navigation items and routes by backend permissions (for example `customers:read`), with `ADMIN`/`SUPER_ADMIN` roles bypassing per-module checks.
- Caches server state with TanStack Query and validates forms with React Hook Form and Zod.
- Delegates auth, refresh and permission handling to providers wired once at the app root.

## Screenshots

Captured from a local run against the seeded demo data (no real records shown). The images live in the backend repository alongside its README:

- [Sign in](https://github.com/hvmdan/xero-erp-backend/blob/main/docs/screenshots/login.jpg)
- [Dashboard](https://github.com/hvmdan/xero-erp-backend/blob/main/docs/screenshots/dashboard.jpg)
- [Sales orders](https://github.com/hvmdan/xero-erp-backend/blob/main/docs/screenshots/sales-orders.jpg)
- [Inventory and stock](https://github.com/hvmdan/xero-erp-backend/blob/main/docs/screenshots/inventory.jpg)
- [Finance / journals](https://github.com/hvmdan/xero-erp-backend/blob/main/docs/screenshots/finance.jpg)
- [Reports](https://github.com/hvmdan/xero-erp-backend/blob/main/docs/screenshots/reports.jpg)

## Stack

React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 7, TanStack Query 5, React Hook Form 7, Zod 4, Recharts, Lucide React, Radix UI primitives, Framer Motion, Sonner and lottie-react.

## Prerequisites

Node.js 20+ and npm 10+. The backend also needs PostgreSQL 16 and Redis; see the `xero-erp-backend` repository for its full setup.

## Run locally

Clone the backend (`xero-erp-backend`) and this app (`xero-erp-frontend`) as siblings, then start the API first.

```bash
npm ci
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:3001/api/v1
npm run dev
```

Open `http://localhost:5174`. The backend must be running at `http://localhost:3001`, and its `FRONTEND_URL` must include `http://localhost:5174`.

On Windows CMD, use `copy .env.example .env` instead of `cp`. Stop the dev server with `Ctrl+C`.

## Backend

The REST API lives in the sibling `xero-erp-backend` repository (a NestJS app served under `/api/v1`). With no configuration, the SPA defaults to `http://localhost:3001/api/v1`, so a locally running backend is reached out of the box.

## Configuration

The only frontend variable is `VITE_API_BASE_URL`: the API origin plus `/api/v1`, with no trailing slash. It is read at build time, so changing it requires a rebuild. Copy `.env.example` to `.env` for local development.

## Scripts

| Script | Command | Description |
| --- | --- | --- |
| `npm run dev` | `vite` | Start the dev server on port 5174 with HMR. |
| `npm run build` | `tsc -b && vite build` | Type-check and produce a production bundle in `dist/`. |
| `npm run typecheck` | `tsc --noEmit -p tsconfig.json` | Type-check without emitting output. |
| `npm test` | `vitest run` | Run the Vitest suite once. |
| `npm run test:watch` | `vitest` | Run the Vitest suite in watch mode. |
| `npm run preview` | `vite preview` | Serve the built `dist/` bundle locally. |
| `npm run secret-scan` | `node scripts/secret-scan.mjs` | Scan git-tracked files for committed secrets. |

## Project structure

```
frontend/
├─ src/
│  ├─ components/
│  │  ├─ auth/         # ProtectedRoute (session + permission gate)
│  │  ├─ common/       # DataTable, ConfirmDialog, FormField, AttachmentsCard, ErrorBoundary
│  │  ├─ dashboard/    # StatCard, Panel, DashboardCharts, RecentActivity
│  │  ├─ fx/           # CountUp, Sparkline, SpotlightCard, LottieOrb
│  │  ├─ layout/       # AppShell, Sidebar, Header, NotificationBell, LanguageSwitcher, ThemeToggle
│  │  └─ ui/           # shadcn-style Radix primitives (button, dialog, table, …)
│  ├─ config/          # navigation.ts — grouped nav with per-item permissions
│  ├─ lib/
│  │  ├─ api/          # fetch client + typed modules (auth, partners, sales, ai, webhooks, …)
│  │  ├─ hooks/        # shared hooks (notifications, search, …)
│  │  ├─ i18n/         # en/es locale dictionaries and provider
│  │  └─ utils.ts
│  ├─ pages/           # route pages, grouped by module (partners, catalog, sales, admin, ai, …)
│  ├─ providers/       # AuthProvider, QueryProvider, ThemeProvider
│  ├─ App.tsx          # routes, lazy-loaded modules, permission-gated
│  └─ main.tsx         # provider composition (theme → query → auth)
├─ Dockerfile          # multi-stage build served by nginx-unprivileged
├─ nginx.conf          # SPA fallback, gzip and asset caching on port 8080
└─ vite.config.ts      # dev port 5174, Vitest config, @ alias
```

## Testing

Tests run under Vitest with the jsdom environment and Testing Library (`@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`), configured in `vite.config.ts`. Test files are matched with `src/**/*.{test,spec}.{ts,tsx}`.

```bash
npm test
# or, in watch mode
npm run test:watch
```

## Run with Docker

This repository has a production `Dockerfile`: a multi-stage build that compiles the SPA and serves it with `nginxinc/nginx-unprivileged` on port 8080 (unprivileged, so it does not need root). `nginx.conf` provides SPA fallback plus gzip and long-lived caching for hashed assets.

The backend repository's `docker-compose.yml` exposes this app as an optional `web` service that builds from `../frontend`. With both repos cloned side by side:

```bash
# from the xero-erp-backend directory
docker compose --profile web up
```

The SPA is served on `http://localhost:8080`. It calls the API at `VITE_API_BASE_URL`, which is baked into the image at build time (default `http://localhost:3001/api/v1`). Add `http://localhost:8080` to the backend's `FRONTEND_URL` so CORS allows the browser origin.

## Documentation

- [Deployment](docs/DEPLOYMENT.md) — build and host the SPA.
- [Documentation index](docs/README.md)
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Code of conduct](CODE_OF_CONDUCT.md)
- [Security policy](SECURITY.md)

## Security and contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Report vulnerabilities privately, not in public issues. CI runs a committed-secret scan (`npm run secret-scan`), `npm audit`, and a CodeQL + Trivy security workflow; Dependabot keeps dependencies current.

## License

MIT; see [LICENSE](LICENSE). Copyright (c) 2026 hvmdan1. Third-party dependencies remain under their own licenses, and this project grants no rights to third-party trademarks.
