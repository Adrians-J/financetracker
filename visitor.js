const crypto = require('crypto');
const db = require('./db');

const COOKIE = 'ft_visitor';
const MAX_AGE = 365 * 24 * 60 * 60 * 1000; // 1 year
const MAX_VISITORS = Number(process.env.MAX_VISITORS) || 5000;
const sha = t => crypto.createHash('sha256').update(t).digest('hex');

function readCookie(req, name) {
  try {
    for (const part of (req.headers.cookie || '').split(';')) {
      const [k, ...v] = part.trim().split('=');
      if (k === name) return decodeURIComponent(v.join('='));
    }
  } catch (e) { /* malformed cookie */ }
  return null;
}

// Limit how many new workspaces one IP can create per hour
const created = new Map();
function tooManyNew(ip) {
  const now = Date.now();
  if (created.size > 10000) created.clear();
  const a = created.get(ip);
  if (!a || now - a.first > 60 * 60 * 1000) { created.set(ip, { first: now, count: 1 }); return false; }
  a.count++;
  return a.count > 20;
}

function visitor(req, res, next) {
  try {
    const token = readCookie(req, COOKIE);
    if (token) {
      const row = db.prepare('SELECT id, last_seen FROM visitors WHERE token_hash = ?').get(sha(token));
      if (row) {
        if (Date.now() - row.last_seen > 60 * 60 * 1000) {
          db.prepare('UPDATE visitors SET last_seen = ? WHERE id = ?').run(Date.now(), row.id);
        }
        req.user = { id: row.id };
        return next();
      }
    }

    // Unknown or missing cookie: create a fresh private workspace
    if (tooManyNew(req.ip)) return res.status(429).json({ error: 'Pārāk daudz pieprasījumu, mēģini vēlāk' });
    if (db.prepare('SELECT COUNT(*) c FROM visitors').get().c >= MAX_VISITORS) {
      return res.status(503).json({ error: 'Serviss pašlaik ir pilns, mēģini vēlāk' });
    }

    const newToken = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    const id = db.transaction(() => {
      const isFirst = db.prepare('SELECT COUNT(*) c FROM visitors').get().c === 0;
      const newId = db.prepare('INSERT INTO visitors (token_hash, created_at, last_seen) VALUES (?,?,?)')
        .run(sha(newToken), now, now).lastInsertRowid;
      if (isFirst) db.claimOrphans(newId);
      const has = db.prepare('SELECT COUNT(*) c FROM categories WHERE user_id = ?').get(newId).c;
      if (!has) db.seedUser(newId);
      return newId;
    })();

    res.cookie(COOKIE, newToken, {
      httpOnly: true,                                // JavaScript cannot read it
      sameSite: 'lax',                               // not sent on cross-site requests
      secure: process.env.NODE_ENV === 'production', // HTTPS only when hosted
      maxAge: MAX_AGE
    });
    req.user = { id };
    next();
  } catch (e) { next(e); }
}

module.exports = { visitor };
