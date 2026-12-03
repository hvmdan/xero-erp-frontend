# syntax=docker/dockerfile:1

# ---- build stage ----
FROM node:20-alpine AS build
WORKDIR /app

# Install dependencies first so the layer caches across source-only changes.
# npm 11 is required: the lockfile-backed install fails under npm 10 (EUSAGE / out-of-sync lockfile).
COPY package.json package-lock.json ./
RUN npm install -g npm@11 && npm ci

# Build the SPA. VITE_* variables are inlined at build time, so the API origin
# the browser will call must be supplied here.
COPY . .
ARG VITE_API_BASE_URL=http://localhost:3001/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

# ---- serve stage ----
# The unprivileged image already runs as UID 101 and ships writable cache/PID
# paths, so nginx can start without root (plain nginx:alpine cannot).
FROM nginxinc/nginx-unprivileged:1.27-alpine AS serve
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ >/dev/null 2>&1 || exit 1
