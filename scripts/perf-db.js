// Veiktspējas mērījumi datubāzes līmenī. Skripts neskar finance.db:
// tas izveido pagaidu datubāzi sistēmas pagaidu mapē un to dzēš beigās.
// Palaišana: node scripts/perf-db.js
const Database = require('better-sqlite3');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { performance } = require('perf_hooks');

const USERS = 50;
const PER_USER = 2000;
const RUNS = 200;

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'finance-perf-'));
const file = path.join(tempDir, 'finance_perf.db');
let db;

function removeIfExists(filePath) {
  try {
    fs.unlinkSync(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

try {
  db = new Database(file);

  db.exec(`
  CREATE TABLE categories (id INTEGER PRIMARY KEY, user_id INTEGER, name TEXT, type TEXT);
  CREATE TABLE transactions (
    id INTEGER PRIMARY KEY, user_id INTEGER, category_id INTEGER, title TEXT,
    amount_cents INTEGER, type TEXT, transaction_date TEXT, description TEXT
  );
  `);

  const rnd = n => Math.floor(Math.random() * n);
  const pad = n => String(n).padStart(2, '0');

  const insCat = db.prepare('INSERT INTO categories (user_id, name, type) VALUES (?, ?, ?)');
  const insTx = db.prepare(`INSERT INTO transactions
    (user_id, category_id, title, amount_cents, type, transaction_date)
    VALUES (?, ?, ?, ?, ?, ?)`);
  const CATS = [
    ['Alga', 'income'],
    ['Pārtika', 'expense'],
    ['Transports', 'expense'],
    ['Rēķini', 'expense'],
    ['Izklaide', 'expense']
  ];

  db.transaction(() => {
    for (let u = 1; u <= USERS; u++) {
      const cats = CATS.map(([name, type]) => ({
        id: insCat.run(u, name, type).lastInsertRowid,
        type
      }));
      for (let i = 0; i < PER_USER; i++) {
        const c = cats[rnd(cats.length)];
        const date = `${2025 + rnd(2)}-${pad(1 + rnd(12))}-${pad(1 + rnd(28))}`;
        insTx.run(u, c.id, 'Tests ' + i, 100 + rnd(20000), c.type, date);
      }
    }
  })();

  const QUERIES = {
    'Mēneša kopsummas': w => `
      SELECT COALESCE(SUM(CASE WHEN t.type='income'  THEN t.amount_cents END), 0) AS inc,
             COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount_cents END), 0) AS exp
      FROM transactions t WHERE ${w}`,
    'Izdevumi pa kategorijām': w => `
      SELECT c.name, SUM(t.amount_cents) AS total
      FROM transactions t JOIN categories c ON c.id = t.category_id
      WHERE t.type = 'expense' AND ${w}
      GROUP BY c.id ORDER BY total DESC`,
    'Darījumu saraksts': w => `
      SELECT t.*, c.name AS category_name
      FROM transactions t JOIN categories c ON c.id = t.category_id
      WHERE ${w}
      ORDER BY t.transaction_date DESC, t.id DESC`
  };

  const WHERE = {
    substr: 't.user_id = @u AND substr(t.transaction_date, 1, 7) = @ym',
    range: 't.user_id = @u AND t.transaction_date >= @from AND t.transaction_date < @to'
  };

  function monthInfo(y, m) {
    return {
      ym: `${y}-${pad(m)}`,
      from: `${y}-${pad(m)}-01`,
      to: m === 12 ? `${y + 1}-01-01` : `${y}-${pad(m + 1)}-01`
    };
  }

  function paramsFor(variant, u, y, m) {
    const { ym, from, to } = monthInfo(y, m);
    return variant === 'substr' ? { u, ym } : { u, from, to };
  }

  function bench(name, variant) {
    const stmt = db.prepare(QUERIES[name](WHERE[variant]));
    stmt.all(paramsFor(variant, 1, 2026, 6));
    const t0 = performance.now();
    for (let i = 0; i < RUNS; i++) {
      stmt.all(paramsFor(variant, 1 + rnd(USERS), 2025 + rnd(2), 1 + rnd(12)));
    }
    return (performance.now() - t0) / RUNS;
  }

  function plan(variant) {
    const sql = 'EXPLAIN QUERY PLAN ' + QUERIES['Mēneša kopsummas'](WHERE[variant]);
    return db.prepare(sql).all(paramsFor(variant, 1, 2026, 6)).map(r => r.detail).join(' | ');
  }

  const names = Object.keys(QUERIES);
  const planBefore = plan('substr');
  const before = {};
  for (const name of names) before[name] = bench(name, 'substr');

  db.exec('CREATE INDEX idx_tx_user_date ON transactions (user_id, transaction_date)');
  db.exec('ANALYZE');

  const planIndex = plan('substr');
  const planRange = plan('range');
  const withIndex = {};
  const withRange = {};
  for (const name of names) {
    withIndex[name] = bench(name, 'substr');
    withRange[name] = bench(name, 'range');
  }

  const sizeMB = (fs.statSync(file).size / 1024 / 1024).toFixed(1);
  console.log(`Darījumu skaits: ${USERS * PER_USER}, datubāzes izmērs: ${sizeMB} MB, atkārtojumi: ${RUNS}\n`);
  console.table(names.map(name => ({
    'Vaicājums': name,
    'Bez indeksa (ms)': before[name].toFixed(3),
    'Ar indeksu (ms)': withIndex[name].toFixed(3),
    'Indekss + datuma diapazons (ms)': withRange[name].toFixed(3)
  })));
  console.log('Izpildes plāns (mēneša kopsummas):');
  console.log('  bez indeksa          :', planBefore);
  console.log('  ar indeksu           :', planIndex);
  console.log('  indekss + diapazons  :', planRange);
} finally {
  try {
    if (db && db.open) db.close();
  } finally {
    removeIfExists(file);
    removeIfExists(file + '-wal');
    removeIfExists(file + '-shm');
    fs.rmdirSync(tempDir);
  }
}
