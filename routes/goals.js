const router = require('express').Router();
const db = require('../db');

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM goals ORDER BY id DESC').all());
});

router.post('/', (req, res) => {
  const { name, target } = req.body;
  const cents = Math.round(Number(target) * 100);
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Nosaukums ir obligāts' });
  if (!Number.isFinite(cents) || cents <= 0) return res.status(400).json({ error: 'Mērķa summai jābūt lielākai par 0' });
  const info = db.prepare('INSERT INTO goals (name, target_cents) VALUES (?, ?)').run(String(name).trim(), cents);
  res.status(201).json({ id: info.lastInsertRowid });
});

// POST /api/goals/:id/deposit  { amount }  (negatīva summa = izņemšana)
router.post('/:id/deposit', (req, res) => {
  const cents = Math.round(Number(req.body.amount) * 100);
  if (!Number.isFinite(cents) || cents === 0) return res.status(400).json({ error: 'Norādi summu' });
  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
  if (!goal) return res.status(404).json({ error: 'Nav atrasts' });
  const saved = goal.saved_cents + cents;
  if (saved < 0) return res.status(400).json({ error: 'Nevar izņemt vairāk, nekā uzkrāts' });
  db.prepare('UPDATE goals SET saved_cents = ? WHERE id = ?').run(saved, goal.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM goals WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Nav atrasts' });
  res.json({ ok: true });
});

module.exports = router;
