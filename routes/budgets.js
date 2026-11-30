const router = require('express').Router();
const db = require('../db');

// GET /api/budgets?month=11&year=2026
router.get('/', (req, res) => {
  const month = Number(req.query.month);
  const year = Number(req.query.year);
  if (!month || !year) return res.status(400).json({ error: 'Norādi month un year' });
  const ym = `${year}-${String(month).padStart(2, '0')}`;

  const rows = db.prepare(`
    SELECT b.id, b.category_id, c.name AS category_name, b.amount_cents,
      COALESCE((SELECT SUM(t.amount_cents) FROM transactions t
        WHERE t.type = 'expense'
          AND substr(t.transaction_date, 1, 7) = ?
          AND (b.category_id IS NULL OR t.category_id = b.category_id)), 0) AS spent_cents
    FROM budgets b LEFT JOIN categories c ON c.id = b.category_id
    WHERE b.month = ? AND b.year = ?`).all(ym, month, year);

  res.json(rows.map(r => ({
    ...r,
    remaining_cents: r.amount_cents - r.spent_cents,
    exceeded: r.spent_cents > r.amount_cents
  })));
});

// POST /api/budgets  { category_id (vai null), month, year, amount }
router.post('/', (req, res) => {
  const { category_id = null, month, year, amount } = req.body;
  const cents = Math.round(Number(amount) * 100);
  if (!(month >= 1 && month <= 12) || !year) return res.status(400).json({ error: 'Nederīgs mēnesis vai gads' });
  if (!Number.isFinite(cents) || cents <= 0) return res.status(400).json({ error: 'Summai jābūt lielākai par 0' });

  db.transaction(() => {
    db.prepare('DELETE FROM budgets WHERE category_id IS ? AND month = ? AND year = ?').run(category_id, month, year);
    db.prepare('INSERT INTO budgets (category_id, month, year, amount_cents) VALUES (?,?,?,?)')
      .run(category_id, month, year, cents);
  })();
  res.status(201).json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM budgets WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Nav atrasts' });
  res.json({ ok: true });
});

module.exports = router;