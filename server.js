const express = require("express");
const path = require("path");
const db = require("./db");
const { validateItem } = require("./validation");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const COLUMNS = "id, name, category, price_inr, available, created_at, updated_at";

// Prepared statements: values are passed as parameters, which prevents SQL injection
const queries = {
  listAll: db.prepare(`SELECT ${COLUMNS} FROM menu_items ORDER BY id`),
  findById: db.prepare(`SELECT ${COLUMNS} FROM menu_items WHERE id = ?`),
  insert: db.prepare(
    `INSERT INTO menu_items (name, category, price_inr, available)
     VALUES (@name, @category, @price_inr, @available)`
  ),
  update: db.prepare(
    `UPDATE menu_items
     SET name = @name, category = @category, price_inr = @price_inr,
         available = @available, updated_at = datetime('now')
     WHERE id = @id`
  ),
  remove: db.prepare("DELETE FROM menu_items WHERE id = ?"),
};

// The database stores available as 0/1; the API sends true/false
function toApi(row) {
  return { ...row, available: row.available === 1 };
}

// Turns the :id from the URL into a positive whole number, or null if invalid
function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /api/items: list all items
app.get("/api/items", (req, res) => {
  res.json(queries.listAll.all().map(toApi));
});

// GET /api/items/:id: get one item
app.get("/api/items/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "id must be a positive whole number" });
  }
  const row = queries.findById.get(id);
  if (!row) {
    return res.status(404).json({ error: `Item ${id} not found` });
  }
  res.json(toApi(row));
});

// POST /api/items: create an item
app.post("/api/items", (req, res) => {
  const { errors, value } = validateItem(req.body);
  if (errors) {
    return res.status(400).json({ error: "Validation failed", details: errors });
  }
  const result = queries.insert.run(value);
  const row = queries.findById.get(result.lastInsertRowid);
  res.status(201).location(`/api/items/${row.id}`).json(toApi(row));
});

// PUT /api/items/:id: replace an existing item
app.put("/api/items/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "id must be a positive whole number" });
  }
  if (!queries.findById.get(id)) {
    return res.status(404).json({ error: `Item ${id} not found` });
  }
  const { errors, value } = validateItem(req.body);
  if (errors) {
    return res.status(400).json({ error: "Validation failed", details: errors });
  }
  queries.update.run({ ...value, id });
  res.json(toApi(queries.findById.get(id)));
});

// DELETE /api/items/:id: remove an item
app.delete("/api/items/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "id must be a positive whole number" });
  }
  const result = queries.remove.run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: `Item ${id} not found` });
  }
  res.status(204).end();
});

// Any API route that does not exist
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Errors, such as malformed JSON or unexpected database problems
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Buns & Brew admin running at http://localhost:${PORT}`);
  });
}

module.exports = app;
