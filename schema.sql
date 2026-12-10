-- Menu items table
-- name:       required, 1 to 80 characters after trimming spaces
-- category:   one of drinks, bakes, snacks
-- price_inr:  whole rupees, 0 to 10000
-- available:  1 = available, 0 = not available
CREATE TABLE IF NOT EXISTS menu_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80),
  category    TEXT    NOT NULL CHECK (category IN ('drinks', 'bakes', 'snacks')),
  price_inr   INTEGER NOT NULL CHECK (price_inr >= 0 AND price_inr <= 10000),
  available   INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
