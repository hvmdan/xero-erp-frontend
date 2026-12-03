# Changelog

All notable changes to the Xero ERP frontend are documented here. This project adheres to [Semantic Versioning](https://semver.org/) and the format of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] - 2026-12-03

### Added

- React 18 + Vite 6 single-page app for the Xero ERP backend (NestJS), served under `/api/v1`.
- Authentication flows: sign in, two-factor challenge, email verification, registration and password reset. Access and refresh tokens are held in memory only — never in `localStorage`/`sessionStorage`.
- Dashboards with charts and recent activity.
- Trading modules: partners (customers, suppliers), catalog (products, categories, units of measure), inventory (warehouses, stock).
- Sales cycle: orders, deliveries, invoices and customer payments. Purchasing cycle: purchase orders, goods receipts, bills and supplier payments.
- Finance (chart of accounts, journals, expenses), manufacturing (BOMs, work orders) and HR (employees, attendance, leave, payroll).
- Reports with CSV export, and enterprise administration: departments, roles & permissions, users, audit logs, multi-company and multi-currency.
- Enterprise layer: live in-app notifications over SSE, attachments and generated PDF documents, global command-palette search, an AI copilot with forecasting, and developer-platform screens for API keys and webhooks.
- English and Spanish localisation with a persisted locale preference.
- Permission-gated navigation and routes with `ADMIN`/`SUPER_ADMIN` bypass, TanStack Query server-state caching, and React Hook Form + Zod form validation.
- Vitest + Testing Library test suite, a production multi-stage Docker image served by `nginx-unprivileged`, and GitHub Actions CI, a tag-driven release workflow and Dependabot.

[1.0.0]: https://github.com/hvmdan/xero-erp-frontend/releases/tag/v1.0.0
