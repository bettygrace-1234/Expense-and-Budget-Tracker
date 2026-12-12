"use strict";

const TX_KEY = "expense-tracker:transactions";
const BUDGET_KEY = "expense-tracker:budgets";
const CATEGORIES = {
  expense: ["Food", "Transport", "Rent", "Bills", "Shopping", "Health", "Education", "Entertainment", "Other"],
  income: ["Salary", "Pocket money", "Freelance", "Gift", "Other"]
};

const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);

let transactions = read(TX_KEY, []);
let budgets = read(BUDGET_KEY, {}); // { "2026-12": 15000 }

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save() {
  localStorage.setItem(TX_KEY, JSON.stringify(transactions));
  localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
}

const today = new Date().toISOString().slice(0, 10);
$("monthInput").value = today.slice(0, 7);
$("dateInput").value = today;

function currentType() {
  return document.querySelector('input[name="type"]:checked').value;
}
function fillCategories() {
  $("catInput").innerHTML = "";
  CATEGORIES[currentType()].forEach(c => $("catInput").add(new Option(c, c)));
}
function fillFilter() {
  const all = [...new Set([...CATEGORIES.expense, ...CATEGORIES.income])];
  all.forEach(c => $("filterCat").add(new Option(c, c)));
}

function monthTx() {
  const m = $("monthInput").value;
  return transactions.filter(t => t.date.startsWith(m));
}

function render() {
  const month = $("monthInput").value;
  const tx = monthTx();
  const income = tx.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const spent = tx.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = income - spent;

  $("incomeVal").textContent = money(income);
  $("spentVal").textContent = money(spent);
  $("balanceVal").textContent = money(balance);
  $("balanceVal").className = balance >= 0 ? "pos" : "neg";

  renderBudget(month, spent);
  renderBreakdown(tx, spent);
  renderList(tx);
}

function renderBudget(month, spent) {
  const budget = budgets[month];
  const fill = $("budgetFill");
  fill.className = "";
  if (!budget) {
    fill.style.width = "0";
    $("budgetText").textContent = "No budget set for this month.";
    $("budgetInput").value = "";
    return;
  }
  $("budgetInput").value = budget;
  const pct = (spent / budget) * 100;
  fill.style.width = Math.min(pct, 100) + "%";
  if (pct >= 100) fill.classList.add("over");
  else if (pct >= 80) fill.classList.add("warn");
  const left = budget - spent;
  $("budgetText").textContent = left >= 0
    ? `${money(spent)} of ${money(budget)} spent (${pct.toFixed(0)}%). ${money(left)} left.`
    : `Over budget by ${money(-left)}. You have spent ${money(spent)} of ${money(budget)}.`;
}

function renderBreakdown(tx, spent) {
  const box = $("breakdown");
  box.innerHTML = "";
  const totals = {};
  tx.filter(t => t.type === "expense").forEach(t => { totals[t.category] = (totals[t.category] || 0) + t.amount; });
  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  $("breakdownEmpty").hidden = rows.length > 0;

  rows.forEach(([cat, amt]) => {
    const pct = (amt / spent) * 100;
    const row = document.createElement("div");
    row.className = "cat-row";
    const line = document.createElement("div");
    line.className = "top-line";
    const name = document.createElement("span");
    name.textContent = cat;
    const val = document.createElement("span");
    val.textContent = `${money(amt)} · ${pct.toFixed(0)}%`;
    line.append(name, val);
    const track = document.createElement("div");
    track.className = "track";
    const f = document.createElement("div");
    f.className = "fill";
    f.style.width = pct + "%";
    track.appendChild(f);
    row.append(line, track);
    box.appendChild(row);
  });
}

function renderList(tx) {
  const q = $("searchInput").value.trim().toLowerCase();
  const cat = $("filterCat").value;
  const items = tx
    .filter(t => (cat === "all" || t.category === cat) && t.description.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);

  const ul = $("txList");
  ul.innerHTML = "";
  $("listEmpty").hidden = items.length > 0;

  items.forEach(t => {
    const li = document.createElement("li");
    li.className = "item";
    li.dataset.id = t.id;

    const info = document.createElement("div");
    const d = document.createElement("div");
    d.className = "d";
    d.textContent = t.description;
    const m = document.createElement("div");
    m.className = "m";
    m.textContent = `${t.category} · ${t.date}`;
    info.append(d, m);

    const amt = document.createElement("div");
    amt.className = "amt " + (t.type === "income" ? "pos" : "neg");
    amt.textContent = (t.type === "income" ? "+" : "−") + money(t.amount);

    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "×";
    del.setAttribute("aria-label", "Delete transaction");

    li.append(info, amt, del);
    ul.appendChild(li);
  });
}

// Events
document.querySelectorAll('input[name="type"]').forEach(r => r.addEventListener("change", fillCategories));
$("monthInput").addEventListener("change", render);
$("searchInput").addEventListener("input", render);
$("filterCat").addEventListener("change", render);

$("txForm").addEventListener("submit", e => {
  e.preventDefault();
  const amount = parseFloat($("amountInput").value);
  if (!(amount > 0)) return;
  transactions.push({
    id: crypto.randomUUID(),
    type: currentType(),
    description: $("descInput").value.trim(),
    amount,
    category: $("catInput").value,
    date: $("dateInput").value,
    created: Date.now()
  });
  save();
  $("descInput").value = "";
  $("amountInput").value = "";
  $("descInput").focus();
  // Jump to the month of the new entry so it is visible
  $("monthInput").value = $("dateInput").value.slice(0, 7);
  render();
});

$("budgetForm").addEventListener("submit", e => {
  e.preventDefault();
  const v = parseFloat($("budgetInput").value);
  const month = $("monthInput").value;
  if (v > 0) budgets[month] = v; else delete budgets[month];
  save();
  render();
});

$("txList").addEventListener("click", e => {
  if (!e.target.matches(".del")) return;
  const id = e.target.closest(".item").dataset.id;
  transactions = transactions.filter(t => t.id !== id);
  save();
  render();
});

$("clearBtn").addEventListener("click", () => {
  const m = $("monthInput").value;
  if (!confirm(`Delete all transactions for ${m}? This cannot be undone.`)) return;
  transactions = transactions.filter(t => !t.date.startsWith(m));
  save();
  render();
});

$("exportBtn").addEventListener("click", () => {
  const rows = [["Date", "Type", "Category", "Description", "Amount"]];
  monthTx().forEach(t => rows.push([t.date, t.type, t.category, t.description, t.amount]));
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = `transactions-${$("monthInput").value}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
});

fillCategories();
fillFilter();
render();
