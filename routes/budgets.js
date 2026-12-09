const router = require('express').Router();
const db = require('../db');

// Atgriež budžetus norādītajam mēnesim un gadam.
router.get('/', (req, res) => {
  const month = Number(req.query.month);
  const year = Number(req.query.year);
  if (!month || !year) return res.status(400).json({ error: 'Norādi month un year' });
  const ym = `${year}-${String(month).padStart(2, '0')}`;

  const rows = db.prepare(`
    SELECT b.id, b.category_id, c.name AS category_name, b.amount_cents,
      COALESCE((SELECT SUM(t.amount_cents) FROM transactions t
        WHERE t.type = 'expense'
          AND t.user_id = b.user_id
          AND substr(t.transaction_date, 1, 7) = ?
          AND (b.category_id IS NULL OR t.category_id = b.category_id)), 0) AS spent_cents
    FROM budgets b LEFT JOIN categories c ON c.id = b.category_id AND c.user_id = b.user_id
    WHERE b.month = ? AND b.year = ? AND b.user_id = ?`).all(ym, month, year, req.user.id);

  res.json(rows.map(r => ({
    ...r,
    remaining_cents: r.amount_cents - r.spent_cents,
    exceeded: r.spent_cents > r.amount_cents
  })));
});

// Izveido budžetu, norādot kategoriju (vai null visām kategorijām), mēnesi, gadu un summu.
router.post('/', (req, res) => {
  const { category_id = null, month, year, amount } = req.body;
  const cents = Math.round(Number(amount) * 100);
  if (!(month >= 1 && month <= 12) || !year) return res.status(400).json({ error: 'Nederīgs mēnesis vai gads' });
  if (!Number.isFinite(cents) || cents <= 0) return res.status(400).json({ error: 'Summai jābūt lielākai par 0' });
  if (category_id !== null && !db.prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?')
    .get(category_id, req.user.id)) {
    return res.status(400).json({ error: 'Nederīga kategorija' });
  }

  db.transaction(() => {
    db.prepare('DELETE FROM budgets WHERE user_id = ? AND category_id IS ? AND month = ? AND year = ?')
      .run(req.user.id, category_id, month, year);
    db.prepare('INSERT INTO budgets (user_id, category_id, month, year, amount_cents) VALUES (?,?,?,?,?)')
      .run(req.user.id, category_id, month, year, cents);
  })();
  res.status(201).json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (!info.changes) return res.status(404).json({ error: 'Nav atrasts' });
  res.json({ ok: true });
});

module.exports = router;