# Security Policy

## Supported versions

Security fixes are prepared on the latest `master` commit. No older releases are maintained yet; this project has not been publicly released.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting ("Security" tab -> "Report a vulnerability") on the repository where the issue was found. Do **not** open a public issue for a security vulnerability and do not disclose details publicly before a fix is available. No private email address is published for this project.

Include:

- Affected component and version/commit.
- Reproduction steps or proof of concept.
- Impact assessment.
- Any suggested mitigation.
- Whether the issue affects authentication, authorization, token handling, tenant isolation, API requests or desktop build/serve configuration.

You should receive an acknowledgement once the report is triaged. Please allow time for a fix before disclosure.

## Scope

This repository is the Xero ERP frontend (a browser SPA). Report issues in:

- Session and token handling (token storage, refresh flow, logout).
- Authorization and route/permission gating in the SPA.
- How the app calls the API (request construction, error handling, secrets in the bundle).
- The nginx/`Dockerfile` production image and its headers.
- Supply-chain risks in the frontend dependency tree.

Backend-only issues (NestJS, PostgreSQL, Redis, RBAC enforcement, tenant isolation in the API) belong in the `xero-erp-backend` repository's security policy.

## Known limitations (not vulnerabilities to report as new)

These are documented, unresolved frontend behaviors, not hidden issues:

1. Access and refresh tokens are held in memory only; a page reload ends the session.
2. Authorization checks in the SPA are advisory — the API remains the source of truth and must enforce access server-side.
3. `VITE_API_BASE_URL` is inlined into the client bundle at build time and is not a secret.

## Secrets

Never include real credentials in issues, pull requests or documentation. Use placeholders and describe the affected variable name only.
