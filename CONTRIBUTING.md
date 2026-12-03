# Contributing to Xero ERP — Frontend

Thanks for helping improve a dependable, maintainable ERP frontend. This is the `xero-erp-frontend` repository; the API lives in the sibling `xero-erp-backend` repository. Clone both side by side.

## Development setup

1. Install Node.js >= 20 and npm >= 10. The backend also needs PostgreSQL 16 and Redis.
2. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL`. Never commit `.env`.
3. Start the backend (`xero-erp-backend`) so the API is reachable at `http://localhost:3001`.
4. Here: `npm ci` then `npm run dev` and open `http://localhost:5174`.

## Branching

Use short-lived branches from `master`, for example `fix/sales-invoice-filter` or `docs/readme-docker`. Do not rewrite shared history or force-push.

## Code style

- Follow the existing TypeScript and React conventions; do not reformat unrelated files.
- Keep API access in `src/lib/api/*` and keep components free of raw `fetch` calls.
- Gate new routes and navigation items with the appropriate permission in `src/config/navigation.ts`.
- Prefer additive changes; add or update tests for every behavioral change.

## Testing requirements

Before opening a pull request, run the checks that CI runs:

```bash
npm ci
npm run typecheck
npm test
npm run build
npm audit --audit-level=moderate
```

The combined gate is `npm run typecheck && npm test && npm run build`. Use disposable local data only; do not connect to shared or production backends.

## Pull requests

Describe the problem, the change, testing performed and any security implications. Link related issues. Include screenshots only for genuine UI changes. Do not include secrets, real customer data or generated artifacts.

## Bug reports

Use the bug report issue template. Include versions, OS, reproduction steps, expected/actual behavior and sanitized logs. For security vulnerabilities, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Feature proposals

Open a feature request describing the user problem, evidence that it affects a core ERP workflow, proposed scope and maintenance cost. Keep scope focused on the frontend; backend changes belong in `xero-erp-backend`.

## License and attribution

Contributions are accepted under the project MIT License; copyright is held by `hvmdan1` (2026). Third-party dependencies remain under their own licenses.
