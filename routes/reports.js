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

// GET /api/reports/export?month=2026-11  ->  CSV fails
router.get('/export', (req, res) => {
  const month = req.query.month;
  if (!/^\d{4}-\d{2}$/.test(month || '')) return res.status(400).json({ error: 'Norādi month=YYYY-MM' });

  const rows = db.prepare(`
    SELECT t.transaction_date, t.title, c.name AS category, t.type, t.amount_cents, t.description
    FROM transactions t JOIN categories c ON c.id = t.category_id
    WHERE substr(t.transaction_date, 1, 7) = ?
    ORDER BY t.transaction_date, t.id`).all(month);

  // Aizsardzība pret formulām Excel šūnās (=, +, -, @) un pēdiņu apstrāde
  const q = v => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };

  const lines = ['Datums;Nosaukums;Kategorija;Veids;Summa;Apraksts'];
  for (const r of rows) {
    lines.push([
      r.transaction_date,
      q(r.title),
      q(r.category),
      r.type === 'income' ? 'Ienākums' : 'Izdevums',
      (r.amount_cents / 100).toFixed(2).replace('.', ','),
      q(r.description)
    ].join(';'));
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="financetracker_${month}.csv"`);
  res.send('\uFEFF' + lines.join('\r\n')); // BOM, lai Excel pareizi rāda garumzīmes
});

module.exports = router;