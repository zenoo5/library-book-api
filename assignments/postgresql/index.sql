-- ISBN is a natural high-selectivity lookup for this catalog. Keep the explicit
-- index demonstration separate from schema creation for before/after comparison.
CREATE INDEX IF NOT EXISTS books_title_lookup_idx
  ON assignment_library.books (title);

