const express = require('express');
const path = require('path');
const app = express();

const PASSWORD = process.env.APP_PASSWORD;
if (PASSWORD) {
  app.use((req, res, next) => {
    const [scheme, encoded] = (req.headers.authorization || '').split(' ');
    if (scheme === 'Basic' && encoded) {
      const pass = Buffer.from(encoded, 'base64').toString().split(':').slice(1).join(':');
      if (pass === PASSWORD) return next();
    }
    res.set('WWW-Authenticate', 'Basic realm="FinanceTracker"');
    res.status(401).send('Nepieciešama parole');
  });
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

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