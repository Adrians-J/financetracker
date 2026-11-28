const router = require('express').Router();
const db = require('../db');

router.get('/', (req, res) => {
  const { type } = req.query;
  const rows = type
    ? db.prepare('SELECT * FROM categories WHERE type = ? ORDER BY name').all(type)
    : db.prepare('SELECT * FROM categories ORDER BY type, name').all();
  res.json(rows);
});

router.post('/', (req, res) => {
  const { name, type } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Nosaukums ir obligāts' });
  if (!['income', 'expense'].includes(type)) return res.status(400).json({ error: 'Nederīgs veids' });
  try {
    const info = db.prepare('INSERT INTO categories (name, type) VALUES (?, ?)').run(name.trim(), type);
    res.status(201).json({ id: info.lastInsertRowid });
  } catch (e) {
    res.status(409).json({ error: 'Šāda kategorija jau eksistē' });
  }
});

router.put('/:id', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Nosaukums ir obligāts' });
  try {
    const info = db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(name.trim(), req.params.id);
    if (!info.changes) return res.status(404).json({ error: 'Nav atrasta' });
    res.json({ ok: true });
  } catch (e) {
    res.status(409).json({ error: 'Šāda kategorija jau eksistē' });
  }
});

router.delete('/:id', (req, res) => {
  const used = db.prepare('SELECT COUNT(*) c FROM transactions WHERE category_id = ?').get(req.params.id).c;
  if (used > 0) return res.status(409).json({ error: `Kategorija tiek izmantota ${used} darījumos` });
  db.prepare('DELETE FROM budgets WHERE category_id = ?').run(req.params.id);
  const info = db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Nav atrasta' });
  res.json({ ok: true });
});

module.exports = router;