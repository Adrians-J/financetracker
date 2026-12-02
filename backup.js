const Database = require('better-sqlite3');
const fs = require('fs');

fs.mkdirSync('backups', { recursive: true });
const target = `backups/finance_${new Date().toISOString().slice(0, 10)}.db`;

const db = new Database(process.env.DB_PATH || 'finance.db', { readonly: true });
db.backup(target)
  .then(() => { console.log('Rezerves kopija izveidota: ' + target); db.close(); })
  .catch(err => { console.error('Kļūda: ' + err.message); process.exit(1); });
