// Nest Egg — household budget app. All state lives in this page and in
// localStorage under "nest-egg-v1"; nothing leaves the browser.
(function () {
  var SEED_CATEGORIES = [{"id":"housing","label":"Housing","budget":1450,"color":"#2563eb"},{"id":"groceries","label":"Groceries","budget":720,"color":"#16a34a"},{"id":"transport","label":"Transport","budget":420,"color":"#d97706"},{"id":"utilities","label":"Utilities","budget":310,"color":"#7c3aed"},{"id":"dining","label":"Dining out","budget":260,"color":"#db2777"},{"id":"fun","label":"Fun & kids","budget":300,"color":"#0891b2"},{"id":"health","label":"Health","budget":220,"color":"#dc2626"},{"id":"other","label":"Other","budget":202,"color":"#64748b"}];
  var SEED_EXPENSES = [{"id":"e01","date":"2026-11-02","desc":"Rent — Maple Street apartment","category":"housing","amount":1450},{"id":"e02","date":"2026-11-03","desc":"Weekly shop — GreenMart","category":"groceries","amount":186.4},{"id":"e03","date":"2026-11-04","desc":"Electric bill — City Power","category":"utilities","amount":132.75},{"id":"e04","date":"2026-11-05","desc":"Gas — Shell, Jordan’s truck","category":"transport","amount":48.2},{"id":"e05","date":"2026-11-07","desc":"Weekly shop — GreenMart","category":"groceries","amount":174.9},{"id":"e06","date":"2026-11-08","desc":"Dinner — Rosa’s Taqueria","category":"dining","amount":56.4},{"id":"e07","date":"2026-11-10","desc":"Internet + phone","category":"utilities","amount":118},{"id":"e08","date":"2026-11-12","desc":"Kids’ swimming lessons","category":"fun","amount":90},{"id":"e09","date":"2026-11-14","desc":"Weekly shop — GreenMart","category":"groceries","amount":198.55},{"id":"e10","date":"2026-11-15","desc":"Prescription — City Pharmacy","category":"health","amount":42.3},{"id":"e11","date":"2026-11-17","desc":"Bus passes — Maya & Jordan","category":"transport","amount":96},{"id":"e12","date":"2026-11-19","desc":"Movie night — Regal Cinema","category":"fun","amount":38.5},{"id":"e13","date":"2026-11-21","desc":"Weekly shop — GreenMart","category":"groceries","amount":161.2},{"id":"e14","date":"2026-11-22","desc":"Lunch — Corner Bakery","category":"dining","amount":34.75},{"id":"e15","date":"2026-11-24","desc":"Water bill","category":"utilities","amount":59.25},{"id":"e16","date":"2026-11-25","desc":"New school shoes — Leo","category":"other","amount":64.99}];
  var SEED_GOALS = [{"id":"g1","name":"Emergency fund","target":10000,"saved":6400,"note":"$6,400 of $10,000 — 4 months of essentials"},{"id":"g2","name":"Summer vacation — coast trip","target":2400,"saved":975,"note":"$975 of $2,400 — flights booked for July"},{"id":"g3","name":"New car down payment","target":6000,"saved":2100,"note":"$2,100 of $6,000 — aiming for March"}];
  var INCOME = 5850;
  var KEY = 'nest-egg-v1';

  function money(n) {
    return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function $(id) { return document.getElementById(id); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  var state;
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    state = saved && saved.categories && saved.expenses && saved.goals
      ? saved
      : { categories: clone(SEED_CATEGORIES), expenses: clone(SEED_EXPENSES), goals: clone(SEED_GOALS) };
  } catch (e) {
    state = { categories: clone(SEED_CATEGORIES), expenses: clone(SEED_EXPENSES), goals: clone(SEED_GOALS) };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  function catLabel(id) {
    var c = state.categories.filter(function (x) { return x.id === id; })[0];
    return c ? c.label : id;
  }
  function spentBy(id) {
    return state.expenses.filter(function (e) { return e.category === id; })
      .reduce(function (s, e) { return s + Number(e.amount); }, 0);
  }
  function totalSpent() {
    return state.expenses.reduce(function (s, e) { return s + Number(e.amount); }, 0);
  }

  function renderDashboard() {
    var spent = totalSpent();
    var left = INCOME - spent;
    $('stat-spent').textContent = money(spent);
    $('stat-left').textContent = money(left);
    $('stat-rate').textContent = Math.round((left / INCOME) * 100) + '%';
    // Rebuild the donut from current spending.
    var total = spent || 1;
    var r = 80, circ = 2 * Math.PI * r, offset = 0, arcs = '';
    state.categories.forEach(function (c) {
      var s = spentBy(c.id), frac = s / total, len = frac * circ;
      arcs += '<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="' + c.color +
        '" stroke-width="34" stroke-dasharray="' + len.toFixed(1) + ' ' + (circ - len).toFixed(1) +
        '" stroke-dashoffset="' + (-offset).toFixed(1) + '" />';
      offset += len;
    });
    $('donut').innerHTML = '<svg viewBox="0 0 200 200" role="img" aria-label="Donut chart of spending by category">' +
      '<g transform="rotate(-90 100 100)">' + arcs + '</g>' +
      '<text x="100" y="95" text-anchor="middle" font-size="15" fill="#64748b">Spent so far</text>' +
      '<text x="100" y="118" text-anchor="middle" font-size="20" font-weight="bold" fill="#1e293b">' + money(spent) + '</text></svg>';
    var legend = document.querySelector('#dashboard .legend');
    if (legend) {
      legend.innerHTML = state.categories.map(function (c) {
        return '<span><i style="background:' + c.color + '"></i>' + esc(c.label) + ' ' + money(spentBy(c.id)) + '</span>';
      }).join('');
    }
  }

  var editingId = null;
  function visibleExpenses() {
    var f = $('f-filter').value, q = $('f-search').value.trim().toLowerCase();
    return state.expenses.filter(function (e) {
      return (!f || e.category === f) && (!q || e.desc.toLowerCase().indexOf(q) !== -1);
    });
  }
  function renderExpenses() {
    var list = visibleExpenses();
    var body = $('expense-body');
    body.innerHTML = list.map(function (e) {
      return '<tr data-id="' + e.id + '"><td>' + esc(e.date) + '</td><td>' + esc(e.desc) + '</td><td>' +
        esc(catLabel(e.category)) + '</td><td class="num">' + money(e.amount) +
        '</td><td><button class="small secondary" data-edit="' + e.id + '">Edit</button> ' +
        '<button class="small danger" data-del="' + e.id + '">Delete</button></td></tr>';
    }).join('');
    $('expense-empty').hidden = list.length > 0;
    $('expense-total').textContent = money(list.reduce(function (s, e) { return s + Number(e.amount); }, 0));
    $('expense-count').textContent = list.length + ' expense' + (list.length === 1 ? '' : 's');
  }

  function renderEnvelopes() {
    document.querySelectorAll('[data-env]').forEach(function (row) {
      var id = row.getAttribute('data-env');
      var c = state.categories.filter(function (x) { return x.id === id; })[0];
      if (!c) return;
      var spent = spentBy(id);
      var pct = Math.min(100, Math.round((spent / c.budget) * 100));
      var over = spent > c.budget;
      row.classList.toggle('over', over);
      var head = row.querySelector('.bar-head');
      head.innerHTML = '<span><strong>' + esc(c.label) + '</strong> — spent ' + money(spent) + ' of ' + money(c.budget) +
        '</span> <span>' + (over ? 'Over by ' + money(spent - c.budget) : money(c.budget - spent) + ' left') + ' · ' + pct + '%</span>';
      var fill = row.querySelector('.bar > div');
      fill.style.width = pct + '%';
      fill.style.background = over ? '#dc2626' : c.color;
      row.querySelector('.bar').setAttribute('aria-valuenow', String(pct));
    });
    var totalBudget = state.categories.reduce(function (s, c) { return s + Number(c.budget); }, 0);
    $('envelope-total').textContent = money(totalBudget);
  }

  function renderGoals() {
    document.querySelectorAll('[data-goal]').forEach(function (card) {
      var id = card.getAttribute('data-goal');
      var g = state.goals.filter(function (x) { return x.id === id; })[0];
      if (!g) return;
      var pct = Math.min(100, Math.round((g.saved / g.target) * 100));
      card.querySelector('.goal-saved').textContent = money(g.saved);
      card.querySelector('.goal-pct').textContent = pct + '%';
      card.querySelector('.goal-bar').style.width = pct + '%';
      card.querySelector('.bar').setAttribute('aria-valuenow', String(pct));
    });
    var saved = state.goals.reduce(function (s, g) { return s + Number(g.saved); }, 0);
    var left = state.goals.reduce(function (s, g) { return s + Math.max(0, g.target - g.saved); }, 0);
    $('goals-total').textContent = money(saved);
    $('goals-left').textContent = money(left);
  }

  function renderAll() { renderDashboard(); renderExpenses(); renderEnvelopes(); renderGoals(); }

  // --- expense form: add or edit ---
  $('expense-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var desc = $('f-desc').value.trim();
    var amount = parseFloat($('f-amount').value);
    var date = $('f-date').value;
    var cat = $('f-cat').value;
    if (!desc || !(amount > 0) || !date) return;
    if (editingId) {
      var ex = state.expenses.filter(function (e) { return e.id === editingId; })[0];
      if (ex) { ex.desc = desc; ex.amount = amount; ex.date = date; ex.category = cat; }
      editingId = null;
      $('expense-submit').textContent = 'Add expense';
      $('expense-cancel').hidden = true;
    } else {
      state.expenses.push({ id: 'e' + Date.now(), date: date, desc: desc, category: cat, amount: amount });
    }
    $('expense-form').reset();
    $('f-date').value = '2026-11-26';
    save(); renderAll();
  });
  $('expense-cancel').addEventListener('click', function () {
    editingId = null;
    $('expense-form').reset();
    $('f-date').value = '2026-11-26';
    $('expense-submit').textContent = 'Add expense';
    $('expense-cancel').hidden = true;
  });
  $('expense-body').addEventListener('click', function (ev) {
    var t = ev.target;
    var del = t.getAttribute && t.getAttribute('data-del');
    var edit = t.getAttribute && t.getAttribute('data-edit');
    if (del) {
      state.expenses = state.expenses.filter(function (e) { return e.id !== del; });
      if (editingId === del) { editingId = null; $('expense-submit').textContent = 'Add expense'; $('expense-cancel').hidden = true; }
      save(); renderAll();
    } else if (edit) {
      var e = state.expenses.filter(function (x) { return x.id === edit; })[0];
      if (!e) return;
      editingId = edit;
      $('f-date').value = e.date; $('f-desc').value = e.desc;
      $('f-cat').value = e.category; $('f-amount').value = String(e.amount);
      $('expense-submit').textContent = 'Save changes';
      $('expense-cancel').hidden = false;
      $('f-desc').focus();
    }
  });
  $('f-filter').addEventListener('change', renderExpenses);
  $('f-search').addEventListener('input', renderExpenses);
  $('reset-data').addEventListener('click', function () {
    if (!window.confirm('Reset all expenses, envelopes and goals to the November example data?')) return;
    state = { categories: clone(SEED_CATEGORIES), expenses: clone(SEED_EXPENSES), goals: clone(SEED_GOALS) };
    editingId = null;
    $('expense-submit').textContent = 'Add expense';
    $('expense-cancel').hidden = true;
    save(); renderAll();
  });

  // --- envelope budget nudges ---
  document.querySelector('#envelopes').addEventListener('click', function (ev) {
    var t = ev.target;
    var up = t.getAttribute && t.getAttribute('data-budget-up');
    var down = t.getAttribute && t.getAttribute('data-budget-down');
    if (!up && !down) return;
    var c = state.categories.filter(function (x) { return x.id === (up || down); })[0];
    if (!c) return;
    c.budget = Math.max(0, Number(c.budget) + (up ? 25 : -25));
    save(); renderEnvelopes(); renderDashboard();
  });

  // --- savings goals: add money, add a goal ---
  document.querySelector('#goals').addEventListener('click', function (ev) {
    var t = ev.target;
    var id = t.getAttribute && t.getAttribute('data-add-goal');
    if (!id) return;
    var g = state.goals.filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    g.saved = Math.min(Number(g.target), Number(g.saved) + parseFloat(t.getAttribute('data-amount')));
    save(); renderGoals();
  });
  $('goal-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = $('g-name').value.trim();
    var target = parseFloat($('g-target').value);
    var savedAmt = parseFloat($('g-saved').value) || 0;
    if (!name || !(target > 0)) return;
    var id = 'g' + Date.now();
    state.goals.push({ id: id, name: name, target: target, saved: Math.min(target, savedAmt), note: money(Math.min(target, savedAmt)) + ' of ' + money(target) });
    save();
    // Add the new goal card to the page without a reload.
    var pct = Math.min(100, Math.round((Math.min(target, savedAmt) / target) * 100));
    var div = document.createElement('div');
    div.className = 'goal'; div.setAttribute('data-goal', id);
    div.innerHTML = '<h3>' + esc(name) + '</h3><p class="sub">' + money(Math.min(target, savedAmt)) + ' of ' + money(target) + '</p>' +
      '<div class="bar-head"><span><span class="pct goal-saved">' + money(Math.min(target, savedAmt)) + '</span> saved of ' + money(target) +
      '</span><span>&nbsp;·&nbsp;</span><span class="pct goal-pct">' + pct + '%</span></div>' +
      '<div class="bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(name) + ' progress">' +
      '<div class="goal-bar" style="width:' + pct + '%;background:#15803d"></div></div>' +
      '<div class="actions" style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">' +
      '<button class="small" data-add-goal="' + id + '" data-amount="50">Add $50</button>' +
      '<button class="small" data-add-goal="' + id + '" data-amount="100">Add $100</button>' +
      '<button class="small secondary" data-add-goal="' + id + '" data-amount="250">Add $250</button></div>';
    $('goal-form').parentNode.insertBefore(div, $('goal-form'));
    $('goal-form').reset();
    $('g-saved').value = '0';
    renderGoals();
  });

  // --- planner: 50/30/20 ---
  $('planner-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var income = parseFloat($('p-income').value) || 0;
    var needs = parseFloat($('p-needs').value) || 0;
    var wants = parseFloat($('p-wants').value) || 0;
    var saving = parseFloat($('p-save').value) || 0;
    var unassigned = income - needs - wants - saving;
    var tNeeds = Math.round(income * 0.5), tWants = Math.round(income * 0.3), tSave = Math.round(income * 0.2);
    var totalSaving = saving + Math.max(0, unassigned);
    var rate = income > 0 ? Math.round((totalSaving / income) * 100) : 0;
    var emergencyLeft = 3600;
    var months = totalSaving > 0 ? Math.ceil(emergencyLeft / totalSaving) : 0;
    var verdict = unassigned >= 0
      ? 'that leaves <strong>' + money(unassigned) + ' unassigned</strong>. Put it toward the emergency fund and you would save <strong>' + money(totalSaving) + ' a month</strong> (' + rate + '%).'
      : 'that is <strong>' + money(-unassigned) + ' over budget</strong>. Trim wants first — or needs, if you can — until the plan balances.';
    var fundLine = totalSaving > 0
      ? '<p>At ' + money(totalSaving) + ' a month, the $3,600 left on the emergency fund is done in <strong>' + months + (months === 1 ? ' month' : ' months') + '</strong>.</p>'
      : '<p>With nothing left to save, the emergency fund cannot grow — find even $50 a month to start it.</p>';
    $('planner-result').innerHTML =
      '<p><strong>50/30/20 targets for ' + money(income) + ':</strong> needs ' + money(tNeeds) + ' · wants ' + money(tWants) + ' · savings ' + money(tSave) + '.</p>' +
      '<p>Your plan: needs ' + money(needs) + ' · wants ' + money(wants) + ' · saving ' + money(saving) + ' — ' + verdict + '</p>' + fundLine;
  });

  renderAll();
})();
