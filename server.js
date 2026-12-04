const express = require('express');
const path = require('path');
const { visitor } = require('./visitor');
const app = express();

app.set('trust proxy', 1); // correct client IP behind a hosting proxy
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', visitor);
app.get('/api/session', (req, res) => res.json({ ok: true }));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/budgets', require('./routes/budgets'));
app.use('/api/goals', require('./routes/goals'));
app.use('/api/reports', require('./routes/reports'));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Servera kļūda' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Serveris darbojas, ports ' + PORT));