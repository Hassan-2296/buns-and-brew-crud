// Uses Node's built-in SQLite module, so no native build or extra database package is needed
const { DatabaseSync } = require("node:sqlite");
const fs = require("fs");
const path = require("path");

// The database is a single file, so data survives server restarts
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "data", "app.db");
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

// Create the table from schema.sql (does nothing if it already exists)
const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
db.exec(schema);

// Add sample items only on the very first run, so restarts don't duplicate them
const { n } = db.prepare("SELECT COUNT(*) AS n FROM menu_items").get();
if (n === 0) {
  const insert = db.prepare(
    "INSERT INTO menu_items (name, category, price_inr, available) VALUES (?, ?, ?, ?)"
  );
  db.exec("BEGIN");
  try {
    insert.run("Espresso", "drinks", 120, 1);
    insert.run("Cappuccino", "drinks", 160, 1);
    insert.run("Bun maska", "bakes", 50, 1);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

module.exports = db;
