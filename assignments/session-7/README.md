# Session 7 — Secure Your Library API

## Implementation

- `POST /api/auth/register` validates email/password, hashes passwords with `bcryptjs` (bcrypt, 12 rounds), and always creates a `USER`.
- `POST /api/auth/login` verifies the password and returns an access and refresh JWT.
- Access JWTs use HS256 and expire in 15 minutes. Refresh JWTs expire in 7 days, are stored only as SHA-256 hashes, and rotate atomically when refreshed. Reusing a rotated, revoked, invalid, or expired refresh token returns 401.
- `POST /api/auth/logout` revokes the presented access-token `jti` and refresh token. The access-token denylist is checked by authentication middleware.
- `authenticate` protects every Book endpoint. `requireRole("ADMIN")` protects POST, PATCH, and DELETE. Invalid/absent/expired/revoked credentials return 401; authenticated USER write attempts return 403.
- Public registration uses a strict Zod schema. A supplied `role` field is rejected, and normal accounts default to USER.
- The one-time `npm run admin:create` command reads `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` from local environment variables, requires a 12-character minimum bootstrap password, and refuses to overwrite an existing account.

Auth data is mapped to `LibraryUser`, `LibraryRefreshToken`, and `LibraryRevokedAccessToken` tables with a `LibraryRole` enum. The configured shared database already contained unrelated `User` and `RefreshToken` tables, so the migration uses distinct names and leaves those tables untouched.

## Setup and commands

```sh
npm install
Copy-Item .env.example .env
# Set DATABASE_URL and generate two different random 48-byte secrets.
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Create random secrets separately with:

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Place bootstrap email/password in local `.env`, run `npm run admin:create`, and remove those two bootstrap values after success. Never commit `.env`, secrets, passwords, access tokens, or refresh tokens.

Run automated checks with `npm test`. Import `postman/library-book-api.postman_collection.json` into Postman; set its credential variables locally.

## Authorization matrix

| Action | ADMIN | USER | Guest |
| --- | --- | --- | --- |
| View books | 200 | 200 | 401 |
| View book details | 200 | 200 | 401 |
| Add book | 201 | 403 | 401 |
| Update book | 200 | 403 | 401 |
| Delete book | 204 | 403 | 401 |

## Verification record

- `npx prisma validate`, `npx prisma generate`, `npx prisma migrate deploy`, and `npx prisma migrate status` succeeded; both migrations are applied and the database reports schema up to date.
- `npm run typecheck` passed.
- `npm test` passed: the test runner reported 1 test, 1 pass, 0 fail. It created a temporary ADMIN using the bootstrap CLI and a temporary USER through registration, checked that the stored password has a bcrypt 12-round hash and the refresh token is stored hashed, then exercised login, invalid credentials, token refresh/rotation, expired and invalid tokens, logout revocation, Guest 401s, USER read/write permissions, ADMIN Book CRUD, invalid Book bodies, and missing Book IDs. Test users and the verification Book were removed afterward.
- The Postman collection parsed successfully as JSON. It has not been run in the Postman desktop app.
- `npm audit --omit=dev --audit-level=high` initially found vulnerable Zod 3 and Prisma's pinned transitive `effect`. Zod was upgraded to 4.6.7 and a compatible `effect` override (resolved to 3.22.5) was applied; npm then reported zero vulnerabilities. Prisma CLI generation, migrations, typecheck, and the API suite passed with these versions.

During the first migration attempt, the database rejected a table name that already existed. No existing table was dropped or altered. The failed migration was marked rolled back, the auth models were mapped to unique names, and the corrected migration was applied. The first attempt had created an unused `Role` enum before failing; the application uses its separate `LibraryRole` enum. The unused type has no application references and was left in place to avoid destructive cleanup against the shared database.

AI (Codex) assisted with auth design, implementation, test coverage, and documentation. Results above are actual local PostgreSQL and HTTP test output.
