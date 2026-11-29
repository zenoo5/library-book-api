# Library Book Management API

A small REST API for managing books. It provides validated CRUD endpoints backed by PostgreSQL through Prisma ORM 7.

## Tech stack

- Node.js and Express 5
- TypeScript with strict type checking and ESM
- Zod request validation
- PostgreSQL persistence through Prisma ORM 7 and the `@prisma/adapter-pg` driver adapter
- Node's built-in test runner and `fetch` for API tests

## Install and run

```sh
npm install
Copy-Item .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run dev
```

The server defaults to port 3000. To run the compiled version, use:

```sh
npm run build
npm start
```

## Environment configuration

Set `PORT` to an integer from 1 through 65535, set `DATABASE_URL` to a PostgreSQL connection string, and provide different random secrets for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (each at least 32 bytes). The server loads `.env` with dotenv and validates the port and JWT secrets before starting. `.env.example` contains placeholders; replace them with local values. `.env` is ignored by Git.

Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`; run it twice and use the two different results.

To create the first ADMIN, add `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` temporarily to your local `.env` (the password must be at least 12 characters), then run:

```sh
npm run admin:create
```

The command creates an ADMIN only if that email does not already exist; it never promotes or overwrites an account. Remove both bootstrap values from `.env` after the command succeeds. Public registration always creates a USER and rejects a supplied `role` field.

## Project structure

```text
src/
  app.ts                     Express middleware and route registration
  server.ts                  Environment validation and listener startup
  auth/                      JWT helpers and auth request schemas
  controllers/auth.controller.ts     Registration, login, refresh, logout
  controllers/books.controller.ts  HTTP request and response handling
  middleware/authentication.ts      JWT verification and role checks
  middleware/error-handler.ts      Shared HTTP errors and error responses
  models/book.model.ts              Book data type
  routes/auth.routes.ts             Authentication routes
  routes/books.routes.ts            CRUD route definitions
  db/prisma.ts                       Shared Prisma Client and PostgreSQL adapter
  scripts/create-admin.ts           One-time ADMIN bootstrap command
  services/books.service.ts         Prisma-backed book operations
prisma/
  schema.prisma                      Book and auth models
  migrations/                        Versioned PostgreSQL schema migrations
src/validation/book.schemas.ts       Zod create and update schemas
test/api.test.mjs                   HTTP lifecycle integration tests
postman/library-book-api.postman_collection.json
```

## Endpoints

All errors use `{ "error": { "message": "..." } }`. Validation errors may also include a `details` array. Unknown endpoints return 404.

### Authentication

| Method and path | Purpose | Success | Error codes |
| --- | --- | --- | --- |
| `POST /api/auth/register` | Create USER and issue tokens | 201 | 400 invalid body, 409 duplicate email |
| `POST /api/auth/login` | Verify credentials and issue tokens | 200 | 400 invalid body, 401 invalid credentials |
| `POST /api/auth/refresh` | Rotate refresh token and issue a new pair | 200 | 400 invalid body, 401 invalid/expired/revoked token |
| `POST /api/auth/logout` | Revoke presented access and refresh tokens | 204 | 401 missing/invalid access token |

Passwords are hashed with bcrypt (12 rounds). Access JWTs expire after 15 minutes; refresh JWTs expire after 7 days, are stored as SHA-256 hashes, and rotate on refresh. Logout records the current access-token `jti` and revokes the presented refresh token. Secrets must be different and are never committed.

### Book authorization

All Book routes require a valid Bearer access token. Missing, invalid, expired, or revoked tokens return 401; an authenticated USER attempting a write receives 403.

| Action | ADMIN | USER | Guest |
| --- | --- | --- | --- |
| View books | Yes | Yes | No (401) |
| View book details | Yes | Yes | No (401) |
| Add book | Yes | No (403) | No (401) |
| Update book | Yes | No (403) | No (401) |
| Delete book | Yes | No (403) | No (401) |

| Method and path | Purpose | Success | Error codes |
| --- | --- | --- | --- |
| `GET /health` | Health check | 200 | — |
| `GET /api/books` | List all books | 200 | — |
| `GET /api/books/:id` | Get a book by ID | 200 | 404 if missing |
| `POST /api/books` | Create a book | 201 | 400 invalid body |
| `PATCH /api/books/:id` | Update supplied fields | 200 | 400 invalid/empty body, 404 if missing |
| `DELETE /api/books/:id` | Delete a book | 204, empty body | 404 if missing |

Create body (all fields shown; `available` is optional and defaults to `true`):

```json
{
  "title": "Dune",
  "author": "Frank Herbert",
  "genre": "Science Fiction",
  "available": true
}
```

PATCH accepts any non-empty subset of `title`, `author`, `genre`, and `available`. Strings must be non-empty, `available` must be boolean, and unsupported fields are rejected. For example:

```json
{ "available": false }
```

Invalid request bodies return 400. A well-formed request for a missing book returns 404. Unexpected server errors return 500 without exposing internal details.

## Postman

In Postman, choose **Import** and select `postman/library-book-api.postman_collection.json`. Set the `userEmail` and `userPassword` variables locally; set `adminEmail` and `adminPassword` to the initial admin credentials. Run registration, login, admin login, Book CRUD, USER permission checks, refresh, and logout requests in order. The collection has a `baseUrl` variable defaulting to `http://localhost:3000`; it does not contain real credentials or tokens.

## Storage

Books are stored in PostgreSQL and remain available across server restarts. Apply pending migrations with `npx prisma migrate deploy`; regenerate the Prisma Client after schema changes with `npx prisma generate`.

Authentication data uses the `LibraryUser`, `LibraryRefreshToken`, and `LibraryRevokedAccessToken` tables. These names keep this API's auth tables separate from pre-existing `User` and `RefreshToken` tables in the configured shared database.

Run the integration suite with `npm test`. It creates uniquely named temporary accounts and one test book, then deletes those records; it does not reset the database.

## Assignment notes

- [PostgreSQL assignment](assignments/postgresql/README.md)
- [Session 6](assignments/session-6/README.md)
- [Session 7](assignments/session-7/README.md)
- [Learning notes in simple Syrian Arabic](LEARNING_NOTES.md)

## AI usage disclosure

Codex created and updated the application structure, CRUD routes and layers, Zod schemas, error handling, Postman collection, tests, and this documentation. Automated checks are run as stated in the project report. A human should review the implementation against course expectations and verify the API in their intended runtime and Postman environment; this disclosure does not claim manual testing or independent human review.
