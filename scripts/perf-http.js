// HTTP atbildes laiki. Vispirms palaid serveri (npm start), tad citā terminālī:
//   node scripts/perf-http.js
// Skripts izveido jaunu testa darba vietu un pievieno tajā testa darījumus.
const BASE = process.env.BASE_URL || 'http://localhost:3000';
const N_TX = 500;
const RUNS = 50;

let cookie = '';

async function call(urlPath, options = {}) {
  const res = await fetch(BASE + urlPath, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(cookie ? { Cookie: cookie } : {})
    }
  });
  const setCookie = res.headers.get('set-cookie');
  const visitorCookie = setCookie && setCookie.match(/(?:^|,\s*)ft_visitor=([^;,\s]+)/);
  if (visitorCookie) cookie = `ft_visitor=${visitorCookie[1]}`;
  return res;
}

function stats(times) {
  const sorted = [...times].sort((a, b) => a - b);
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
  return { avg, p95, max: sorted[sorted.length - 1] };
}

async function main() {
  const session = await call('/api/session');
  if (!session.ok) {
    throw new Error(`Neizdevās izveidot testa darba vietu: HTTP ${session.status}`);
  }
  if (!cookie) {
    throw new Error('Serveris nenosūtīja ft_visitor sīkdatni. Skripts apstājas, lai nerakstītu testa datus tavā īstajā darba vietā.');
  }

  const categoriesResponse = await call('/api/categories?type=expense');
  if (!categoriesResponse.ok) {
    throw new Error(`Neizdevās ielādēt kategorijas: HTTP ${categoriesResponse.status}`);
  }
  const cats = await categoriesResponse.json();
  if (!Array.isArray(cats) || cats.length === 0) {
    throw new Error('Testa darba vietā nav izdevumu kategoriju; darījumi netika pievienoti.');
  }

  const ym = new Date().toISOString().slice(0, 7);
  console.log(`Veidoju ${N_TX} testa darījumus...`);
  for (let i = 0; i < N_TX; i++) {
    const res = await call('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Perf ' + i,
        amount: (1 + (i % 50)).toFixed(2),
        type: 'expense',
        category_id: cats[i % cats.length].id,
        transaction_date: `${ym}-${String(1 + (i % 28)).padStart(2, '0')}`,
        description: ''
      })
    });
    if (!res.ok) throw new Error('Neizdevās pievienot darījumu: ' + res.status);
  }

  const [y, m] = ym.split('-').map(Number);
  const targets = [
    ['GET /api/transactions (mēnesis)', `/api/transactions?month=${ym}`],
    ['GET /api/reports/monthly', `/api/reports/monthly?month=${ym}`],
    ['GET /api/budgets', `/api/budgets?month=${m}&year=${y}`],
    ['GET /api/categories', '/api/categories'],
    ['GET /api/reports/pdf', `/api/reports/pdf?month=${ym}`]
  ];

  const rows = [];
  for (const [name, url] of targets) {
    const times = [];
    let status = 0;
    let bytes = 0;
    for (let i = 0; i < RUNS; i++) {
      const t0 = performance.now();
      const res = await call(url);
      const buf = await res.arrayBuffer();
      times.push(performance.now() - t0);
      status = res.status;
      bytes = buf.byteLength;
      if (!res.ok) throw new Error(`${name} neizdevās: HTTP ${res.status}`);
    }
    const result = stats(times);
    rows.push({
      'Pieprasījums': name,
      'Statuss': status,
      'Izmērs (KB)': (bytes / 1024).toFixed(1),
      'Vidēji (ms)': result.avg.toFixed(1),
      'p95 (ms)': result.p95.toFixed(1),
      'Maks. (ms)': result.max.toFixed(1)
    });
  }

  console.log(`\nAtbildes laiki (${RUNS} atkārtojumi, ${N_TX} darījumi mēnesī):`);
  console.table(rows);
  console.log('Piezīme: testa darba vieta paliek datubāzē un tiks dzēsta pēc 90 dienām bez aktivitātes.');
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
