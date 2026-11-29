# Session 6 — Library Book Management API

## Implementation

The existing Prisma 7 Book schema and migration define the database model. `src/db/prisma.ts` creates one shared `PrismaClient`, backed by `@prisma/adapter-pg`. The adapter URL removes Prisma's `schema` query parameter because the native PostgreSQL driver treats it as an unsupported startup option. The schema is the default `public` schema.

`src/services/books.service.ts` now uses Prisma `findMany`, `findUnique`, `create`, `update`, and `delete`. Prisma's missing-record `P2025` error maps to the existing not-found behavior; other failures use the existing error handler. Controllers await the service and retain the same routes, fields, Zod validation, response shapes, and status codes.

## Commands

```sh
npm install
Copy-Item .env.example .env
# Set DATABASE_URL in .env to your PostgreSQL instance
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Do not put real connection credentials in `.env.example` or commit `.env`.

## Verification record

- `npx prisma generate`: generated Prisma Client 7.10.1.
- `npx prisma migrate deploy`: succeeded; no pending migrations were found.
- `npm run typecheck`: passed.
- `npm test`: build passed; both integration tests passed (health and CRUD/validation lifecycle).
- Persistence check: POST returned 201, the server process was stopped and started again, GET for that book returned 200 with the same ID, and DELETE returned 204. The verification row was removed afterward.
- Existing database data was not reset. Tests create and remove only their own temporary Book row.

AI (Codex) assisted with Prisma wiring, CRUD implementation, persistence verification, and documentation. The results above are observed command and HTTP output.
