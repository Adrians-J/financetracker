let chart;
let categories = [];
let txCache = [];
let editingId = null;
let budgets = [];
let posterType = 'expense';
let incomeByCat = {};
let lastByCategory = [];
const $ = id => document.getElementById(id);
const eur = cents => (cents / 100).toFixed(2) + ' €';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Plakātu krāsas un ikonas (tiek ņemtas no kategorijas datubāzē)
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.round(c + (255 - c) * amt);
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)]
    .map(x => x.toString(16).padStart(2, '0')).join('');
}
const gradFor = id => {
  const c = categories.find(x => x.id == id);
  const col = c?.color || '#6a11cb';
  return [col, shade(col, .35)];
};
const iconFor = name => categories.find(c => c.name === name)?.icon || '🏷️';
const colorFor = name => {
  const c = categories.find(c => c.name === name && c.type === 'expense');
  return c ? c.color : '#888';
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
    .filter(c => c.type === posterType)
    .map(c => {
      const [a, b] = gradFor(c.id);
      let extra;
      if (posterType === 'income') {
        extra = `<small>+${eur(incomeByCat[c.name] || 0)}</small>`;
      } else {
        const bud = budgets.find(x => x.category_id === c.id);
        extra = `<small>${eur(spent[c.name] || 0)}</small>`;
        if (bud) {
          const pct = Math.min(100, Math.round(bud.spent_cents / bud.amount_cents * 100));
          extra = `<span class="bar ${bud.exceeded ? 'over' : ''}"><i style="width:${pct}%"></i></span>
                   <small>${eur(bud.spent_cents)} / ${eur(bud.amount_cents)}</small>`;
        }
      }
      return `<button type="button" class="poster" data-id="${c.id}" style="--a:${a};--b:${b}">
        <span class="poster-icon">${esc(iconFor(c.name))}</span>
        <span class="poster-info">
          <strong>${esc(c.name)}</strong>
          ${extra}
        </span>
      </button>`;
    }).join('') || '<p class="muted">Nav kategoriju.</p>';
}

async function loadDashboard(month) {
  const r = await api(`/api/reports/monthly?month=${month}`);
  $('balance').textContent = eur(r.balance_cents);
  $('income').textContent = eur(r.income_cents);
  $('expense').textContent = eur(r.expense_cents);

  const inc = await api(`/api/transactions?month=${month}&type=income`);
  incomeByCat = {};
  inc.forEach(t => { incomeByCat[t.category_name] = (incomeByCat[t.category_name] || 0) + t.amount_cents; });
  lastByCategory = r.byCategory;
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
  updateMonthLabel();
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
  const isIncome = modalCat.type === 'income';
  const word = isIncome ? 'ienākumu' : 'izdevumu';
  const sign = isIncome ? '+' : '−';
  const cls = isIncome ? 'income' : 'expense';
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
  const today = new Date().toISOString().slice(0, 10);
  const defDate = today.startsWith(month) ? today : month + '-01';
  const lastDay = String(new Date(y, m, 0).getDate()).padStart(2, '0');

  let budgetHtml = '';
  let budgetForm = '';
  if (!isIncome) {
    const bud = budgets.find(b => b.category_id === modalCat.id);
    budgetHtml = bud ? `
      <span class="bar ${bud.exceeded ? 'over' : ''}"><i style="width:${Math.min(100, Math.round(bud.spent_cents / bud.amount_cents * 100))}%"></i></span>
      <small class="${bud.exceeded ? 'over-text' : 'muted'}">
        Budžets ${eur(bud.amount_cents)} · ${bud.exceeded ? 'pārsniegts par ' + eur(-bud.remaining_cents) : 'atlicis ' + eur(bud.remaining_cents)}
      </small>` : '<small class="muted">Šim mēnesim budžets nav iestatīts.</small>';
    budgetForm = `
      <div class="modal-section">
        <h3>Mēneša budžets</h3>
        <form id="quickBudget" class="mini-form">
          <input id="qBudget" type="number" step="0.01" min="0.01" placeholder="Budžets (€)" required>
          <button type="submit" class="primary">Saglabāt</button>
        </form>
      </div>`;
  }

  const list = rows.length ? rows.map(t => `
    <div class="modal-tx">
      <span><strong>${esc(t.title)}</strong><br><small class="muted">${esc(t.transaction_date)}</small></span>
      <span class="${cls}">${sign}${eur(t.amount_cents)}</span>
      <button class="del" data-id="${t.id}">Dzēst</button>
    </div>`).join('') : `<p class="muted">Šim mēnesim šajā kategorijā nav ${word}.</p>`;

  $('modalBody').innerHTML = `
    <div class="modal-head">
      <span class="modal-icon">${esc(iconFor(modalCat.name))}</span>
      <div><h2>${esc(modalCat.name)}</h2><span class="muted">${month}</span></div>
    </div>
    <div class="modal-total ${cls}">${eur(total)}</div>
    ${budgetHtml}

    <div class="modal-section">
      <h3>Pievienot ${word}</h3>
      <form id="quickForm">
        <input class="full" id="qTitle" placeholder="Nosaukums" required>
        <input id="qAmount" type="number" step="0.01" min="0.01" placeholder="Summa" required>
        <input id="qDate" type="date" value="${defDate}" min="${month}-01" max="${month}-${lastDay}" required>
        <button type="submit" class="primary full">Pievienot</button>
      </form>
    </div>

    ${budgetForm}

    <p id="qError" class="error"></p>

    <div class="modal-section">
      <h3>${isIncome ? 'Ienākumi' : 'Izdevumi'} šajā mēnesī</h3>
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
          title: $('qTitle').value, amount: $('qAmount').value, type: modalCat.type,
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

// Kategoriju pārvaldība ar ikonu un krāsu izvēli
const ICON_CHOICES = ['🏷️','🛒','🍔','☕','🚌','🚗','⛽','🏠','🧾','💡','📱','🎮','🎬','🎵',
  '✈️','🏖️','👕','💊','🏋️','📚','🎓','🐶','🎁','💼','💰','🧰','💇','🍺'];
const COLOR_CHOICES = ['#ff7e5f','#f7971e','#ffd200','#38ef7d','#11998e','#00c6ff',
  '#4776e6','#8e54e4','#f953c6','#ee0979','#8b92a3','#2d3a4f'];
let catIcon = '🏷️';
let catColor = '#6a11cb';
let editingCatId = null;

function renderCatPreview() {
  const name = $('cName').value.trim() || 'Nosaukums';
  $('catPreview').innerHTML = `
    <div class="mini-poster" style="--a:${catColor};--b:${shade(catColor, .35)}">
      <span>${esc(catIcon)}</span><strong>${esc(name)}</strong>
    </div>`;
}

function renderPickers() {
  $('iconPicker').innerHTML = ICON_CHOICES.map(i =>
    `<button type="button" class="icon-opt ${i === catIcon ? 'active' : ''}" data-icon="${i}">${i}</button>`).join('');
  $('colorPicker').innerHTML = COLOR_CHOICES.map(c =>
    `<button type="button" class="color-opt ${c.toLowerCase() === catColor.toLowerCase() ? 'active' : ''}"
       data-color="${c}" style="background:${c}" aria-label="${c}"></button>`).join('') +
    `<label class="color-custom" title="Cita krāsa">+<input type="color" id="cColor" value="${catColor}"></label>`;
  renderCatPreview();
}

function resetCatForm() {
  editingCatId = null;
  $('catForm').reset();
  $('cType').disabled = false;
  catIcon = '🏷️';
  catColor = '#6a11cb';
  $('catFormTitle').textContent = 'Jauna kategorija';
  $('cSubmit').textContent = 'Pievienot';
  $('cCancel').hidden = true;
  renderPickers();
}

function renderCatList() {
  $('catList').innerHTML = categories.map(c => `
    <div class="cat-row">
      <span class="cat-name">
        <span class="cat-dot" style="background:${esc(c.color)}">${esc(c.icon)}</span>
        ${esc(c.name)}
        <span class="tag">${c.type === 'income' ? 'ienākumi' : 'izdevumi'}</span>
      </span>
      <span class="cat-actions">
        <button class="edit" data-id="${c.id}">Labot</button>
        <button class="del" data-id="${c.id}">Dzēst</button>
      </span>
    </div>`).join('');
}

$('cName').addEventListener('input', renderCatPreview);

$('cIconCustom').addEventListener('input', e => {
  const ch = Array.from(e.target.value.trim())[0];
  if (ch) { catIcon = ch; renderPickers(); }
});

$('iconPicker').addEventListener('click', e => {
  const b = e.target.closest('.icon-opt');
  if (b) { catIcon = b.dataset.icon; renderPickers(); }
});

$('colorPicker').addEventListener('click', e => {
  const b = e.target.closest('.color-opt');
  if (b) { catColor = b.dataset.color; renderPickers(); }
});

$('colorPicker').addEventListener('input', e => {
  if (e.target.id !== 'cColor') return;
  catColor = e.target.value;
  document.querySelectorAll('.color-opt').forEach(b => b.classList.remove('active'));
  renderCatPreview();
});

$('cCancel').addEventListener('click', resetCatForm);

$('catForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('cError').textContent = '';
  try {
    await api(editingCatId ? `/api/categories/${editingCatId}` : '/api/categories', {
      method: editingCatId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: $('cName').value, type: $('cType').value, icon: catIcon, color: catColor })
    });
    resetCatForm();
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
      editingCatId = c.id;
      $('cName').value = c.name;
      $('cType').value = c.type;
      $('cType').disabled = true;
      catIcon = c.icon || '🏷️';
      catColor = c.color || '#6a11cb';
      $('catFormTitle').textContent = 'Labot kategoriju';
      $('cSubmit').textContent = 'Saglabāt';
      $('cCancel').hidden = false;
      renderPickers();
      $('catForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (delBtn) {
      const c = categories.find(x => x.id == delBtn.dataset.id);
      if (!confirm(`Dzēst kategoriju "${c.name}"?`)) return;
      await api(`/api/categories/${c.id}`, { method: 'DELETE' });
      if (editingCatId == c.id) resetCatForm();
      await loadCategories();
      refresh();
    }
  } catch (err) {
    $('cError').textContent = err.message;
  }
});

renderPickers();

// Mēneša izvēle
const MONTHS = ['janvāris','februāris','marts','aprīlis','maijs','jūnijs','jūlijs',
  'augusts','septembris','oktobris','novembris','decembris'];
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','Mai','Jūn','Jūl','Aug','Sep','Okt','Nov','Dec'];
let popYear = new Date().getFullYear();

function updateMonthLabel() {
  const [y, m] = $('month').value.split('-').map(Number);
  if (y) $('monthLabel').textContent = `${MONTHS[m - 1]} ${y}`;
}

function closeMonthPop() { $('monthPop').hidden = true; }

function setMonth(y, m) {
  while (m < 1) { m += 12; y--; }
  while (m > 12) { m -= 12; y++; }
  $('month').value = `${y}-${String(m).padStart(2, '0')}`;
  closeMonthPop();
  refresh();
}

function shiftMonth(d) {
  const [y, m] = $('month').value.split('-').map(Number);
  setMonth(y, m + d);
}

function renderMonthPop() {
  const [cy, cm] = $('month').value.split('-').map(Number);
  $('monthPop').innerHTML = `
    <div class="pop-head">
      <button type="button" data-year="-1">‹</button>
      <strong>${popYear}</strong>
      <button type="button" data-year="1">›</button>
    </div>
    <div class="pop-grid">
      ${MONTHS_SHORT.map((n, i) =>
        `<button type="button" data-m="${i + 1}" class="${popYear === cy && i + 1 === cm ? 'active' : ''}">${n}</button>`).join('')}
    </div>
    <button type="button" class="pop-today" data-today="1">Šis mēnesis</button>`;
}

$('monthPrev').addEventListener('click', () => shiftMonth(-1));
$('monthNext').addEventListener('click', () => shiftMonth(1));

$('monthLabel').addEventListener('click', () => {
  if ($('monthPop').hidden) {
    popYear = Number($('month').value.split('-')[0]);
    renderMonthPop();
    $('monthPop').hidden = false;
  } else {
    closeMonthPop();
  }
});

$('monthPop').addEventListener('click', e => {
  e.stopPropagation();
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.year) { popYear += Number(b.dataset.year); renderMonthPop(); }
  else if (b.dataset.m) setMonth(popYear, Number(b.dataset.m));
  else if (b.dataset.today) { const d = new Date(); setMonth(d.getFullYear(), d.getMonth() + 1); }
});

document.addEventListener('click', e => { if (!e.target.closest('.month-nav')) closeMonthPop(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMonthPop(); });

$('posterTabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  posterType = b.dataset.type;
  document.querySelectorAll('#posterTabs button').forEach(x => x.classList.toggle('active', x === b));
  renderPosters(lastByCategory);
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
  await api('/api/session'); // makes sure the visitor cookie exists before the other requests
  await loadCategories();
  loadGoals();
  refresh();
})();