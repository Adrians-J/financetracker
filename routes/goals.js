const router = require('express').Router();
const db = require('../db');

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM goals WHERE user_id = ? ORDER BY id DESC').all(req.user.id));
});

router.post('/', (req, res) => {
  const { name, target } = req.body;
  const cents = Math.round(Number(target) * 100);
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Nosaukums ir obligāts' });
  if (!Number.isFinite(cents) || cents <= 0) return res.status(400).json({ error: 'Mērķa summai jābūt lielākai par 0' });
  const info = db.prepare('INSERT INTO goals (user_id, name, target_cents) VALUES (?, ?, ?)')
    .run(req.user.id, String(name).trim(), cents);
  res.status(201).json({ id: info.lastInsertRowid });
});

// Iemaksā norādīto summu uzkrājuma mērķī; negatīva summa nozīmē naudas izņemšanu.
router.post('/:id/deposit', (req, res) => {
  const cents = Math.round(Number(req.body.amount) * 100);
  if (!Number.isFinite(cents) || cents === 0) return res.status(400).json({ error: 'Norādi summu' });
  const goal = db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!goal) return res.status(404).json({ error: 'Nav atrasts' });
  const saved = goal.saved_cents + cents;
  if (saved < 0) return res.status(400).json({ error: 'Nevar izņemt vairāk, nekā uzkrāts' });
  db.prepare('UPDATE goals SET saved_cents = ? WHERE id = ? AND user_id = ?').run(saved, goal.id, req.user.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM goals WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (!info.changes) return res.status(404).json({ error: 'Nav atrasts' });
  res.json({ ok: true });
});

module.exports = router;
