INSERT INTO assignment_library.authors (id, name, email) VALUES
  (1, 'Frank Herbert', 'frank.herbert@example.test'),
  (2, 'Ursula K. Le Guin', 'ursula.leguin@example.test'),
  (3, 'Octavia E. Butler', 'octavia.butler@example.test')
ON CONFLICT (id) DO NOTHING;

INSERT INTO assignment_library.books (id, title, isbn, genre, author_id, published_year) VALUES
  (1, 'Dune', '9780441172719', 'Science Fiction', 1, 1965),
  (2, 'The Left Hand of Darkness', '9780441478125', 'Science Fiction', 2, 1969),
  (3, 'A Wizard of Earthsea', '9780547773742', 'Fantasy', 2, 1968),
  (4, 'Kindred', '9780807083697', 'Science Fiction', 3, 1979)
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('assignment_library.books', 'id'),
              (SELECT max(id) FROM assignment_library.books));

-- A larger deterministic catalog makes the title-index plan comparison useful.
INSERT INTO assignment_library.books (title, isbn, genre, author_id, published_year)
SELECT
  'Catalog Sample ' || lpad(n::text, 5, '0'),
  '9790000' || lpad(n::text, 6, '0'),
  CASE WHEN n % 2 = 0 THEN 'Science Fiction' ELSE 'Fantasy' END,
  (n % 3) + 1,
  1950 + (n % 77)
FROM generate_series(1, 10000) AS n
ON CONFLICT (isbn) DO NOTHING;

INSERT INTO assignment_library.loans (id, book_id, borrower_name, borrowed_at, due_at, returned_at) VALUES
  (1, 1, 'Maya', DATE '2026-11-01', DATE '2026-11-15', DATE '2026-11-12'),
  (2, 2, 'Omar', DATE '2026-11-04', DATE '2026-11-18', NULL),
  (3, 1, 'Leen', DATE '2026-11-10', DATE '2026-11-24', NULL)
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('assignment_library.authors', 'id'),
              (SELECT max(id) FROM assignment_library.authors));
SELECT setval(pg_get_serial_sequence('assignment_library.books', 'id'),
              (SELECT max(id) FROM assignment_library.books));
SELECT setval(pg_get_serial_sequence('assignment_library.loans', 'id'),
              (SELECT max(id) FROM assignment_library.loans));

