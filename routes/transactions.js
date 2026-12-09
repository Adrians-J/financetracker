const router = require('express').Router();
const db = require('../db');

function validate(b) {
  const errors = [];
  if (!b.title || !String(b.title).trim()) errors.push('Nosaukums ir obligāts');
  const amount = Number(b.amount);
  if (!Number.isFinite(amount) || amount <= 0) errors.push('Summai jābūt lielākai par 0');
  if (!['income', 'expense'].includes(b.type)) errors.push('Nederīgs veids');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.transaction_date || '')) errors.push('Nederīgs datums');
  if (!b.category_id) errors.push('Kategorija ir obligāta');
  return errors;
}

// Atgriež darījumus, kurus var filtrēt pēc mēneša, kategorijas, veida un nosaukuma.
router.get('/', (req, res) => {
  const { month, category_id, type, q } = req.query;
  let sql = `SELECT t.*, c.name AS category_name
             FROM transactions t JOIN categories c ON c.id = t.category_id AND c.user_id = t.user_id
             WHERE t.user_id = ?`;
  const p = [req.user.id];
  if (month)       { sql += ` AND substr(t.transaction_date,1,7) = ?`; p.push(month); }
  if (category_id) { sql += ` AND t.category_id = ?`; p.push(category_id); }
  if (type)        { sql += ` AND t.type = ?`; p.push(type); }
  if (q)           { sql += ` AND t.title LIKE ?`; p.push(`%${q}%`); }
  sql += ` ORDER BY t.transaction_date DESC, t.id DESC`;
  res.json(db.prepare(sql).all(...p));
});

router.post('/', (req, res) => {
  const errors = validate(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const b = req.body;
  const category = db.prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?')
    .get(b.category_id, req.user.id);
  if (!category) return res.status(400).json({ errors: ['Nederīga kategorija'] });
  const info = db.prepare(`INSERT INTO transactions
    (user_id, category_id, title, amount_cents, type, transaction_date, description)
    VALUES (?,?,?,?,?,?,?)`)
    .run(req.user.id, b.category_id, b.title.trim(), Math.round(b.amount * 100), b.type, b.transaction_date, b.description || null);
  res.status(201).json({ id: info.lastInsertRowid });
});

router.put('/:id', (req, res) => {
  const errors = validate(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const b = req.body;
  const category = db.prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?')
    .get(b.category_id, req.user.id);
  if (!category) return res.status(400).json({ errors: ['Nederīga kategorija'] });
  const info = db.prepare(`UPDATE transactions SET category_id=?, title=?, amount_cents=?,
    type=?, transaction_date=?, description=? WHERE id=? AND user_id=?`)
    .run(b.category_id, b.title.trim(), Math.round(b.amount * 100), b.type, b.transaction_date, b.description || null, req.params.id, req.user.id);
  if (!info.changes) return res.status(404).json({ error: 'Nav atrasts' });
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (!info.changes) return res.status(404).json({ error: 'Nav atrasts' });
  res.json({ ok: true });
});

module.exports = router;