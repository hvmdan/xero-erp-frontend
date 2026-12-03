# Deployment

The frontend builds to a static bundle and is served by any web server or CDN. It has no runtime of its own — all data comes from the backend API.

## Build

```bash
npm ci
VITE_API_BASE_URL=https://api.example.com/api/v1 npm run build
```

`npm run build` runs `tsc -b` (type-check) followed by `vite build`, producing hashed assets in `dist/`.

`VITE_API_BASE_URL` is **read at build time** and embedded in the bundle. Set it to the API origin plus `/api/v1`, with no trailing slash, and rebuild to change it. There is no runtime environment file.

On Windows PowerShell set the variable for the session instead:

```powershell
$env:VITE_API_BASE_URL='https://api.example.com/api/v1'; npm run build
```

## Hosting

Serve `dist/` as static files. Two things matter for a single-page app:

1. **SPA fallback** — unknown paths must return `index.html` (HTTP 200) so client-side routes resolve on a hard refresh. The repository's `nginx.conf` does this with `try_files $uri $uri/ /index.html`.
2. **Asset caching** — files under `/assets` are content-hashed, so they can be cached immutably; `index.html` must not be cached, so users pick up new releases.

### Docker

The supplied `Dockerfile` is a multi-stage build: it compiles the SPA and serves it with `nginxinc/nginx-unprivileged` on port 8080 (non-root). Build it with the API URL as a build argument:

```bash
docker build --build-arg VITE_API_BASE_URL=https://api.example.com/api/v1 -t erp-frontend .
docker run -p 8080:8080 erp-frontend
```

The backend repository's `docker-compose.yml` exposes this app as an optional `web` service that builds from `../frontend`.

## Backend coordination

- **CORS** — add the SPA origin (for example `https://app.example.com`) to the backend's `FRONTEND_URL` so browser requests are allowed.
- **Auth redirects** — the backend sends verification and password-reset links built from `FRONTEND_URL`; point it at this app's public origin.
- **API base** — the SPA calls `VITE_API_BASE_URL` for every request; it must match where the backend is reachable from the browser.

## Checklist before release

- `npm run typecheck` and `npm test` pass.
- `VITE_API_BASE_URL` points at the production API.
- SPA fallback and `index.html` no-cache headers are configured.
- The origin is present in the backend's `FRONTEND_URL`.
- TLS is terminated at the web server / load balancer / CDN in front of this app.
