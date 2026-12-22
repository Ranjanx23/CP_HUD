# CP HUD API

UI-agnostic REST API for competitive programming profile sync and analytics. Fastify + TypeScript + Prisma/PostgreSQL. OpenAPI UI is served at `/docs`.

## Local setup

```sh
cp .env.example .env
# Set a random JWT_SECRET of at least 32 characters and change local credentials.
docker compose up --build
```

Then apply the seed with `npm install && npm run db:seed` from a host with Node 20+. The seeded account is `player@example.com` / `ChangeThisPassword123!`; change it before sharing any environment. Development verification tokens are written to structured server logs. Production needs a mail delivery adapter. Sign-in currently distinguishes unknown email from incorrect password. Google ID tokens are verified server-side against `GOOGLE_CLIENT_ID`.

## API

- `POST /api/auth/register`, `/verify-email`, `/login`, `/refresh`, `/logout`
- `GET /api/users/me`; `POST /api/users/emails`
- Admin-only: `GET /api/admin/me`, `/overview`, `/users`, `/users/:userId`, `/audit`; `POST /api/admin/users/:userId/revoke-sessions`
- `GET /api/platforms`; `POST /api/platforms/link`, `/sync`
- `GET /api/analytics/overview`, `/topics`, `/recommendations`
- `POST/GET /api/contests/log`

## Java compiler

The workspace runs Java source through the authenticated `POST /api/compiler/run` endpoint. The API accepts `{ "language": "java", "code": "...", "stdin": "..." }`, enforces a 12 KB source limit, 4 KB stdin limit, 8-second compile limit, 3-second run limit, and an 8 requests/minute user limit. Java execution happens in a separate Piston sandbox; the API process never executes submitted code itself.

For local Docker Compose, start the sandbox profile with `docker compose --profile compiler up -d`. Piston starts with no language runtimes installed, so install a Java runtime from its package list (choose the `java` entry and a version marked available):

```sh
curl http://localhost:2000/api/v2/packages
curl -X POST http://localhost:2000/api/v2/packages \
  -H 'Content-Type: application/json' \
  -d '{"language":"java","version":"<available-java-version>"}'
```

The Piston API is bound to localhost in Compose and should not be exposed publicly without a secured proxy and network policy. For Vercel, set `PISTON_URL` to a restricted HTTPS endpoint for a separately hosted Piston instance with Java installed; Vercel does not host the execution sandbox. The compiler returns a clear configuration error until that endpoint is set.

Import `postman/CP-HUD.postman_collection.json` into Postman. Set its access token variable from login response and copy the HttpOnly refresh cookie plus `x-csrf-token` response header when testing refresh/logout. Swagger UI: `http://localhost:3000/docs`.

## Security model

Argon2id password hashes, verified-email login, short-lived signed access tokens, hashed rotating refresh tokens, HttpOnly Strict cookies, CSRF header validation for cookie mutation, Zod request schemas, CSP/security headers, exact configured CORS origin, rate limits, ownership-scoped reads/updates, safe platform host/path parsing, no redirect following, bounded provider request timeouts, and hashed IPs in audit logs. Configure `COOKIE_SECURE=true` behind HTTPS. In production, set secure secrets, configure a real mail provider, distributed rate limits, monitoring, backups, and TLS.

Platform URL parsing allows only exact provider domains and extracts usernames without fetching user-supplied URLs. Codeforces and LeetCode adapters currently fetch public APIs; CodeChef, GFG, AtCoder, and custom adapters intentionally fail closed until maintained connectors are supplied. A failed sync preserves earlier snapshots. Snapshot JSON can be supplied by an administrative/manual import process; no import route is currently exposed.

## Admin control room

The signed-in web dashboard shows **Control room** only when the account has a verified email matching `ADMIN_EMAIL` (defaults to `iyugx23@gmail.com`). Admin endpoints independently enforce the same server-side check on every request. The control room summarizes users, linked platforms, and active sessions; searches and pages through accounts; shows verified emails, platform sync state, and active session metadata; records audit events; and can revoke a user's sessions. It does not expose password hashes, refresh tokens, or destructive user deletion. Sign in with the allowlisted email through Google or the normal verified-email flow.

## Known implementation boundaries

This is a production-oriented API foundation, not a claim that every requested capability is complete. Email verification is logged in development; production mail transport is not wired. Multiple email add and login are implemented, but primary switching/removal endpoints are not yet added. Supported signup domains currently include Gmail, Yahoo, Zoho, Outlook/Hotmail/Live, iCloud, Proton Mail, AOL, GMX, Mail.com, Yandex, and Fastmail. Domain validation is a provider-domain allowlist; email verification is still required to prove mailbox ownership. Redis is provisioned but queueing and distributed rate limiting are not wired. Topic telemetry returns an explicit empty-data message until normalized submission/tag ingestion exists. Contest recommendations use a small baseline. Tests and formal Postman tests are not included.

## Verification checklist

- Register/login with verified and unverified addresses; confirm generic login failures and rate limits.
- Rotate refresh token; try reuse and revoked token; test missing/wrong CSRF header.
- Link allowed and disallowed URLs, alternate ports, IP literals, credentials, query strings, and malformed paths.
- Use two accounts to attempt cross-account platform/contest access.
- Force provider timeouts/failures and ensure previous snapshots remain available.
- Confirm CSP, frame denial, nosniff, Secure cookie, origin policy, and audit-log redaction in the deployed proxy.

## Vercel and Google sign-in

`vercel.json` routes the app and API through the Fastify function. Before deploying, add these Vercel project environment variables for Production (and Preview if needed): `DATABASE_URL` (hosted PostgreSQL with TLS), `JWT_SECRET` (random 32+ characters), `GOOGLE_CLIENT_ID` (the public client ID configured in the Google Cloud Console), `WEB_ORIGIN` (your exact Vercel origin), and `COOKIE_SECURE=true`. Apply the Prisma migration to the hosted database before first use. Do not put database credentials in source control.

In Google Cloud Console, configure the OAuth client as a Web application and add the Vercel production hostname (plus any preview hostname you use) to Authorized JavaScript origins. This app uses Google Identity Services ID-token callbacks; it does not use an OAuth redirect URI. The Google client ID is public and appears in the browser bundle; keep client secrets and database credentials server-side.

Deployment is not complete until the Vercel project is linked, the environment variables and database are configured, and the production build/auth flow is verified.
