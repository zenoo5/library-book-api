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

Set `PORT` to an integer from 1 through 65535 and set `DATABASE_URL` to a PostgreSQL connection string. The server loads `.env` with dotenv and validates the port before starting. `.env.example` contains placeholders; replace the database credentials and name with your local values. `.env` is ignored by Git.

## Project structure

```text
src/
  app.ts                     Express middleware and route registration
  server.ts                  Environment validation and listener startup
  controllers/books.controller.ts  HTTP request and response handling
  middleware/error-handler.ts      Shared HTTP errors and error responses
  models/book.model.ts              Book data type
  routes/books.routes.ts            CRUD route definitions
  db/prisma.ts                       Shared Prisma Client and PostgreSQL adapter
  services/books.service.ts         Prisma-backed book operations
prisma/
  schema.prisma                      Book model
  migrations/                        Versioned PostgreSQL schema migrations
  validation/book.schemas.ts        Zod create and update schemas
test/api.test.mjs                   HTTP lifecycle integration tests
postman/library-book-api.postman_collection.json
```

## Endpoints

All errors use `{ "error": { "message": "..." } }`. Validation errors may also include a `details` array. Unknown endpoints return 404.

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

In Postman, choose **Import** and select `postman/library-book-api.postman_collection.json`. The collection has a `baseUrl` variable defaulting to `http://localhost:3000`. Run requests in order to create a book and save its ID to `bookId`, then list, get, update, delete, and confirm the deleted ID returns 404. Separate requests demonstrate invalid POST/PATCH bodies and missing IDs.

## Storage

Books are stored in PostgreSQL and remain available across server restarts. Apply pending migrations with `npx prisma migrate deploy`; regenerate the Prisma Client after schema changes with `npx prisma generate`.

## AI usage disclosure

Codex created and updated the application structure, CRUD routes and layers, Zod schemas, error handling, Postman collection, tests, and this documentation. Automated checks are run as stated in the project report. A human should review the implementation against course expectations and verify the API in their intended runtime and Postman environment; this disclosure does not claim manual testing or independent human review.
