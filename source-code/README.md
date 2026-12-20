# 3D Clothing Studio — Phase 3 Foundation

Phase 3 application foundation for 3D Clothing Studio, implemented from
`documentation/project-requirements.md` (PRD Draft v1.5). This phase delivers the modular
Next.js App Router application, database schema, custom database sessions and security
controls, API envelope, rate limiting, the R2/S3 storage abstraction, and catalogue
seed/asset-upload scripts.

Not in this phase: the 2D/3D editor, Fabric.js/Konva, Three.js/R3F, catalogue UI, project,
asset or export endpoints, texture painting, UV editing, cloth simulation, and admin UI.
`GET /` is only a placeholder page; `/api/health` and the auth/me endpoints are the Phase 3
API surface.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript 6, Tailwind CSS 4
- Prisma 7 with Neon PostgreSQL (`@prisma/adapter-neon`) or local Postgres (`@prisma/adapter-pg`)
- Zod 4 for all request, manifest and `design_state` validation
- Cloudflare R2 through `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` (server only)
- bcryptjs for password hashing (strong-cost fallback, see below)
- Vitest for unit and integration tests; ESLint 9 + Prettier
- Root repository + CI at workspace root; Vercel Root Directory is `source-code/`

## Local setup

Prerequisites: Node.js >= 22.12 (tested on 22.23.4), npm, and PostgreSQL 16 (Docker locally,
or Neon).

```bash
cd source-code
npm ci
cp .env.example .env        # fill values; never commit .env
npx prisma migrate deploy   # or: npm run db:migrate:dev
npm run db:seed             # idempotent development seed
npm run dev                 # http://localhost:3000
```

Generate CSRF keys with Node or OpenSSL, for example
`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
`PASSWORD_BCRYPT_COST` defaults to `12` (allowed 10–15).

With the local Docker Postgres used during development (`clothing_studio_dev` /
`clothing_studio_test` mapped to host port `55432`), the test database is created once with:

```bash
docker exec clothing-studio-postgres createdb -U postgres clothing_studio_test
$env:DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:55432/clothing_studio_test?schema=public"
$env:DIRECT_URL = $env:DATABASE_URL
npx prisma migrate deploy
```

## Environment variables

All server config is validated lazily with Zod (`server/env.ts`). Missing or malformed
values fail at request time, not during `next build`.

| Variable                                     | Notes                                                                                                           |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                               | Pooled Postgres/Neon URL used at runtime                                                                        |
| `DIRECT_URL`                                 | Direct URL for Prisma CLI migrations (optional fallback to `DATABASE_URL`)                                      |
| `DATABASE_ADAPTER`                           | `neon` or `pg`; default auto-detects `*.neon.tech` hosts                                                        |
| `TEST_DATABASE_URL`                          | Test-only override for Vitest; must name `clothing_studio_test` (CI sets it explicitly)                         |
| `APP_ORIGIN`                                 | Exact browser origin, no path/trailing slash (e.g. `http://localhost:3000`)                                     |
| `CSRF_KEY_CURRENT_ID` / `CSRF_KEY_CURRENT`   | Key id + standard base64 32+ byte HMAC key; signs and verifies new tokens                                       |
| `CSRF_KEY_PREVIOUS_ID` / `CSRF_KEY_PREVIOUS` | Optional previous key accepted during rotation overlap only                                                     |
| `PASSWORD_BCRYPT_COST`                       | bcrypt cost 10–15 (default 12)                                                                                  |
| `R2_ENDPOINT`                                | S3-compatible R2 endpoint                                                                                       |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`  | Server-only R2 credentials                                                                                      |
| `R2_PUBLIC_BUCKET` / `R2_PRIVATE_BUCKET`     | Separate catalogue and private user buckets (must differ)                                                       |
| `R2_PUBLIC_BASE_URL`                         | Public catalogue base URL                                                                                       |
| `R2_REGION`                                  | Defaults to `auto`                                                                                              |
| `UPLOAD_MAX_BYTES`                           | P8 upload size limit (default 10 MiB)                                                                           |
| `UPLOAD_MAX_DIMENSION_PX`                    | P8 image dimension limit (default 4096)                                                                         |
| `PRESIGNED_PUT_TTL_SECONDS`                  | P8 presigned upload TTL (default 300)                                                                           |
| `SIGNED_GET_TTL_SECONDS`                     | P8 signed download TTL (default 600)                                                                            |
| `RATE_LIMIT_WINDOW_SECONDS`                  | Fixed window (default 60)                                                                                       |
| `RATE_LIMIT_<SCOPE>_MAX`                     | Per-scope limit; scopes: `REGISTER`, `LOGIN`, `PASSWORD_CHANGE`, `PRESIGN`, `ASSET_REGISTER`, `EXPORT_REGISTER` |

## Scripts

| Command                                                                | Purpose                                                      |
| ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| `npm run dev`                                                          | Start Next.js dev server                                     |
| `npm run build`                                                        | Production build                                             |
| `npm start`                                                            | Start production server                                      |
| `npm run lint`                                                         | ESLint                                                       |
| `npm run typecheck`                                                    | `tsc --noEmit`                                               |
| `npm run format:check`                                                 | Prettier check (`npm run format` writes)                     |
| `npm test`                                                             | Vitest unit + integration tests (requires the test database) |
| `npm run prisma:validate`                                              | Validate Prisma schema                                       |
| `npm run db:migrate:dev`                                               | Create/apply migrations in development                       |
| `npm run db:migrate:deploy`                                            | Apply committed migrations                                   |
| `npm run db:seed`                                                      | Idempotent catalogue seed                                    |
| `npm run assets:upload -- --slug <slug> --version <vN> --dir <bundle>` | Validate + upload public catalogue assets                    |
| `npm run storage:smoke`                                                | Two-bucket R2 smoke check (needs real R2 credentials)        |

CI is defined at `.github/workflows/ci.yml`: Postgres 16 service on port 5432 with
`DATABASE_URL`, `DIRECT_URL` and `TEST_DATABASE_URL` explicitly targeting
`clothing_studio_test`, then npm ci, Prisma validate + migrate deploy + seed, format check,
lint, typecheck, tests, build.

## API

All responses use `Cache-Control: no-store`.

- Success: `{ "data": ... }`
- Error: `{ "error": { "code": "...", "message": "...", "details"?: ... } }`

Routes are thin handlers; validation and error mapping live in `server/http/api.ts`, business
logic in `server/auth/authService.ts`, storage in `server/storage/`, rate limiting in
`server/services/rateLimiter.ts`.

| Method  | Path                     | Notes                                                                                                                       |
| ------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `GET`   | `/api/health`            | Pings the database (`SELECT 1`); 200 `{ data: { status: "ok", database: "ok", timestamp } }` or 503                         |
| `POST`  | `/api/v1/auth/register`  | Origin required, rate limited. Always `201 { data: { message } }` (generic for new/existing email); never creates a session |
| `POST`  | `/api/v1/auth/login`     | Origin required, rate limited. Sets session + CSRF cookies, returns `{ user, session }`                                     |
| `POST`  | `/api/v1/auth/logout`    | Idempotent `204`; revokes an active session (CSRF required) and clears cookies                                              |
| `GET`   | `/api/v1/auth/session`   | Active session → `{ user, session }`, otherwise `401 unauthenticated`                                                       |
| `GET`   | `/api/v1/me`             | Active session → `SafeUser`                                                                                                 |
| `PATCH` | `/api/v1/me`             | Session + CSRF (+ Origin when sent) → update `displayName`                                                                  |
| `PATCH` | `/api/v1/me/preferences` | Session + CSRF (+ Origin when sent) → update `themePreference` (`light`/`dark`)                                             |
| `PATCH` | `/api/v1/me/password`    | Session + CSRF, rate limited → `{ user, session }` + rotated cookies                                                        |

Error codes: `validation_error`, `invalid_json`, `unauthenticated`, `invalid_credentials`,
`invalid_current_password`, `csrf_invalid`, `origin_not_allowed`, `rate_limited`,
`unsupported_media_type`, `not_found`, `forbidden`, `conflict`, `service_unavailable`,
`internal_error`. Stack traces and raw database errors are never returned. Opaque cursor
helpers (`encodeCursor`/`decodeCursor`) are in `shared/api/pagination.ts` for paginated routes
added in later phases. Zod schemas shared by client/server live in `shared/schemas/` (`auth`,
`manifest`, `designState` with `CURRENT_DESIGN_SCHEMA_VERSION = 1`).

## Auth and security decisions

- **Custom database sessions (D4 resolved as custom DB sessions, not Auth.js).** No Auth.js
  or alternative auth library is installed.
- **Tokens:** 256-bit random tokens, base64url (43 chars). Only the SHA-256 hex digest is
  stored in `sessions.token_hash`; the raw token exists only in the HttpOnly cookie. Tokens
  are never put in localStorage, sessionStorage, URLs or logs.
- **Cookies:** `clothing_session` is `HttpOnly; Secure` (production) `; SameSite=Lax; Path=/;
Max-Age=<remaining>` with no `Domain`. `clothing_csrf` is the same but non-HttpOnly so the
  client can echo it in the `X-CSRF-Token` header. Secure is enabled when `NODE_ENV=production`.
- **Fixed lifetime:** seven days absolute from login. There is no sliding renewal; expiry is
  never extended by reads. Expired/revoked rows are not automatically deleted (retention/purge
  policy is deferred to Phase 10); auth checks `expires_at`, `revoked_at` and the user's
  `deleted_at` without relying on row deletion.
- **CSRF:** HMAC-signed double-submit token `{ v, kid, nonce, exp, sb }` where `sb` is an HMAC
  binding derived from the session `token_hash` (the raw session token/hash never appears in
  the token). The header and cookie must match and verify against the active key ring. New
  tokens use the current key; previous is accepted only while configured. Missing or malformed
  server keys fail closed (`503 service_unavailable`).
- **Origin checks:** public `login`/`register` require `Origin === APP_ORIGIN`. Cookie-
  authenticated mutations and logout reject a mismatched `Origin` when one is sent and rely on
  CSRF when it is absent (non-browser clients). Logout with an active session requires CSRF;
  without an active session it clears cookies idempotently with `204`.
- **Registration:** hashes the password even for an existing email, returns the same `201`
  generic message and never reveals account existence or creates a session.
- **Passwords:** minimum 12 characters, maximum 128 characters, and at most 72 UTF-8 bytes
  (bcrypt's input limit; longer inputs are rejected, never truncated). No composition rules.
  Shared Zod messages are shown to users.
- **Password change:** verifies the current password, updates the hash, revokes all other
  sessions, and rotates the current session's token hash in place (keeping `created_at` and
  `expires_at`) inside one interactive transaction. New session/CSRF cookies are computed
  before commit. If the committed response never reaches the browser, the old token is already
  invalid and the user signs in again; clients must not auto-retry an indeterminate password
  change.
- **Hashing fallback:** Argon2id could not be runtime-verified on the target Vercel runtime
  from this environment, so the approved strong-cost bcrypt fallback is used
  (`bcryptjs@3.0.3`, default cost 12, dummy-hash comparison for unknown emails). Migrate to
  Argon2id only after verifying it on Vercel with measured parameters (P3). Existing bcrypt
  hashes would need a rehash-on-login path at that time.

## Rate limiting

`server/services/rateLimiter.ts` implements a fixed-window counter in the internal
`internal_rate_limit_buckets` table using one atomic `INSERT ... ON CONFLICT DO UPDATE ...
RETURNING count` statement. Subjects are stored only as a scoped SHA-256 hash (no raw IPs or
user ids). Exceeding a limit returns `429 rate_limited` with `Retry-After`.

Scopes and thresholds are environment-configurable. Wired in Phase 3 routes: `register` (per
IP), `login` (per IP), `passwordChange` (per user). `presign`, `assetRegister` and
`exportRegister` are defined in config/constants for the later asset and export routes, which
are not built in this phase. Expired bucket cleanup is not implemented yet.

## Storage (Cloudflare R2)

`server/storage/storageAdapter.ts` defines the only storage surface; all S3 SDK calls live in
`server/storage/r2Adapter.ts` with `forcePathStyle: true` (works with R2 and local emulators).

- Public catalogue bucket keys must start with `garments/`; source archives (`.blend`, `.zip`,
  `.tar`, `.gz`, etc.) are rejected in the public bucket by the adapter.
- Private user bucket keys must start with `users/` and follow:
  - `users/{userId}/assets/{assetId}/{safeFilename}`
  - `users/{userId}/exports/{projectId}/{exportId}/{safeFilename}`
  - `users/{userId}/projects/{projectId}/thumbnail.webp`
- Presigned PUT/GET URLs are short-lived and carry no secret key. There is no public URL
  helper for private keys (it throws for non-`garments/` keys).
- No R2 credentials are exposed to browser code.

`.env.example` and the adapter define the two-bucket layout. Real bucket CORS, credentials
and accessibility still need to be verified against the actual Cloudflare account with
`npm run storage:smoke` (uploads probes with presigned PUT/GET, checks a private object is
denied on the public URL, cleans up).

## Catalogue seed and asset upload

- `prisma/seed/index.ts` runs idempotently: category `tshirts`, draft model `classic-tee`
  with version `v1` and a Zod-validated placeholder manifest, materials `cotton-jersey` and
  `heavyweight-cotton`, and five normalised `textures` rows pointing at expected public
  catalogue keys. The seed does not upload files and does not mark unreviewed assets as
  published/active. Placeholder UV bounds/dimensions are not production-certified and must be
  validated against a real T-shirt GLB in Phase 4 (D8).
- `scripts/upload-catalogue-assets.ts` reads a bundle directory and uploads only to the
  public bucket. The bundle must contain exactly `manifest.json`, `model.glb` (glTF 2 binary),
  `thumbnail.webp` (WebP), and optional `textures/<file>` (`.png`, `.jpg`, `.jpeg`, `.webp`,
  `.ktx2` with matching magic bytes). Any other file/directory (including `.blend`,
  archives, symlinks) is rejected. The manifest is validated with the shared Zod schema before
  any upload; keys are `garments/{slug}/{version}/...` with immutable cache headers. Before
  any object reaches the storage adapter, thumbnail and texture bytes are checked against
  `UPLOAD_MAX_BYTES` (default 10 MiB), the file signature, and the real pixel dimensions
  parsed with `image-size` (`UPLOAD_MAX_DIMENSION_PX`, default 4096 each side; decoded type
  must match the extension; malformed/truncated images are rejected). `model.glb` is
  signature-checked only; manifest and image checks do not claim production asset approval.

## Database model and invariants

See `prisma/schema.prisma` and the two migrations:

1. `20261220044455_init` — 12 tables incl. internal rate-limit table; no `print_areas` table.
   UUID primary/foreign keys, mutable `sessions` with `revoked_at`/`updated_at`, append-only
   `design_configurations` and `exports` without `updated_at`.
2. `20261220044500_integrity_constraints` — CHECK constraints (lowercase email, session expiry
   ordering and hex token hash, manifest/state JSON objects, export saved/unsaved provenance,
   private storage-key namespaces, material ranges, rate-limit bucket invariants) and triggers
   that reject UPDATE/DELETE on `design_configurations` and `exports`.

Prisma connection selection is lazy (`server/db/prisma.ts`) so builds do not require runtime
secrets. Never edit an applied migration; add a new one.

## Testing

- `tests/unit`: CSRF sign/verify/tamper/expiry/session binding/key rotation/fail-closed config,
  password schema + bcrypt, token/cursor/manifest/`design_state`/env schemas, storage key rules,
  R2 presigning with fake credentials (no network), catalogue bundle validation with an
  in-memory adapter.
- `tests/integration`: against Postgres. The test URL is resolved in `vitest.config.ts` from
  `TEST_DATABASE_URL` (must name `clothing_studio_test`), else `DATABASE_URL` when it already
  names `clothing_studio_test`, else the local Docker default on port 55432. CI sets
  `TEST_DATABASE_URL` explicitly to its port 5432 service database. The config and the
  `assertTestDatabase()` guard in `tests/helpers/api.ts` fail closed if the connection does not
  target the exact `clothing_studio_test` database, so tests cannot truncate development data.
  Covers health, registration privacy/validation/Origin/rate limit, login cookie flags and
  hashed-only storage, session expiry/revocation/no-sliding, CSRF/Origin/session binding,
  logout idempotency, profile/preferences, password change rotation + revocation + cookie
  lifetimes, CSRF key rotation and 503 misconfiguration, append-only triggers/CHECK
  constraints/table set, normalised texture relationships, unique per-project design versions,
  catalogue uniqueness, partner foreign keys, and user/project delete restrictions.
- Tests truncate only the `clothing_studio_test` database between cases.
- A production-mode HTTP smoke was also run locally against `next start` (health, register,
  login → 7-day `Secure; HttpOnly; SameSite=Lax` cookies, session, CSRF-rejected and
  CSRF-accepted PATCH, logout clearing cookies and invalidating the session).

## Not verified in this environment / remaining checks

- **Real Neon:** migrations were applied and tested against local Docker Postgres 16; no Neon
  credentials were available. Remaining: run `npx prisma migrate deploy` and `npm run db:seed`
  against the dev Neon branch and confirm pooled/direct URLs.
- **Real Cloudflare R2:** no R2 credentials were available. Remaining: create the two
  buckets, configure CORS for browser presigned PUT/GET, run `npm run storage:smoke` against
  them, and upload reviewed catalogue assets with `npm run assets:upload`. No real GLB,
  textures or production manifest exists yet; the seeded manifest is a validated placeholder.
- **Vercel:** no deployment was made. Remaining: connect the repo with Root Directory
  `source-code/`, configure environment variables, confirm Node runtime and that the build
  succeeds without secrets, and verify the Argon2id runtime before switching from bcrypt.
- **Session retention/purge:** not implemented by design; expired/revoked rows remain until a
  Phase 10 retention policy is approved. Rate-limit bucket cleanup is also deferred.

## Deferred decisions

- D1 (Fabric.js preferred) and D5 (medium 3D/print budgets) remain provisional and untouched.
- D4 outcome: custom database sessions.
