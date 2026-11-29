-- Execute sections in order against the assignment_library schema.
-- CRUD: create a temporary demonstration book, read it, update, then delete it.
INSERT INTO assignment_library.books (title, isbn, genre, author_id, published_year)
VALUES ('CRUD demonstration', '9780000000001', 'Reference', 1, 2026)
RETURNING id, title, isbn;

SELECT id, title, genre FROM assignment_library.books WHERE isbn = '9780000000001';

UPDATE assignment_library.books SET genre = 'Course Demo'
WHERE isbn = '9780000000001' RETURNING id, title, genre;

DELETE FROM assignment_library.books WHERE isbn = '9780000000001' RETURNING id, title;

-- JOIN: books with their author.
SELECT b.title, a.name AS author
FROM assignment_library.books AS b
JOIN assignment_library.authors AS a ON a.id = b.author_id
ORDER BY b.title;

-- GROUP BY: count books by genre.
SELECT genre, count(*) AS book_count
FROM assignment_library.books
GROUP BY genre
ORDER BY genre;

-- Pagination: deterministic ordering with LIMIT/OFFSET.
SELECT id, title FROM assignment_library.books ORDER BY id LIMIT 2 OFFSET 1;

-- COMMIT: this small change is retained.
BEGIN;
UPDATE assignment_library.books SET published_year = published_year
WHERE isbn = '9780441172719';
COMMIT;

-- ROLLBACK: this temporary change is discarded.
BEGIN;
UPDATE assignment_library.books SET genre = 'Rollback check'
WHERE isbn = '9780441172719';
ROLLBACK;
SELECT isbn, genre FROM assignment_library.books WHERE isbn = '9780441172719';

-- Run this once before creating the index, then run again after index.sql.
EXPLAIN ANALYZE
SELECT id, title FROM assignment_library.books WHERE title = 'Catalog Sample 09999';

