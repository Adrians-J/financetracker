const router = require('express').Router();
const db = require('../db');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Fonts ar latviešu burtu atbalstu (standarta PDF fonti garumzīmes nerāda)
const FONT_SETS = [
  [path.join(__dirname, '..', 'fonts', 'regular.ttf'), path.join(__dirname, '..', 'fonts', 'bold.ttf')],
  ['C:/Windows/Fonts/arial.ttf', 'C:/Windows/Fonts/arialbd.ttf'],
  ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']
];
const FONTS = FONT_SETS.find(([r, b]) => fs.existsSync(r) && fs.existsSync(b));

// Atgriež mēneša pārskatu ar ieņēmumiem, izdevumiem, atlikumu un izdevumiem pa kategorijām.
router.get('/monthly', (req, res) => {
  const month = req.query.month;
  if (!/^\d{4}-\d{2}$/.test(month || '')) return res.status(400).json({ error: 'Norādi month=YYYY-MM' });

  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type='income'  THEN amount_cents END),0) AS income_cents,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount_cents END),0) AS expense_cents
    FROM transactions WHERE user_id = ? AND substr(transaction_date,1,7) = ?`).get(req.user.id, month);

  const byCategory = db.prepare(`
    SELECT c.name, SUM(t.amount_cents) AS total_cents
    FROM transactions t JOIN categories c ON c.id = t.category_id AND c.user_id = t.user_id
    WHERE t.user_id = ? AND t.type='expense' AND substr(t.transaction_date,1,7) = ?
    GROUP BY c.id ORDER BY total_cents DESC`).all(req.user.id, month);

  res.json({ month, ...totals, balance_cents: totals.income_cents - totals.expense_cents, byCategory });
});

// Izveido PDF pārskatu par norādīto mēnesi.
router.get('/pdf', (req, res) => {
  const month = req.query.month;
  if (!/^\d{4}-\d{2}$/.test(month || '')) return res.status(400).json({ error: 'Norādi month=YYYY-MM' });
  if (!FONTS) return res.status(500).json({ error: 'Nav atrasts fonts ar latviešu burtiem (skat. mapi fonts/)' });

  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type='income'  THEN amount_cents END),0) AS income_cents,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount_cents END),0) AS expense_cents
    FROM transactions WHERE user_id = ? AND substr(transaction_date,1,7) = ?`).get(req.user.id, month);

  const byCategory = db.prepare(`
    SELECT c.name, SUM(t.amount_cents) AS total_cents
    FROM transactions t JOIN categories c ON c.id = t.category_id AND c.user_id = t.user_id
    WHERE t.user_id = ? AND t.type='expense' AND substr(t.transaction_date,1,7) = ?
    GROUP BY c.id ORDER BY total_cents DESC LIMIT 5`).all(req.user.id, month);

  const rows = db.prepare(`
    SELECT t.transaction_date, t.title, c.name AS category, t.type, t.amount_cents
    FROM transactions t JOIN categories c ON c.id = t.category_id AND c.user_id = t.user_id
    WHERE t.user_id = ? AND substr(t.transaction_date,1,7) = ?
    ORDER BY t.transaction_date, t.id`).all(req.user.id, month);

  const eur = c => (c / 100).toFixed(2).replace('.', ',') + ' €';
  const cut = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));

  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="financetracker_${month}.pdf"`);
  doc.pipe(res);
  doc.registerFont('R', FONTS[0]);
  doc.registerFont('B', FONTS[1]);

  // Virsraksts
  doc.font('B').fontSize(20).fillColor('#000').text('FinanceTracker');
  doc.font('R').fontSize(12).fillColor('#555').text(`Mēneša pārskats: ${month}`);
  doc.moveDown();

  // Kopsavilkums
  const balance = totals.income_cents - totals.expense_cents;
  doc.font('B').fontSize(13).fillColor('#000').text('Kopsavilkums');
  doc.font('R').fontSize(11)
    .text(`Ienākumi: ${eur(totals.income_cents)}`)
    .text(`Izdevumi: ${eur(totals.expense_cents)}`)
    .text(`Bilance: ${eur(balance)}`);
  doc.moveDown();

  // Lielākās kategorijas
  doc.font('B').fontSize(13).text('Lielākās izdevumu kategorijas');
  doc.font('R').fontSize(11);
  if (byCategory.length) byCategory.forEach(c => doc.text(`${c.name}: ${eur(c.total_cents)}`));
  else doc.text('Šim mēnesim nav izdevumu.');
  doc.moveDown();

  // Darījumu tabula
  doc.font('B').fontSize(13).text('Darījumi');
  const X = { date: 40, title: 115, cat: 300, sum: 415 };
  let y = doc.y + 6;

  const header = () => {
    doc.font('B').fontSize(10).fillColor('#000');
    doc.text('Datums', X.date, y);
    doc.text('Nosaukums', X.title, y);
    doc.text('Kategorija', X.cat, y);
    doc.text('Summa', X.sum, y, { width: 140, align: 'right' });
    y += 16;
    doc.moveTo(40, y - 3).lineTo(555, y - 3).strokeColor('#999').stroke();
  };
  header();

  if (!rows.length) {
    doc.font('R').fontSize(10).text('Šim mēnesim nav darījumu.', X.date, y);
  }
  for (const r of rows) {
    if (y > 770) { doc.addPage(); y = 40; header(); }
    const income = r.type === 'income';
    doc.font('R').fontSize(10).fillColor('#000');
    doc.text(r.transaction_date, X.date, y);
    doc.text(cut(r.title, 32), X.title, y);
    doc.text(cut(r.category, 20), X.cat, y);
    doc.fillColor(income ? '#1a7f37' : '#c0392b')
       .text((income ? '+' : '−') + eur(r.amount_cents), X.sum, y, { width: 140, align: 'right' });
    y += 16;
  }

  doc.end();
});

module.exports = router;