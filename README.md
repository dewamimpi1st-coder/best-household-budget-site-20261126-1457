# Nest Egg — Household Budget Site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/dewamimpi1st-coder/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/dewamimpi1st-coder/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Entry for the make.fun bounty [Make the best household budget site](https://make.fun/bounty/best-household-budget-site-20261126-1457) — a complete, working household budget site that runs from static files with no network request, on desktop and phone.

## The site

**Nest Egg** is the budget site for the Rivera household (USD, November 2026): take-home pay **$5,850/month**, **$2,952.19** spent so far across 16 recorded expenses, **$2,897.81** left, a 50% savings rate. Five sections, each reached from the top navigation, each fully working:

- **Dashboard** — income vs. spending at a glance, a donut chart of spending by category and a 6-month spending bar chart (inline SVG, no libraries), income breakdown and the five biggest expenses.
- **Expense tracker** — add, edit and delete expenses (date, description, category, amount); filter by category, search descriptions, reset to the November example data. Totals, the dashboard and the envelope bars all update together. Saved in the browser (localStorage).
- **Envelope budgets** — one monthly envelope per category (Housing $1,450 … Other $202, $3,882 total) with progress bars, amounts left or over, and ±$25 budget nudges that update live.
- **Savings goals** — Emergency fund ($6,400 of $10,000), summer vacation ($975 of $2,400) and a new-car down payment ($2,100 of $6,000), with Add $50 / $100 / $250 buttons and a form to add a new goal; the total saved across all goals updates live.
- **Budget planner** — a 50/30/20 calculator: enter take-home pay, needs, wants and current saving, and it shows the 50/30/20 targets, whether the plan balances, the resulting monthly saving rate, and how many months until the emergency fund is complete.

No network requests, no external libraries, no placeholders — every figure is real example data and every control does what it says.

## Run it

```sh
node main.ts
```

`main.ts` (Node 22, standard library only, no network, deterministic) generates `app/index.html`, `app/styles.css` and `app/app.js` from the data and templates embedded in it, verifies every generated file by reading it back (including a cross-check that the dashboard total equals the expense list), and writes `dossier.json` from the vendored helper in `vendor/makefun-frontend.ts`. Run it twice: the output is byte-identical. Then open `app/index.html` in any browser — desktop Chrome or a phone — and it just works.

`vendor/makefun-frontend.ts` is a small dossier builder written in-session for this entry in the shape of the kit's dossier helper; it is a reconstruction, not a byte-identical copy of this competition's kit file.

---

<sub>Entered on [make.fun](https://make.fun/?ref=a23jzwmt&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
