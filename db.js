const Database = require('better-sqlite3');
const db = new Database(process.env.DB_PATH || 'finance.db');

db.pragma('foreign_keys = OFF'); // only while migrating

db.exec(`
CREATE TABLE IF NOT EXISTS visitors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES visitors(id),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income','expense')),
  icon TEXT NOT NULL DEFAULT '🏷️',
  color TEXT NOT NULL DEFAULT '#6a11cb',
  UNIQUE (user_id, name, type)
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES visitors(id),
  category_id INTEGER NOT NULL REFERENCES categories(id),
  title TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  type TEXT NOT NULL CHECK (type IN ('income','expense')),
  transaction_date TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES visitors(id),
  category_id INTEGER REFERENCES categories(id),
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  UNIQUE (category_id, month, year)
);

CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES visitors(id),
  name TEXT NOT NULL,
  target_cents INTEGER NOT NULL CHECK (target_cents > 0),
  saved_cents INTEGER NOT NULL DEFAULT 0 CHECK (saved_cents >= 0)
);
`);

// --- Migrations for databases created before per-visitor data existed ---
const colsOf = t => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);

const catCols = colsOf('categories');
if (!catCols.includes('icon'))  db.exec("ALTER TABLE categories ADD COLUMN icon TEXT NOT NULL DEFAULT '🏷️'");
if (!catCols.includes('color')) db.exec("ALTER TABLE categories ADD COLUMN color TEXT NOT NULL DEFAULT '#6a11cb'");

// The old UNIQUE (name, type) must become UNIQUE (user_id, name, type): rebuild the table
if (!colsOf('categories').includes('user_id')) {
  db.transaction(() => {
    db.exec(`
      DROP TABLE IF EXISTS categories_new;
      CREATE TABLE categories_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER REFERENCES visitors(id),
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income','expense')),
        icon TEXT NOT NULL DEFAULT '🏷️',
        color TEXT NOT NULL DEFAULT '#6a11cb',
        UNIQUE (user_id, name, type)
      );
      INSERT INTO categories_new (id, name, type, icon, color)
        SELECT id, name, type, icon, color FROM categories;
      DROP TABLE categories;
      ALTER TABLE categories_new RENAME TO categories;
    `);
  })();
}

for (const t of ['transactions', 'budgets', 'goals']) {
  if (!colsOf(t).includes('user_id')) {
    db.exec(`ALTER TABLE ${t} ADD COLUMN user_id INTEGER REFERENCES visitors(id)`);
  }
}

db.pragma('foreign_keys = ON');

db.exec(`
CREATE INDEX IF NOT EXISTS idx_tx_user_date ON transactions (user_id, transaction_date);
CREATE INDEX IF NOT EXISTS idx_cat_user ON categories (user_id);
`);

// --- Default categories for every new visitor ---
const DEFAULTS = [
  ['Alga', 'income', '💼', '#11998e'], ['Stipendija', 'income', '🎓', '#8e54e4'],
  ['Cits ienākums', 'income', '💰', '#f7971e'],
  ['Pārtika', 'expense', '🛒', '#4776e6'], ['Transports', 'expense', '🚌', '#f7971e'],
  ['Izklaide', 'expense', '🎮', '#00c6ff'], ['Rēķini', 'expense', '🧾', '#f953c6'],
  ['Veselība', 'expense', '💊', '#ff7e5f']
];

const setStyle = db.prepare(`UPDATE categories SET icon = ?, color = ?
  WHERE name = ? AND icon = '🏷️' AND color = '#6a11cb' AND user_id IS NULL`);
for (const [name, , icon, color] of DEFAULTS) setStyle.run(icon, color, name);

function seedUser(userId) {
  const ins = db.prepare('INSERT INTO categories (user_id, name, type, icon, color) VALUES (?,?,?,?,?)');
  for (const [name, type, icon, color] of DEFAULTS) ins.run(userId, name, type, icon, color);
}

// The very first visitor takes over data created before this feature (your local data)
function claimOrphans(userId) {
  for (const t of ['categories', 'transactions', 'budgets', 'goals']) {
    db.prepare(`UPDATE ${t} SET user_id = ? WHERE user_id IS NULL`).run(userId);
  }
}

// Delete visitors (and all their data) that have not returned for N days
function pruneVisitors(days = 90) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const old = db.prepare('SELECT id FROM visitors WHERE last_seen < ?').all(cutoff);
  if (!old.length) return;
  db.transaction(() => {
    for (const { id } of old) {
      for (const t of ['transactions', 'budgets', 'goals', 'categories']) {
        db.prepare(`DELETE FROM ${t} WHERE user_id = ?`).run(id);
      }
      db.prepare('DELETE FROM visitors WHERE id = ?').run(id);
    }
  })();
  console.log(`Dzēsti neaktīvie apmeklētāji: ${old.length}`);
}
pruneVisitors();
setInterval(pruneVisitors, 24 * 60 * 60 * 1000).unref();

Object.assign(db, { seedUser, claimOrphans });
module.exports = db;
