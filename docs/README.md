# Frontend documentation

This folder holds documentation specific to the Xero ERP frontend (`xero-erp-frontend`). For the API, data model and infrastructure see the sibling [`xero-erp-backend`](../../backend) repository.

- [Deployment](DEPLOYMENT.md) — build the SPA and host it behind a web server or CDN.
- [`../README.md`](../README.md) — overview, local development, scripts and project structure.
- [`../CONTRIBUTING.md`](../CONTRIBUTING.md) — how to contribute.
- [`../CHANGELOG.md`](../CHANGELOG.md) — release history.
- [`../SECURITY.md`](../SECURITY.md) — how to report a vulnerability.
- [`../CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md) — community expectations.

## How this app fits together

The SPA is a pure client of the backend REST API served under `/api/v1`. There is no server-side rendering.

- **Configuration** is read at build time. `VITE_API_BASE_URL` (the API origin plus `/api/v1`, no trailing slash) is baked into the bundle by Vite, so changing it requires a rebuild.
- **Authentication** is in-memory only. The auth provider keeps the access and refresh tokens in memory and calls the backend's refresh endpoint on a 401; reloading the page requires signing in again. Tokens are never written to `localStorage` or `sessionStorage`.
- **Authorisation** is enforced by the backend; the frontend mirrors it. `ProtectedRoute` and `navigation.ts` gate routes and menu items by backend permissions (for example `customers:read`), and `ADMIN`/`SUPER_ADMIN` bypass per-module checks. Client checks are for UX, not security.
- **Server state** is cached with TanStack Query; forms use React Hook Form with Zod validation.
- **Real-time** updates (notifications) arrive over Server-Sent Events.
