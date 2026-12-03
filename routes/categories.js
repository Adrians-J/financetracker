const router = require('express').Router();
const db = require('../db');

const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function readStyle(body) {
  const icon = String(body.icon ?? '').trim();
  const color = String(body.color ?? '').trim();
  const errors = [];
  if (Array.from(icon).length > 6) errors.push('Ikona ir pārāk gara');
  if (color && !COLOR_RE.test(color)) errors.push('Nederīga krāsa');
  return { icon: icon || '🏷️', color: color || '#6a11cb', errors };
}

router.get('/', (req, res) => {
  const { type } = req.query;
  const rows = type
    ? db.prepare('SELECT * FROM categories WHERE user_id = ? AND type = ? ORDER BY name').all(req.user.id, type)
    : db.prepare('SELECT * FROM categories WHERE user_id = ? ORDER BY type, name').all(req.user.id);
  res.json(rows);
});

router.post('/', (req, res) => {
  const { name, type } = req.body;
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Nosaukums ir obligāts' });
  if (!['income', 'expense'].includes(type)) return res.status(400).json({ error: 'Nederīgs veids' });
  const s = readStyle(req.body);
  if (s.errors.length) return res.status(400).json({ error: s.errors.join(', ') });
  try {
    const info = db.prepare('INSERT INTO categories (user_id, name, type, icon, color) VALUES (?, ?, ?, ?, ?)')
      .run(req.user.id, String(name).trim(), type, s.icon, s.color);
    res.status(201).json({ id: info.lastInsertRowid });
  } catch (e) {
    res.status(409).json({ error: 'Šāda kategorija jau eksistē' });
  }
});

router.put('/:id', (req, res) => {
  const cat = db.prepare('SELECT * FROM categories WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!cat) return res.status(404).json({ error: 'Nav atrasta' });
  const name = String(req.body.name ?? cat.name).trim();
  if (!name) return res.status(400).json({ error: 'Nosaukums ir obligāts' });
  const s = readStyle({ icon: req.body.icon ?? cat.icon, color: req.body.color ?? cat.color });
  if (s.errors.length) return res.status(400).json({ error: s.errors.join(', ') });
  try {
    db.prepare('UPDATE categories SET name = ?, icon = ?, color = ? WHERE id = ? AND user_id = ?')
      .run(name, s.icon, s.color, cat.id, req.user.id);
    res.json({ ok: true });
  } catch (e) {
    res.status(409).json({ error: 'Šāda kategorija jau eksistē' });
  }
});

router.delete('/:id', (req, res) => {
  const used = db.prepare('SELECT COUNT(*) c FROM transactions WHERE category_id = ? AND user_id = ?')
    .get(req.params.id, req.user.id).c;
  if (used > 0) return res.status(409).json({ error: `Kategorija tiek izmantota ${used} darījumos` });
  db.prepare('DELETE FROM budgets WHERE category_id = ? AND user_id = ?').run(req.params.id, req.user.id);
  const info = db.prepare('DELETE FROM categories WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (!info.changes) return res.status(404).json({ error: 'Nav atrasta' });
  res.json({ ok: true });
});

module.exports = router;
