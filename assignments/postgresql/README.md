# PostgreSQL database assignment

## Design

The isolated `assignment_library` schema has three related tables: `authors`, `books`, and `loans`. Each has an identity primary key. Books reference authors and loans reference books; `ON DELETE RESTRICT` protects referenced rows. Required text, unique author email and ISBN, year/date checks, and non-empty name/title checks provide basic data integrity. This teaching schema is separate from the application's `public` schema.

## Files and run order

Use the PostgreSQL connection already configured in the project `.env` (`DATABASE_URL`). Keep credentials out of this folder and Git. Run each file with the Prisma 7 CLI:

```sh
npx prisma db execute --file assignments/postgresql/schema.sql
npx prisma db execute --file assignments/postgresql/sample-data.sql
npx prisma db execute --file assignments/postgresql/queries.sql
npx prisma db execute --file assignments/postgresql/index.sql
```

For a meaningful index comparison, run only the final `EXPLAIN ANALYZE` statement from `queries.sql` before and after `index.sql` using a PostgreSQL SQL client that displays result rows. `prisma db execute` reports execution success, but intentionally does not print query result sets. The application database is not reset or its existing tables modified.

## Query coverage

`queries.sql` includes CRUD with `RETURNING`, an author/book JOIN, genre aggregation with `GROUP BY`, stable `LIMIT`/`OFFSET` pagination, an explicit COMMIT and ROLLBACK check, and an `EXPLAIN ANALYZE` lookup. `sample-data.sql` adds a deterministic 10,000-row catalog to make the selective title lookup useful for plan comparison. `index.sql` adds a B-tree index on title.

## Execution record

Executed `schema.sql` and `sample-data.sql` with `npx prisma db execute --file ...`; both reported `Script executed successfully`. `prisma migrate status` also reported the application's existing migration up to date. The assignment schema held 10,004 books (four named examples and 10,000 generated samples), three authors, and three loans. Re-running the seed succeeded without duplicating rows.

The SQL demonstrations were run against the configured PostgreSQL database through a single-session PostgreSQL client. CRUD returned the inserted row, the updated `Course Demo` genre, and the deleted row. The author JOIN returned 10,004 rows; genre grouping returned Fantasy 5,001 and Science Fiction 5,003; page 2 returned IDs 2 and 3. The COMMIT block completed. After ROLLBACK, Dune remained `Science Fiction`.

For `Catalog Sample 09999`, `EXPLAIN ANALYZE` before the title index showed a sequential scan, 10,003 rows removed, and 0.475 ms execution. After `books_title_lookup_idx`, it showed a bitmap index scan plus heap scan, one matching row, and 0.064 ms execution. Timings are one local run and can vary; they demonstrate this query plan on this dataset, not a general performance guarantee.

AI (Codex) assisted with relational design, SQL drafting, execution workflow, and documentation. The SQL scripts were executed against the configured PostgreSQL database; results above are observed output, not simulated claims.

