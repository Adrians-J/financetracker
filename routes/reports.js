const router = require('express').Router();
const db = require('../db');

// GET /api/reports/monthly?month=2026-11
router.get('/monthly', (req, res) => {
  const month = req.query.month;
  if (!/^\d{4}-\d{2}$/.test(month || '')) return res.status(400).json({ error: 'Norādi month=YYYY-MM' });

  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type='income'  THEN amount_cents END),0) AS income_cents,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount_cents END),0) AS expense_cents
    FROM transactions WHERE substr(transaction_date,1,7) = ?`).get(month);

  const byCategory = db.prepare(`
    SELECT c.name, SUM(t.amount_cents) AS total_cents
    FROM transactions t JOIN categories c ON c.id = t.category_id
    WHERE t.type='expense' AND substr(t.transaction_date,1,7) = ?
    GROUP BY c.id ORDER BY total_cents DESC`).all(month);

  res.json({ month, ...totals, balance_cents: totals.income_cents - totals.expense_cents, byCategory });
});

module.exports = router;