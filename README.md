# Buns & Brew Menu Admin

A small full-stack app for managing Buns & Brew menu items. A browser frontend talks to a REST API, and the API stores everything in a SQLite database. Changes are written to a file, so they survive a server restart.

## Tech stack

- **Database:** SQLite, through Node's built-in `node:sqlite` module (no extra packages to install)
- **API:** Node.js with Express
- **Frontend:** Plain HTML, CSS and JavaScript (no framework)

## Project structure

```
buns-and-brew-crud/
├── server.js        Express routes (REST API) and static file serving
├── db.js            Opens the database, applies the schema, adds sample data on first run
├── schema.sql       The table design
├── validation.js    Input checks that run before anything is written
├── public/
│   ├── index.html   Frontend page
│   └── app.js       Frontend logic: calls the API and updates the page
├── package.json
├── .gitignore
└── README.md
```

## Setup

You need **Node.js 22.13 or newer** (Node 24 or 26 also works). Check with `node -v`.

```bash
npm install
npm start
```

Open http://localhost:3000 in your browser. On the first run, the app creates `data/app.db` and adds three sample items.

Node may print an "ExperimentalWarning" about SQLite when the server starts. This is expected and harmless.

## Schema

The table `menu_items` is defined in `schema.sql`:

| Column       | Type    | Rules                                        |
|--------------|---------|----------------------------------------------|
| `id`         | INTEGER | Primary key, assigned automatically          |
| `name`       | TEXT    | Required, 1 to 80 characters after trimming  |
| `category`   | TEXT    | One of `drinks`, `bakes`, `snacks`           |
| `price_inr`  | INTEGER | Whole rupees, 0 to 10000                     |
| `available`  | INTEGER | 1 = available, 0 = not available, default 1  |
| `created_at` | TEXT    | Set by the database when the row is created  |
| `updated_at` | TEXT    | Set by the database on every update          |

## API endpoints

| Method | Path              | Purpose         | Success | Missing record | Invalid input |
|--------|-------------------|-----------------|---------|----------------|---------------|
| GET    | `/api/items`      | List all items  | 200     | n/a            | n/a           |
| GET    | `/api/items/:id`  | Get one item    | 200     | 404            | 400           |
| POST   | `/api/items`      | Create an item  | 201     | n/a            | 400           |
| PUT    | `/api/items/:id`  | Replace an item | 200     | 404            | 400           |
| DELETE | `/api/items/:id`  | Delete an item  | 204     | 404            | 400           |

Validation failures return 400 with a body like this:

```json
{ "error": "Validation failed", "details": { "price_inr": "Price must be a whole number of rupees from 0 to 10000" } }
```

## Validation rules

| Field       | Rule                                                        |
|-------------|-------------------------------------------------------------|
| `name`      | Required, 1 to 80 characters after trimming spaces          |
| `category`  | Must be `drinks`, `bakes` or `snacks`                       |
| `price_inr` | Whole number from 0 to 10000                                |
| `available` | `true` or `false`, defaults to `true` when left out         |

Validation runs in two places. The browser checks first to give quick feedback. The server checks again before saving, and that is the check that matters, since anyone can send requests directly to the API.

## Check that changes survive a restart

1. Start the server with `npm start` and open http://localhost:3000.
2. Add an item, for example "Cold coffee", category Drinks, price 180.
3. Stop the server with `Ctrl+C`.
4. Start it again with `npm start`.
5. Refresh the page. The new item should still be listed.

To reset all data, stop the server and delete the `data` folder.

## Decisions

- **SQLite with `node:sqlite`:** A real SQL database stored in one file. Using Node's built-in module means nothing needs compiling, so the project installs on any supported Node version without extra build tools.
- **Prepared statements:** Values are passed as parameters rather than joined into SQL text, which prevents SQL injection.
- **Two layers of validation:** Browser checks improve the experience, and server checks protect the data.
- **Whole rupees:** Prices are stored as whole rupees (`price_inr`) to keep the example simple. Store paise instead if decimal prices are needed.
- **Fixed categories:** Categories are limited to three values, enforced by both the schema and the validation code.
- **Safe display:** The frontend sets text with `textContent` rather than `innerHTML`, so item names cannot inject HTML.
- **Sample data:** The three sample items are added only when the table is empty, so restarts do not create duplicates.
- **Timestamps:** `created_at` and `updated_at` are set by the database, in UTC.

## Troubleshooting

- **`Cannot find module 'node:sqlite'`:** Your Node version is too old. Install Node.js LTS from https://nodejs.org and check again with `node -v`.
- **`npm install` fails with `EPERM` or "operation not permitted":** OneDrive is locking files in the folder. Pause OneDrive syncing, close any terminal open in the folder, delete the `node_modules` folder, and run `npm install` again. Moving the project to a folder outside OneDrive, such as `C:\projects`, avoids this.
- **Port 3000 is already in use:** Stop the other program, or use another port. In Command Prompt, run `set PORT=3001` and then `npm start`.
- **Page says "Could not load items":** Make sure the server window shows that it is running, and open http://localhost:3000 rather than opening `index.html` directly.
