const Database = require('better-sqlite3');
const db = new Database(process.env.DB_PATH || 'finance.db');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income','expense')),
  UNIQUE (name, type)
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  title TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  type TEXT NOT NULL CHECK (type IN ('income','expense')),
  transaction_date TEXT NOT NULL,          -- YYYY-MM-DD
  description TEXT
);

CREATE TABLE IF NOT EXISTS budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER REFERENCES categories(id),  -- NULL = kopējais mēneša budžets
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  UNIQUE (category_id, month, year)
);
`);

db.exec(`
CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  target_cents INTEGER NOT NULL CHECK (target_cents > 0),
  saved_cents INTEGER NOT NULL DEFAULT 0 CHECK (saved_cents >= 0)
);
`);

// Kategoriju ikonas un krāsas (vecās datubāzes tiek papildinātas automātiski)
const catCols = db.prepare('PRAGMA table_info(categories)').all().map(c => c.name);
if (!catCols.includes('icon'))  db.exec("ALTER TABLE categories ADD COLUMN icon TEXT NOT NULL DEFAULT '🏷️'");
if (!catCols.includes('color')) db.exec("ALTER TABLE categories ADD COLUMN color TEXT NOT NULL DEFAULT '#6a11cb'");

// Sākuma kategorijas
const count = db.prepare('SELECT COUNT(*) c FROM categories').get().c;
if (count === 0) {
  const ins = db.prepare('INSERT INTO categories (name, type) VALUES (?, ?)');
  ['Alga', 'Stipendija', 'Cits ienākums'].forEach(n => ins.run(n, 'income'));
  ['Pārtika', 'Transports', 'Izklaide', 'Rēķini', 'Veselība'].forEach(n => ins.run(n, 'expense'));
}

// Noklusējuma kategorijām uzliek ikonas un krāsas (tikai tām, kas vēl nav mainītas)
const STYLE = {
  'Alga': ['💼', '#11998e'], 'Stipendija': ['🎓', '#8e54e4'], 'Cits ienākums': ['💰', '#f7971e'],
  'Pārtika': ['🛒', '#4776e6'], 'Transports': ['🚌', '#f7971e'], 'Izklaide': ['🎮', '#00c6ff'],
  'Rēķini': ['🧾', '#f953c6'], 'Veselība': ['💊', '#ff7e5f']
};
const setStyle = db.prepare(
  "UPDATE categories SET icon = ?, color = ? WHERE name = ? AND icon = '🏷️' AND color = '#6a11cb'");
for (const [name, [icon, color]] of Object.entries(STYLE)) setStyle.run(icon, color, name);

module.exports = db;