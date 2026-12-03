let chart;
let categories = [];
let txCache = [];
let editingId = null;
let budgets = [];
const $ = id => document.getElementById(id);
const eur = cents => (cents / 100).toFixed(2) + ' €';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Plakātu krāsas un ikonas
const GRADS = [
  ['#ff7e5f', '#feb47b'], ['#6a11cb', '#2575fc'], ['#11998e', '#38ef7d'],
  ['#ee0979', '#ff6a00'], ['#4776e6', '#8e54e4'], ['#f7971e', '#ffd200'],
  ['#00c6ff', '#0072ff'], ['#f953c6', '#b91d73']
];
const ICONS = {
  'Pārtika': '🛒', 'Transports': '🚌', 'Izklaide': '🎮',
  'Rēķini': '🧾', 'Veselība': '💊'
};
const gradFor = id => GRADS[id % GRADS.length];
const iconFor = name => ICONS[name] || '🏷️';
const colorFor = name => {
  const c = categories.find(c => c.name === name && c.type === 'expense');
  return c ? gradFor(c.id)[0] : '#888';
};

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
Chart.defaults.color = css('--text');
Chart.defaults.font.family = "'Poppins', sans-serif";

async function api(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.errors?.join(', ') || data.error || 'Kļūda');
  return data;
}

async function loadCategories() {
  categories = await api('/api/categories');
  renderCategoryOptions();
  $('fCategory').innerHTML = '<option value="">Visas kategorijas</option>' +
    categories.map(c =>
      `<option value="${c.id}">${esc(c.name)} (${c.type === 'income' ? 'ien.' : 'izd.'})</option>`).join('');
  $('bCategory').innerHTML = '<option value="">Visi izdevumi kopā</option>' +
    categories.filter(c => c.type === 'expense')
      .map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  renderCatList();
}

function renderCategoryOptions() {
  const type = $('type').value;
  $('category').innerHTML = categories
    .filter(c => c.type === type)
    .map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
}

function renderPosters(byCategory) {
  const spent = Object.fromEntries(byCategory.map(c => [c.name, c.total_cents]));
  $('posters').innerHTML = categories
    .filter(c => c.type === 'expense')
    .map(c => {
      const [a, b] = gradFor(c.id);
      const bud = budgets.find(x => x.category_id === c.id);
      let extra = `<small>${eur(spent[c.name] || 0)}</small>`;
      if (bud) {
        const pct = Math.min(100, Math.round(bud.spent_cents / bud.amount_cents * 100));
        extra = `<span class="bar ${bud.exceeded ? 'over' : ''}"><i style="width:${pct}%"></i></span>
                 <small>${eur(bud.spent_cents)} / ${eur(bud.amount_cents)}</small>`;
      }
      return `<button type="button" class="poster" data-id="${c.id}" style="--a:${a};--b:${b}">
        <span class="poster-icon">${iconFor(c.name)}</span>
        <span class="poster-info">
          <strong>${esc(c.name)}</strong>
          ${extra}
        </span>
      </button>`;
    }).join('');
}

async function loadDashboard(month) {
  const r = await api(`/api/reports/monthly?month=${month}`);
  $('balance').textContent = eur(r.balance_cents);
  $('income').textContent = eur(r.income_cents);
  $('expense').textContent = eur(r.expense_cents);

  renderPosters(r.byCategory);

  chart?.destroy(); // svarīgi, lai grafiks atjaunotos pēc izmaiņām
  $('chartEmpty').hidden = r.byCategory.length > 0;
  if (!r.byCategory.length) return;
  chart = new Chart($('categoryChart'), {
    type: 'doughnut',
    data: {
      labels: r.byCategory.map(c => c.name),
      datasets: [{
        data: r.byCategory.map(c => c.total_cents / 100),
        backgroundColor: r.byCategory.map(c => colorFor(c.name)),
        borderColor: css('--panel'),
        borderWidth: 3
      }]
    },
    options: { maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }
  });
}

async function loadTransactions(month) {
  const p = new URLSearchParams({ month });
  if ($('fSearch').value.trim()) p.set('q', $('fSearch').value.trim());
  if ($('fType').value) p.set('type', $('fType').value);
  if ($('fCategory').value) p.set('category_id', $('fCategory').value);

  txCache = await api('/api/transactions?' + p);
  $('empty').hidden = txCache.length > 0;
  $('txBody').innerHTML = txCache.map(t => `
    <tr>
      <td>${esc(t.transaction_date)}</td>
      <td>${esc(t.title)}</td>
      <td>${esc(t.category_name)}</td>
      <td class="${t.type}">${t.type === 'expense' ? '−' : '+'}${eur(t.amount_cents)}</td>
      <td class="actions">
        <button class="edit" data-id="${t.id}">Labot</button>
        <button class="del" data-id="${t.id}">Dzēst</button>
      </td>
    </tr>`).join('');
}

async function loadBudgets(month) {
  const [y, m] = month.split('-').map(Number);
  budgets = await api(`/api/budgets?month=${m}&year=${y}`);
  renderBudgets();
}

function renderBudgets() {
  $('budgetList').innerHTML = budgets.length ? budgets.map(b => {
    const pct = Math.min(100, Math.round(b.spent_cents / b.amount_cents * 100));
    return `<div class="budget-row">
      <div class="budget-top">
        <strong>${esc(b.category_name || 'Visi izdevumi kopā')}</strong>
        <span>${eur(b.spent_cents)} / ${eur(b.amount_cents)}</span>
      </div>
      <span class="bar ${b.exceeded ? 'over' : ''}"><i style="width:${pct}%"></i></span>
      <small class="${b.exceeded ? 'over-text' : 'muted'}">
        ${b.exceeded ? 'Pārsniegts par ' + eur(-b.remaining_cents) : 'Atlicis ' + eur(b.remaining_cents)}
      </small>
      <button class="del" data-id="${b.id}">Dzēst</button>
    </div>`;
  }).join('') : '<p class="muted">Šim mēnesim budžeti nav iestatīti.</p>';
}

async function refresh() {
  const month = $('month').value;
  try {
    await loadBudgets(month);
    await Promise.all([loadDashboard(month), loadTransactions(month)]);
    await loadReport(month);
  } catch (e) {
    $('error').textContent = 'Neizdevās ielādēt datus: ' + e.message;
  }
}

$('type').addEventListener('change', renderCategoryOptions);
$('month').addEventListener('change', refresh);

function resetForm() {
  editingId = null;
  $('txForm').reset();
  $('date').value = new Date().toISOString().slice(0, 10);
  renderCategoryOptions();
  $('formTitle').textContent = 'Jauns darījums';
  $('submitBtn').textContent = 'Pievienot';
  $('cancelEdit').hidden = true;
}

$('txForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('error').textContent = '';
  const url = editingId ? `/api/transactions/${editingId}` : '/api/transactions';
  try {
    await api(url, {
      method: editingId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: $('title').value,
        amount: $('amount').value,
        type: $('type').value,
        category_id: $('category').value,
        transaction_date: $('date').value,
        description: $('description').value
      })
    });
    resetForm();
    refresh();
  } catch (err) {
    $('error').textContent = err.message;
  }
});

$('cancelEdit').addEventListener('click', resetForm);

$('txBody').addEventListener('click', async e => {
  const editBtn = e.target.closest('.edit');
  const delBtn = e.target.closest('.del');

  if (editBtn) {
    const t = txCache.find(x => x.id == editBtn.dataset.id);
    if (!t) return;
    editingId = t.id;
    $('type').value = t.type;
    renderCategoryOptions();
    $('category').value = t.category_id;
    $('title').value = t.title;
    $('amount').value = (t.amount_cents / 100).toFixed(2);
    $('date').value = t.transaction_date;
    $('description').value = t.description || '';
    $('formTitle').textContent = 'Labot darījumu';
    $('submitBtn').textContent = 'Saglabāt';
    $('cancelEdit').hidden = false;
    $('formPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  if (delBtn && confirm('Dzēst šo darījumu?')) {
    try {
      await api(`/api/transactions/${delBtn.dataset.id}`, { method: 'DELETE' });
      if (editingId == delBtn.dataset.id) resetForm();
      refresh();
    } catch (err) {
      $('error').textContent = err.message;
    }
  }
});

// Filtri
let searchTimer;
const reloadList = () => loadTransactions($('month').value).catch(e => $('error').textContent = e.message);
$('fSearch').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(reloadList, 250); });
$('fType').addEventListener('change', reloadList);
$('fCategory').addEventListener('change', reloadList);

// Mēneša pārskats
const prevMonth = ym => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

async function loadReport(month) {
  const prev = prevMonth(month);
  const [cur, old] = await Promise.all([
    api(`/api/reports/monthly?month=${month}`),
    api(`/api/reports/monthly?month=${prev}`)
  ]);

  // upGood: true, ja pieaugums ir labi (ienākumi, bilance), false izdevumiem
  const row = (label, c, p, upGood) => {
    const diff = c - p;
    const cls = diff === 0 ? 'muted' : ((diff > 0) === upGood ? 'income' : 'expense');
    const sign = diff > 0 ? '+' : diff < 0 ? '−' : '';
    return `<tr><td>${label}</td><td>${eur(c)}</td><td>${eur(p)}</td>
            <td class="${cls}">${sign}${eur(Math.abs(diff))}</td></tr>`;
  };

  const top = cur.byCategory.slice(0, 5);
  const max = top.length ? top[0].total_cents : 1;

  $('report').innerHTML = `
    <div class="table-wrap">
      <table class="report-table">
        <thead><tr><th></th><th>${month}</th><th>${prev}</th><th>Starpība</th></tr></thead>
        <tbody>
          ${row('Ienākumi', cur.income_cents, old.income_cents, true)}
          ${row('Izdevumi', cur.expense_cents, old.expense_cents, false)}
          ${row('Bilance', cur.balance_cents, old.balance_cents, true)}
        </tbody>
      </table>
    </div>
    <h3 style="font-size:1rem;margin:0 0 .5rem">Lielākās izdevumu kategorijas</h3>
    ${top.length ? top.map(c => `
      <div class="top-row">
        <span>${esc(c.name)}</span>
        <span class="bar"><i style="width:${Math.round(c.total_cents / max * 100)}%"></i></span>
        <span>${eur(c.total_cents)}</span>
      </div>`).join('') : '<p class="muted">Šim mēnesim nav izdevumu.</p>'}`;

  $('csvLink').href = `/api/reports/pdf?month=${month}`;
}

$('budgetForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('bError').textContent = '';
  const [y, m] = $('month').value.split('-').map(Number);
  try {
    await api('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category_id: $('bCategory').value ? Number($('bCategory').value) : null,
        month: m,
        year: y,
        amount: $('bAmount').value
      })
    });
    $('bAmount').value = '';
    refresh();
  } catch (err) {
    $('bError').textContent = err.message;
  }
});

$('budgetList').addEventListener('click', async e => {
  const btn = e.target.closest('.del');
  if (!btn || !confirm('Dzēst šo budžetu?')) return;
  try {
    await api(`/api/budgets/${btn.dataset.id}`, { method: 'DELETE' });
    refresh();
  } catch (err) {
    $('bError').textContent = err.message;
  }
});

// Kategoriju pārvaldība
function renderCatList() {
  $('catList').innerHTML = categories.map(c => `
    <div class="cat-row">
      <span class="cat-name">
        ${c.type === 'expense' ? iconFor(c.name) : '💰'} ${esc(c.name)}
        <span class="tag">${c.type === 'income' ? 'ienākumi' : 'izdevumi'}</span>
      </span>
      <span class="cat-actions">
        <button class="edit" data-id="${c.id}">Pārdēvēt</button>
        <button class="del" data-id="${c.id}">Dzēst</button>
      </span>
    </div>`).join('');
}

$('catForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('cError').textContent = '';
  try {
    await api('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: $('cName').value, type: $('cType').value })
    });
    $('cName').value = '';
    await loadCategories();
    refresh();
  } catch (err) {
    $('cError').textContent = err.message;
  }
});

$('catList').addEventListener('click', async e => {
  const editBtn = e.target.closest('.edit');
  const delBtn = e.target.closest('.del');
  $('cError').textContent = '';

  try {
    if (editBtn) {
      const c = categories.find(x => x.id == editBtn.dataset.id);
      const name = prompt('Jaunais nosaukums:', c.name);
      if (name === null) return;
      await api(`/api/categories/${c.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      await loadCategories();
      refresh();
    } else if (delBtn) {
      const c = categories.find(x => x.id == delBtn.dataset.id);
      if (!confirm(`Dzēst kategoriju "${c.name}"?`)) return;
      await api(`/api/categories/${c.id}`, { method: 'DELETE' });
      await loadCategories();
      refresh();
    }
  } catch (err) {
    $('cError').textContent = err.message;
  }
});

// Skatu pārslēgšana
function showView(name) {
  const btn = document.querySelector(`#nav button[data-view="${name}"]`)
           || document.querySelector('#nav button');
  name = btn.dataset.view;
  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'view-' + name);
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b === btn));
  $('viewTitle').textContent = btn.dataset.title;
  try { localStorage.setItem('view', name); } catch (e) {}
  chart?.resize();
}

$('nav').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) showView(b.dataset.view);
});

// Kategorijas logs
let modalCat = null;

function closeModal() { $('modal').hidden = true; modalCat = null; }

async function openCategory(id) {
  modalCat = categories.find(c => c.id == id);
  if (!modalCat) return;
  $('modal').hidden = false;
  await renderModal();
}

async function renderModal() {
  if (!modalCat) return;
  const month = $('month').value;
  const [y, m] = month.split('-').map(Number);
  let rows;
  try {
    rows = await api(`/api/transactions?month=${month}&category_id=${modalCat.id}`);
  } catch (e) {
    $('modalBody').innerHTML = `<p class="error">${esc(e.message)}</p>`;
    return;
  }

  const total = rows.reduce((s, t) => s + t.amount_cents, 0);
  const bud = budgets.find(b => b.category_id === modalCat.id);
  const today = new Date().toISOString().slice(0, 10);
  const defDate = today.startsWith(month) ? today : month + '-01';
  const lastDay = String(new Date(y, m, 0).getDate()).padStart(2, '0');

  const budgetHtml = bud ? `
    <span class="bar ${bud.exceeded ? 'over' : ''}"><i style="width:${Math.min(100, Math.round(bud.spent_cents / bud.amount_cents * 100))}%"></i></span>
    <small class="${bud.exceeded ? 'over-text' : 'muted'}">
      Budžets ${eur(bud.amount_cents)} · ${bud.exceeded ? 'pārsniegts par ' + eur(-bud.remaining_cents) : 'atlicis ' + eur(bud.remaining_cents)}
    </small>` : '<small class="muted">Šim mēnesim budžets nav iestatīts.</small>';

  const list = rows.length ? rows.map(t => `
    <div class="modal-tx">
      <span><strong>${esc(t.title)}</strong><br><small class="muted">${esc(t.transaction_date)}</small></span>
      <span class="expense">−${eur(t.amount_cents)}</span>
      <button class="del" data-id="${t.id}">Dzēst</button>
    </div>`).join('') : '<p class="muted">Šim mēnesim nav izdevumu šajā kategorijā.</p>';

  $('modalBody').innerHTML = `
    <div class="modal-head">
      <span class="modal-icon">${iconFor(modalCat.name)}</span>
      <div><h2>${esc(modalCat.name)}</h2><span class="muted">${month}</span></div>
    </div>
    <div class="modal-total">${eur(total)}</div>
    ${budgetHtml}

    <div class="modal-section">
      <h3>Pievienot izdevumu</h3>
      <form id="quickForm">
        <input class="full" id="qTitle" placeholder="Nosaukums" required>
        <input id="qAmount" type="number" step="0.01" min="0.01" placeholder="Summa" required>
        <input id="qDate" type="date" value="${defDate}" min="${month}-01" max="${month}-${lastDay}" required>
        <button type="submit" class="primary full">Pievienot</button>
      </form>
    </div>

    <div class="modal-section">
      <h3>Mēneša budžets</h3>
      <form id="quickBudget" class="mini-form">
        <input id="qBudget" type="number" step="0.01" min="0.01" placeholder="Budžets (€)" required>
        <button type="submit" class="primary">Saglabāt</button>
      </form>
    </div>

    <p id="qError" class="error"></p>

    <div class="modal-section">
      <h3>Izdevumi šajā mēnesī</h3>
      ${list}
    </div>`;
}

$('posters').addEventListener('click', e => {
  const poster = e.target.closest('.poster');
  if (poster) openCategory(poster.dataset.id);
});

$('modalBody').addEventListener('submit', async e => {
  e.preventDefault();
  if (!modalCat) return;
  $('qError').textContent = '';
  const headers = { 'Content-Type': 'application/json' };
  try {
    if (e.target.id === 'quickForm') {
      await api('/api/transactions', {
        method: 'POST', headers,
        body: JSON.stringify({
          title: $('qTitle').value, amount: $('qAmount').value, type: 'expense',
          category_id: modalCat.id, transaction_date: $('qDate').value, description: ''
        })
      });
    } else if (e.target.id === 'quickBudget') {
      const [y, m] = $('month').value.split('-').map(Number);
      await api('/api/budgets', {
        method: 'POST', headers,
        body: JSON.stringify({ category_id: modalCat.id, month: m, year: y, amount: $('qBudget').value })
      });
    } else {
      return;
    }
    await refresh();
    await renderModal();
  } catch (err) {
    $('qError').textContent = err.message;
  }
});

$('modalBody').addEventListener('click', async e => {
  const btn = e.target.closest('.del');
  if (!btn || !confirm('Dzēst šo darījumu?')) return;
  try {
    await api(`/api/transactions/${btn.dataset.id}`, { method: 'DELETE' });
    await refresh();
    await renderModal();
  } catch (err) {
    $('qError').textContent = err.message;
  }
});

$('modalClose').addEventListener('click', closeModal);
$('modal').addEventListener('click', e => { if (e.target === $('modal')) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// Uzkrājumu mērķi
let goals = [];

async function loadGoals() {
  try {
    goals = await api('/api/goals');
    renderGoals();
  } catch (e) {
    $('gError').textContent = e.message;
  }
}

function renderGoals() {
  $('goalList').innerHTML = goals.length ? goals.map(g => {
    const pct = Math.min(100, Math.round(g.saved_cents / g.target_cents * 100));
    const done = g.saved_cents >= g.target_cents;
    return `<div class="goal-card">
      <div class="budget-top">
        <strong>${esc(g.name)} ${done ? '🎉' : ''}</strong>
        <span>${eur(g.saved_cents)} / ${eur(g.target_cents)}</span>
      </div>
      <span class="bar"><i style="width:${pct}%"></i></span>
      <small class="muted">${done ? 'Mērķis sasniegts!' : pct + '% · vēl vajag ' + eur(g.target_cents - g.saved_cents)}</small>
      <div class="goal-actions" data-id="${g.id}">
        <input type="number" step="0.01" min="0.01" placeholder="Summa (€)" class="goal-amount">
        <button type="button" class="primary" data-act="add">+ Pievienot</button>
        <button type="button" class="ghost" data-act="take">Izņemt</button>
        <button type="button" class="del" data-act="del">Dzēst</button>
      </div>
    </div>`;
  }).join('') : '<p class="muted">Vēl nav mērķu. Izveido pirmo!</p>';
}

$('goalForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('gError').textContent = '';
  try {
    await api('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: $('gName').value, target: $('gTarget').value })
    });
    e.target.reset();
    await loadGoals();
  } catch (err) {
    $('gError').textContent = err.message;
  }
});

$('goalList').addEventListener('click', async e => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const box = btn.closest('.goal-actions');
  const id = box.dataset.id;
  $('gError').textContent = '';
  try {
    if (btn.dataset.act === 'del') {
      if (!confirm('Dzēst šo mērķi?')) return;
      await api(`/api/goals/${id}`, { method: 'DELETE' });
    } else {
      const val = Number(box.querySelector('.goal-amount').value);
      if (!(val > 0)) throw new Error('Ievadi summu, lielāku par 0');
      await api(`/api/goals/${id}/deposit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: btn.dataset.act === 'take' ? -val : val })
      });
    }
    await loadGoals();
  } catch (err) {
    $('gError').textContent = err.message;
  }
});

function setTheme(theme, redraw = true) {
 document.documentElement.dataset.theme = theme;
 try { localStorage.setItem('theme', theme); } catch (e) {}
 document.querySelectorAll('#themeToggle button').forEach(b =>
   b.classList.toggle('active', b.dataset.theme === theme));
 Chart.defaults.color = css('--text');
 if (redraw) refresh(); // pārzīmē grafiku jaunajās krāsās
}

$('themeToggle').addEventListener('click', e => {
 const btn = e.target.closest('button');
 if (btn) setTheme(btn.dataset.theme);
});

(async function init() {
  setTheme(document.documentElement.dataset.theme || 'dark', false);
  let savedView = 'dashboard';
  try { savedView = localStorage.getItem('view') || 'dashboard'; } catch (e) {}
  showView(savedView);
  const today = new Date().toISOString().slice(0, 10);
  $('month').value = today.slice(0, 7);
  $('date').value = today;
  await loadCategories();
  loadGoals();
  refresh();
})();