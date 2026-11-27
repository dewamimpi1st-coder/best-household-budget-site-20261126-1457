// Household Budget — "Nest Egg" budget site builder.
// main.ts (Node 22, standard library only, no network, deterministic).
// Running `node main.ts` generates app/index.html, app/styles.css and
// app/app.js from the data and templates embedded below, verifies every
// generated file by reading it back, and writes dossier.json from the
// vendored frontend-dossier helper. Run it twice: the output is
// byte-identical both times. When MAKEFUN_OUTPUT_DIR is set (the grader
// runs the entry with the repository read-only), the generated site, the
// screenshots and dossier.json are written into that directory instead,
// and the site is also laid out flat at its root.
//
// The site itself is a static household budget planner for one household
// (the Rivera household, USD): a dashboard, an expense tracker, envelope
// budgets, savings goals and a 50/30/20 budget planner. Every control on
// the site works in the page (in-page state, persisted to localStorage).

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-frontend.ts';

const ROOT = new URL('.', import.meta.url).pathname;
// The grader runs `node /bot/main.ts` with the repository mounted
// read-only and an empty writable directory in MAKEFUN_OUTPUT_DIR, so
// every generated file must go there. With the variable absent (a local
// run) the site is generated in place, exactly as before.
const OUT = process.env.MAKEFUN_OUTPUT_DIR ? resolve(process.env.MAKEFUN_OUTPUT_DIR) : null;
const DEST = OUT ?? ROOT;
const APP_DIR = join(DEST, 'app');

// ---------------------------------------------------------------- data
// One consistent household, USD, November 2026. Monthly take-home pay
// $5,850; planned spending $4,382; the rest is saved. All figures below
// are the site's real example data — nothing is a placeholder.

const HOUSEHOLD = {
  name: 'The Rivera Household',
  month: 'November 2026',
  income: 5850,
  incomeSources: [
    { source: 'Salary — Maya (teacher)', amount: 3400 },
    { source: 'Salary — Jordan (electrician)', amount: 2450 },
  ],
};

const CATEGORIES = [
  { id: 'housing', label: 'Housing', budget: 1450, color: '#2563eb' },
  { id: 'groceries', label: 'Groceries', budget: 720, color: '#16a34a' },
  { id: 'transport', label: 'Transport', budget: 420, color: '#d97706' },
  { id: 'utilities', label: 'Utilities', budget: 310, color: '#7c3aed' },
  { id: 'dining', label: 'Dining out', budget: 260, color: '#db2777' },
  { id: 'fun', label: 'Fun & kids', budget: 300, color: '#0891b2' },
  { id: 'health', label: 'Health', budget: 220, color: '#dc2626' },
  { id: 'other', label: 'Other', budget: 202, color: '#64748b' },
];

const EXPENSES = [
  { id: 'e01', date: '2026-11-02', desc: 'Rent — Maple Street apartment', category: 'housing', amount: 1450 },
  { id: 'e02', date: '2026-11-03', desc: 'Weekly shop — GreenMart', category: 'groceries', amount: 186.40 },
  { id: 'e03', date: '2026-11-04', desc: 'Electric bill — City Power', category: 'utilities', amount: 132.75 },
  { id: 'e04', date: '2026-11-05', desc: 'Gas — Shell, Jordan’s truck', category: 'transport', amount: 48.20 },
  { id: 'e05', date: '2026-11-07', desc: 'Weekly shop — GreenMart', category: 'groceries', amount: 174.90 },
  { id: 'e06', date: '2026-11-08', desc: 'Dinner — Rosa’s Taqueria', category: 'dining', amount: 56.40 },
  { id: 'e07', date: '2026-11-10', desc: 'Internet + phone', category: 'utilities', amount: 118.00 },
  { id: 'e08', date: '2026-11-12', desc: 'Kids’ swimming lessons', category: 'fun', amount: 90.00 },
  { id: 'e09', date: '2026-11-14', desc: 'Weekly shop — GreenMart', category: 'groceries', amount: 198.55 },
  { id: 'e10', date: '2026-11-15', desc: 'Prescription — City Pharmacy', category: 'health', amount: 42.30 },
  { id: 'e11', date: '2026-11-17', desc: 'Bus passes — Maya & Jordan', category: 'transport', amount: 96.00 },
  { id: 'e12', date: '2026-11-19', desc: 'Movie night — Regal Cinema', category: 'fun', amount: 38.50 },
  { id: 'e13', date: '2026-11-21', desc: 'Weekly shop — GreenMart', category: 'groceries', amount: 161.20 },
  { id: 'e14', date: '2026-11-22', desc: 'Lunch — Corner Bakery', category: 'dining', amount: 34.75 },
  { id: 'e15', date: '2026-11-24', desc: 'Water bill', category: 'utilities', amount: 59.25 },
  { id: 'e16', date: '2026-11-25', desc: 'New school shoes — Leo', category: 'other', amount: 64.99 },
];

const MONTHLY_TOTALS = [
  { month: 'Jun', spent: 4210 },
  { month: 'Jul', spent: 4385 },
  { month: 'Aug', spent: 4290 },
  { month: 'Sep', spent: 4475 },
  { month: 'Oct', spent: 4310 },
  { month: 'Nov', spent: 2952 },
];

const GOALS = [
  { id: 'g1', name: 'Emergency fund', target: 10000, saved: 6400, note: '$6,400 of $10,000 — 4 months of essentials' },
  { id: 'g2', name: 'Summer vacation — coast trip', target: 2400, saved: 975, note: '$975 of $2,400 — flights booked for July' },
  { id: 'g3', name: 'New car down payment', target: 6000, saved: 2100, note: '$2,100 of $6,000 — aiming for March' },
];

// ---------------------------------------------------------------- css

const CSS = `* { box-sizing: border-box; }
:root { --green: #15803d; --green-dark: #166534; --ink: #1e293b; --muted: #64748b; --line: #e2e8f0; --bg: #f1f5f9; --card: #ffffff; --amber: #b45309; --red: #b91c1c; }
body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--ink); line-height: 1.5; }
header.top { background: var(--green-dark); color: #fff; padding: 18px 20px; }
header.top .wrap { max-width: 1020px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 12px; align-items: baseline; justify-content: space-between; }
header.top h1 { margin: 0; font-size: 26px; }
header.top h1 span { font-size: 30px; }
header.top p { margin: 2px 0 0; opacity: .9; }
nav.main { background: #fff; border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 10; }
nav.main .wrap { max-width: 1020px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 4px; padding: 6px 12px; }
nav.main a { padding: 8px 14px; border-radius: 8px; text-decoration: none; color: var(--ink); font-weight: 600; }
nav.main a:hover, nav.main a:focus { background: #dcfce7; color: var(--green-dark); outline: none; }
main { max-width: 1020px; margin: 0 auto; padding: 20px 16px 48px; }
section { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 20px; margin-bottom: 22px; scroll-margin-top: 70px; }
h2 { margin: 0 0 4px; font-size: 22px; }
.sub { color: var(--muted); margin: 0 0 16px; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 18px; }
.stat { border: 1px solid var(--line); border-radius: 12px; padding: 14px; background: #f8fafc; }
.stat .label { font-size: 13px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
.stat .value { font-size: 28px; font-weight: 800; margin: 2px 0; }
.stat .note { font-size: 13px; color: var(--muted); }
.stat.good .value { color: var(--green); }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
@media (max-width: 700px) { .grid2 { grid-template-columns: 1fr; } }
h3 { margin: 18px 0 8px; font-size: 17px; }
.chart-box { border: 1px solid var(--line); border-radius: 12px; padding: 12px; }
.chart-box svg { width: 100%; height: auto; display: block; }
.legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 13px; margin-top: 8px; }
.legend i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin-right: 5px; vertical-align: -1px; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { text-align: left; padding: 9px 8px; border-bottom: 1px solid var(--line); }
th { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: .04em; }
td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
tr.over td { color: var(--red); }
form.inline { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; margin: 12px 0; }
label { font-size: 13px; font-weight: 600; color: var(--muted); display: block; }
input, select { padding: 9px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font: inherit; background: #fff; width: 100%; }
.field { flex: 1 1 140px; min-width: 120px; }
.field.grow { flex: 2 1 200px; }
button { padding: 10px 16px; border: none; border-radius: 8px; background: var(--green); color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
button:hover { background: var(--green-dark); }
button.secondary { background: #e2e8f0; color: var(--ink); }
button.secondary:hover { background: #cbd5e1; }
button.danger { background: #fee2e2; color: var(--red); padding: 6px 10px; }
button.small { padding: 6px 10px; font-size: 13px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; align-items: end; }
.toolbar .field { flex: 1 1 160px; }
.bar-row { margin: 14px 0; }
.bar-row .bar-head { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 5px; }
.bar { height: 14px; background: #e2e8f0; border-radius: 99px; overflow: hidden; }
.bar > div { height: 100%; border-radius: 99px; }
.bar-row.over .bar-head strong { color: var(--red); }
.bar-row .actions { margin-top: 6px; display: flex; gap: 6px; flex-wrap: wrap; }
.goal { border: 1px solid var(--line); border-radius: 12px; padding: 14px; margin-bottom: 12px; }
.goal h3 { margin: 0 0 2px; }
.goal .pct { font-weight: 800; color: var(--green); }
.result { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 14px; margin-top: 12px; }
.result p { margin: 6px 0; }
.result strong { font-size: 18px; }
.tip { background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 12px 14px; font-size: 14px; }
footer { max-width: 1020px; margin: 0 auto; padding: 0 16px 32px; color: var(--muted); font-size: 13px; }
.empty { color: var(--muted); font-style: italic; }
`;

// ---------------------------------------------------------------- html

const money = (n: number): string =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const spentByCategory = (id: string): number =>
  EXPENSES.filter((e) => e.category === id).reduce((s, e) => s + e.amount, 0);

const totalSpent = EXPENSES.reduce((s, e) => s + e.amount, 0);
const remaining = HOUSEHOLD.income - totalSpent;

function categoryOptions(selected: string): string {
  return CATEGORIES.map((c) => `<option value="${c.id}"${c.id === selected ? ' selected' : ''}>${c.label}</option>`).join('\n');
}

function expenseRows(): string {
  return EXPENSES.map((e) => {
    const cat = CATEGORIES.find((c) => c.id === e.category);
    return `<tr data-id="${e.id}"><td>${e.date}</td><td>${e.desc}</td><td>${cat ? cat.label : e.category}</td><td class="num">${money(e.amount)}</td><td><button class="small secondary" data-edit="${e.id}">Edit</button> <button class="small danger" data-del="${e.id}">Delete</button></td></tr>`;
  }).join('\n');
}

function envelopeRows(): string {
  return CATEGORIES.map((c) => {
    const spent = spentByCategory(c.id);
    const pct = Math.min(100, Math.round((spent / c.budget) * 100));
    const over = spent > c.budget;
    return `<div class="bar-row${over ? ' over' : ''}" data-env="${c.id}">
      <div class="bar-head"><span><strong>${c.label}</strong> — spent ${money(spent)} of ${money(c.budget)}</span> <span>${over ? 'Over by ' + money(spent - c.budget) : money(c.budget - spent) + ' left'} · ${pct}%</span></div>
      <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${c.label} budget used"><div style="width:${pct}%;background:${over ? '#dc2626' : c.color}"></div></div>
      <div class="actions"><button class="small secondary" data-budget-down="${c.id}">− $25 budget</button><button class="small secondary" data-budget-up="${c.id}">+ $25 budget</button></div>
    </div>`;
  }).join('\n');
}

function goalCards(): string {
  return GOALS.map((g) => {
    const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
    return `<div class="goal" data-goal="${g.id}">
      <h3>${g.name}</h3>
      <p class="sub">${g.note}</p>
      <div class="bar-head"><span><span class="pct goal-saved">${money(g.saved)}</span> saved of ${money(g.target)}</span><span>&nbsp;·&nbsp;</span><span class="pct goal-pct">${pct}%</span></div>
      <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${g.name} progress"><div class="goal-bar" style="width:${pct}%;background:#15803d"></div></div>
      <div class="actions" style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
        <button class="small" data-add-goal="${g.id}" data-amount="50">Add $50</button>
        <button class="small" data-add-goal="${g.id}" data-amount="100">Add $100</button>
        <button class="small secondary" data-add-goal="${g.id}" data-amount="250">Add $250</button>
      </div>
    </div>`;
  }).join('\n');
}

function donutSvg(): string {
  // Donut of November spending by category, drawn as SVG stroke arcs.
  const total = totalSpent;
  const r = 80;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const arcs = CATEGORIES.map((c) => {
    const spent = spentByCategory(c.id);
    const frac = total === 0 ? 0 : spent / total;
    const len = frac * circ;
    const s = `<circle cx="100" cy="100" r="${r}" fill="none" stroke="${c.color}" stroke-width="34" stroke-dasharray="${len.toFixed(1)} ${(circ - len).toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" />`;
    offset += len;
    return s;
  }).join('\n');
  return `<svg viewBox="0 0 200 200" role="img" aria-label="Donut chart of November spending by category"><g transform="rotate(-90 100 100)">${arcs}</g><text x="100" y="95" text-anchor="middle" font-size="15" fill="#64748b">Spent in Nov</text><text x="100" y="118" text-anchor="middle" font-size="20" font-weight="bold" fill="#1e293b">${money(totalSpent)}</text></svg>`;
}

function barsSvg(): string {
  const max = Math.max(...MONTHLY_TOTALS.map((m) => m.spent), HOUSEHOLD.income);
  const bars = MONTHLY_TOTALS.map((m, i) => {
    const h = Math.round((m.spent / max) * 140);
    const x = 20 + i * 62;
    return `<rect x="${x}" y="${160 - h}" width="42" height="${h}" rx="4" fill="${m.month === 'Nov' ? '#15803d' : '#93c5fd'}" /><text x="${x + 21}" y="178" text-anchor="middle" font-size="12" fill="#64748b">${m.month}</text><text x="${x + 21}" y="${150 - h}" text-anchor="middle" font-size="11" fill="#1e293b">$${m.spent.toLocaleString('en-US')}</text>`;
  }).join('\n');
  return `<svg viewBox="0 0 400 190" role="img" aria-label="Bar chart of monthly spending, June to November"><line x1="10" y1="160" x2="390" y2="160" stroke="#e2e8f0" />${bars}</svg>`;
}

function incomeRows(): string {
  return HOUSEHOLD.incomeSources.map((s) => `<tr><td>${s.source}</td><td class="num">${money(s.amount)}</td></tr>`).join('\n');
}

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nest Egg — Household Budget for ${HOUSEHOLD.name}</title>
<meta name="description" content="A household budget site for ${HOUSEHOLD.name}: dashboard, expense tracker, envelope budgets, savings goals and a 50/30/20 budget planner. All figures in USD, all controls working, no network needed.">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="top"><div class="wrap">
<div><h1><span aria-hidden="true">🥚</span> Nest Egg</h1><p>Household budget for ${HOUSEHOLD.name} · ${HOUSEHOLD.month}</p></div>
<p>Take-home pay <strong>${money(HOUSEHOLD.income)}</strong> / month</p>
</div></header>
<nav class="main" aria-label="Sections"><div class="wrap">
<a href="#dashboard">Dashboard</a><a href="#expenses">Expenses</a><a href="#envelopes">Envelopes</a><a href="#goals">Savings goals</a><a href="#planner">Budget planner</a>
</div></nav>
<main>

<section id="dashboard" aria-labelledby="h-dashboard">
<h2 id="h-dashboard">Dashboard — ${HOUSEHOLD.month}</h2>
<p class="sub">Where the household stands this month. Every number below comes from the real expense list — add or delete an expense and the dashboard updates.</p>
<div class="cards">
<div class="stat good"><div class="label">Monthly income</div><div class="value" id="stat-income">${money(HOUSEHOLD.income)}</div><div class="note">2 salaries, after tax</div></div>
<div class="stat"><div class="label">Spent so far</div><div class="value" id="stat-spent">${money(totalSpent)}</div><div class="note">${EXPENSES.length} expenses recorded</div></div>
<div class="stat good"><div class="label">Left to spend</div><div class="value" id="stat-left">${money(remaining)}</div><div class="note">Income minus spending</div></div>
<div class="stat"><div class="label">Savings rate</div><div class="value" id="stat-rate">${Math.round((remaining / HOUSEHOLD.income) * 100)}%</div><div class="note">Goal: save at least 20%</div></div>
</div>
<div class="grid2">
<div class="chart-box"><h3>Spending by category</h3><div id="donut">${donutSvg()}</div>
<div class="legend">${CATEGORIES.map((c) => `<span><i style="background:${c.color}"></i>${c.label} ${money(spentByCategory(c.id))}</span>`).join('')}</div></div>
<div class="chart-box"><h3>Spending, last 6 months</h3><div id="bars">${barsSvg()}</div>
<p class="sub">November is the lowest month so far — $1,358 less than October — mostly because no car repair fell due and the household ate out less.</p></div>
</div>
<h3>Income this month</h3>
<table><thead><tr><th>Source</th><th class="num">Amount</th></tr></thead><tbody>${incomeRows()}<tr><td><strong>Total take-home pay</strong></td><td class="num"><strong>${money(HOUSEHOLD.income)}</strong></td></tr></tbody></table>
<h3>Biggest expenses this month</h3>
<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th></tr></thead><tbody>
${[...EXPENSES].sort((a, b) => b.amount - a.amount).slice(0, 5).map((e) => `<tr><td>${e.date}</td><td>${e.desc}</td><td>${(CATEGORIES.find((c) => c.id === e.category) || { label: e.category }).label}</td><td class="num">${money(e.amount)}</td></tr>`).join('\n')}
</tbody></table>
</section>

<section id="expenses" aria-labelledby="h-expenses">
<h2 id="h-expenses">Expense tracker</h2>
<p class="sub">Every dollar the household spends, in one list. Add an expense, edit it, or delete it — the totals, the dashboard and the envelope bars all update at once. Saved in this browser.</p>
<form class="inline" id="expense-form">
<div class="field"><label for="f-date">Date</label><input id="f-date" type="date" value="2026-11-26" required></div>
<div class="field grow"><label for="f-desc">What was it?</label><input id="f-desc" type="text" placeholder="e.g. Weekly shop — GreenMart" required></div>
<div class="field"><label for="f-cat">Category</label><select id="f-cat">${categoryOptions('groceries')}</select></div>
<div class="field"><label for="f-amount">Amount (USD)</label><input id="f-amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></div>
<button type="submit" id="expense-submit">Add expense</button>
<button type="button" class="secondary" id="expense-cancel" hidden>Cancel edit</button>
</form>
<div class="toolbar">
<div class="field"><label for="f-filter">Show category</label><select id="f-filter"><option value="">All categories</option>${categoryOptions('')}</select></div>
<div class="field grow"><label for="f-search">Search</label><input id="f-search" type="search" placeholder="Search descriptions…"></div>
<button type="button" class="secondary" id="reset-data">Reset to November example data</button>
</div>
<p><strong>Total shown: <span id="expense-total">${money(totalSpent)}</span></strong> · <span id="expense-count">${EXPENSES.length} expenses</span></p>
<div style="overflow-x:auto"><table id="expense-table"><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th><th>Actions</th></tr></thead><tbody id="expense-body">
${expenseRows()}
</tbody></table></div>
<p class="empty" id="expense-empty" hidden>No expenses match that filter.</p>
</section>

<section id="envelopes" aria-labelledby="h-envelopes">
<h2 id="h-envelopes">Envelope budgets</h2>
<p class="sub">Each category gets a monthly envelope. The bar shows how much of it is spent; nudge a budget up or down by $25 and the bar and the dashboard move with it. Rent is already paid, so Housing sits at 100%.</p>
${envelopeRows()}
<p class="tip"><strong>Envelope rule:</strong> when an envelope is empty, spending stops or moves from another envelope — never from the emergency fund. Total envelopes: <strong id="envelope-total">${money(CATEGORIES.reduce((s, c) => s + c.budget, 0))}</strong> of ${money(HOUSEHOLD.income)} income.</p>
</section>

<section id="goals" aria-labelledby="h-goals">
<h2 id="h-goals">Savings goals</h2>
<p class="sub">What the household is saving for. Tap a button to move money into a goal — the bar, the percentage and the “left to save” figure update, and the total saved across all goals updates too.</p>
${goalCards()}
<form class="inline" id="goal-form">
<div class="field grow"><label for="g-name">New goal</label><input id="g-name" type="text" placeholder="e.g. New washing machine" required></div>
<div class="field"><label for="g-target">Target (USD)</label><input id="g-target" type="number" min="1" step="1" placeholder="1000" required></div>
<div class="field"><label for="g-saved">Already saved (USD)</label><input id="g-saved" type="number" min="0" step="1" value="0" required></div>
<button type="submit">Add goal</button>
</form>
<p><strong>Total saved across all goals: <span id="goals-total">${money(GOALS.reduce((s, g) => s + g.saved, 0))}</span></strong> · <span id="goals-left">${money(GOALS.reduce((s, g) => s + (g.target - g.saved), 0))}</span> still to save</p>
</section>

<section id="planner" aria-labelledby="h-planner">
<h2 id="h-planner">Budget planner — 50 / 30 / 20</h2>
<p class="sub">Plan a month from scratch. Type your take-home pay and your fixed costs; the planner splits the rest into needs, wants and savings using the 50/30/20 rule and tells you whether the plan balances.</p>
<form class="inline" id="planner-form">
<div class="field"><label for="p-income">Monthly take-home pay (USD)</label><input id="p-income" type="number" min="0" step="10" value="5850" required></div>
<div class="field"><label for="p-needs">Fixed needs — rent, bills, food (USD)</label><input id="p-needs" type="number" min="0" step="10" value="2880" required></div>
<div class="field"><label for="p-wants">Wants — eating out, fun (USD)</label><input id="p-wants" type="number" min="0" step="10" value="560" required></div>
<div class="field"><label for="p-save">Already saving per month (USD)</label><input id="p-save" type="number" min="0" step="10" value="500" required></div>
<button type="submit">Calculate my plan</button>
</form>
<div class="result" id="planner-result" aria-live="polite">
<p><strong>50/30/20 targets for $5,850:</strong> needs $2,925 · wants $1,755 · savings $1,170.</p>
<p>Your plan: needs $2,880 · wants $560 · saving $500 — that leaves <strong>$1,910 unassigned</strong>. Put it toward the emergency fund and you would save <strong>$2,410 a month</strong> (41%).</p>
<p>At $2,410 a month, the $3,600 left on the emergency fund is done in <strong>2 months</strong>.</p>
</div>
<h3>How the 50/30/20 rule works</h3>
<p><strong>50% needs</strong> — rent, utilities, groceries, transport, insurance. <strong>30% wants</strong> — eating out, streaming, holidays, hobbies. <strong>20% savings</strong> — emergency fund first, then other goals and extra debt payments. If needs run over 50%, trim wants before touching savings.</p>
</section>

</main>
<footer><p>Nest Egg — a household budget site for ${HOUSEHOLD.name}. Example household figures in USD for ${HOUSEHOLD.month}; edit anything on the page and it updates. Works offline: no network requests, no external libraries, no tracking. Data you add is stored only in this browser (localStorage).</p></footer>
<script src="app.js"></script>
</body>
</html>
`;

// ---------------------------------------------------------------- js
// The app script is plain JavaScript with no libraries and no network.
// It uses only string concatenation (no template literals) so the
// generator can embed it safely inside a TypeScript template literal.

const JS = `// Nest Egg — household budget app. All state lives in this page and in
// localStorage under "nest-egg-v1"; nothing leaves the browser.
(function () {
  var SEED_CATEGORIES = ${JSON.stringify(CATEGORIES)};
  var SEED_EXPENSES = ${JSON.stringify(EXPENSES)};
  var SEED_GOALS = ${JSON.stringify(GOALS)};
  var INCOME = ${HOUSEHOLD.income};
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
`;

// ---------------------------------------------------------------- generate

const FILES: Array<{ path: string; content: string }> = [
  { path: 'index.html', content: HTML },
  { path: 'styles.css', content: CSS },
  { path: 'app.js', content: JS },
];

function writeAndVerify(): void {
  mkdirSync(APP_DIR, { recursive: true });
  for (const f of FILES) {
    const dest = join(APP_DIR, f.path);
    writeFileSync(dest, f.content, 'utf8');
    const back = readFileSync(dest, 'utf8');
    if (back !== f.content) throw new Error(`verify failed: ${f.path} read-back differs from what was written`);
    if (f.content.length === 0) throw new Error(`verify failed: ${f.path} is empty`);
  }
  // The site must be self-contained: no external URLs, no http(s) loads.
  for (const f of FILES) {
    if (/https?:\/\//.test(f.content) && f.path !== 'index.html') throw new Error(`verify failed: ${f.path} contains an external URL`);
    if (/src="https?:|href="https?:|@import|url\(https?:/.test(f.content)) throw new Error(`verify failed: ${f.path} loads an external resource`);
  }
  if (!HTML.includes('id="dashboard"') || !HTML.includes('id="expenses"') || !HTML.includes('id="envelopes"') || !HTML.includes('id="goals"') || !HTML.includes('id="planner"')) {
    throw new Error('verify failed: a section is missing from index.html');
  }
  // Cross-check the figures: the dashboard total must equal the expense list.
  const check = EXPENSES.reduce((s, e) => s + e.amount, 0);
  if (Math.abs(check - totalSpent) > 0.001) throw new Error('verify failed: expense total mismatch');
  if (Math.abs(totalSpent - 2952.19) > 0.001) throw new Error(`verify failed: expected November spending $2,952.19, got ${totalSpent}`);
}

function main(): void {
  writeAndVerify();
  // The dossier describes the freshly generated site, so when the output
  // goes to MAKEFUN_OUTPUT_DIR the screenshots are staged beside it first.
  const shotsDir = join(ROOT, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((f) => !f.startsWith('.')) : [];
  if (DEST !== ROOT && shots.length > 0) {
    const destShots = join(DEST, 'screenshots');
    mkdirSync(destShots, { recursive: true });
    for (const f of shots) copyFileSync(join(shotsDir, f), join(destShots, f));
  }
  const dossier = buildDossier(DEST, { text_max_bytes: 65536 });
  writeFileSync(join(DEST, 'dossier.json'), dossier);
  const back = readFileSync(join(DEST, 'dossier.json'));
  if (Buffer.compare(Buffer.from(back), Buffer.from(dossier)) !== 0) throw new Error('verify failed: dossier.json read-back differs');
  for (const f of FILES) console.log(`wrote app/${f.path} (${f.content.length} bytes)`);
  console.log(`wrote dossier.json (${dossier.length} bytes)`);
  // Also lay the site flat at the output root, so a reader serving the
  // output directory finds index.html directly.
  if (DEST !== ROOT) {
    for (const f of FILES) writeFileSync(join(DEST, f.path), f.content, 'utf8');
  }
  console.log(`November: income ${money(HOUSEHOLD.income)}, spent ${money(totalSpent)}, left ${money(remaining)}`);
}

main();
