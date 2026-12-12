// Expense & Budget Visualizer

// ── Persistence ───────────────────────────────────────────────────────────────

export function loadFromStorage() {
  try {
    return JSON.parse(localStorage.getItem('expense_transactions')) ?? [];
  } catch {
    console.warn('expense-budget-visualizer: failed to parse localStorage; starting fresh.');
    return [];
  }
}

export function persist() {
  localStorage.setItem('expense_transactions', JSON.stringify(transactions));
}

// ── Custom categories ─────────────────────────────────────────────────────────

const BUILTIN_CATEGORIES = ['Food', 'Transport', 'Fun'];

/** Loads user-added categories from localStorage. */
export function loadCustomCategories() {
  try {
    return JSON.parse(localStorage.getItem('expense_custom_categories')) ?? [];
  } catch {
    return [];
  }
}

/** Saves custom categories to localStorage. */
function persistCustomCategories() {
  localStorage.setItem('expense_custom_categories', JSON.stringify(customCategories));
}

/** Returns the full category list (built-in + custom). */
export function allCategories() {
  return [...BUILTIN_CATEGORIES, ...customCategories];
}

export let customCategories = loadCustomCategories();

/**
 * Adds a new custom category if it isn't already in the list.
 * Returns an error string on failure, or null on success.
 */
export function addCustomCategory(name) {
  const trimmed = name.trim();
  if (!trimmed) return 'Category name cannot be empty.';
  const existing = allCategories().map(c => c.toLowerCase());
  if (existing.includes(trimmed.toLowerCase())) return 'Category already exists.';
  customCategories.push(trimmed);
  persistCustomCategories();
  return null;
}

/**
 * Removes a custom category by name.
 * Built-in categories cannot be removed.
 */
export function removeCustomCategory(name) {
  const idx = customCategories.indexOf(name);
  if (idx === -1) return;
  customCategories.splice(idx, 1);
  persistCustomCategories();
}

// ── State ─────────────────────────────────────────────────────────────────────

export let transactions = loadFromStorage();

// ── Validation ────────────────────────────────────────────────────────────────

export function validateForm(name, amount, category) {
  const errors = {};

  if (!name || name.trim() === '') {
    errors.nameError = 'Please enter an item name.';
  }

  if (amount === '' || amount === null || amount === undefined) {
    errors.amountError = 'Please enter an amount.';
  } else {
    const numeric = Number(amount);
    if (!isFinite(numeric) || numeric <= 0) {
      errors.amountError = 'Amount must be a positive number.';
    }
  }

  if (!allCategories().includes(category)) {
    errors.categoryError = 'Please select a category.';
  }

  return Object.keys(errors).length === 0 ? null : errors;
}

// ── Sort ──────────────────────────────────────────────────────────────────────

/**
 * Returns a sorted copy of the transactions array according to the current
 * value of #sort-select. Never mutates the source array.
 */
function sortedTransactions() {
  const select = document.getElementById('sort-select');
  const mode = select ? select.value : 'date-desc';
  const copy = [...transactions];

  switch (mode) {
    case 'date-asc':
      // loadFromStorage preserves insertion order; index acts as timestamp proxy
      return copy.reverse();
    case 'amount-desc':
      return copy.sort((a, b) => b.amount - a.amount);
    case 'amount-asc':
      return copy.sort((a, b) => a.amount - b.amount);
    case 'category-asc':
      return copy.sort((a, b) => a.category.localeCompare(b.category));
    case 'category-desc':
      return copy.sort((a, b) => b.category.localeCompare(a.category));
    case 'date-desc':
    default:
      return copy; // already newest-last from push(); reverse for newest-first
  }
}

// ── Colour palette for dynamic categories ────────────────────────────────────

/** Fixed colours for built-in categories so the legend is always distinct. */
const BUILTIN_COLOURS = {
  Food:      '#FF6384',   // red-pink
  Transport: '#36A2EB',   // blue
  Fun:       '#FFCE56',   // yellow
};

const PALETTE = [
  '#52b788', '#c77dff', '#f4a261', '#8ecae6', '#a8dadc',
  '#e76f51', '#2a9d8f', '#ff6b6b', '#ffd166', '#4cc9f0',
];

/** Returns a fixed colour for built-ins, or a deterministic palette pick for custom ones. */
function categoryColour(name) {
  if (BUILTIN_COLOURS[name]) return BUILTIN_COLOURS[name];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

// ── Render ────────────────────────────────────────────────────────────────────

export function renderList() {
  const list = document.getElementById('transaction-list');
  if (!list) return;

  const sorted = sortedTransactions();

  if (sorted.length === 0) {
    list.innerHTML = '<li class="list-empty">No transactions yet. Add one above!</li>';
    return;
  }

  list.innerHTML = '';

  for (const tx of sorted) {
    const li = document.createElement('li');
    li.setAttribute('data-id', tx.id);
    li.setAttribute('data-category', tx.category);

    const nameSpan = document.createElement('span');
    nameSpan.className = 'tx-name';
    nameSpan.textContent = tx.name;

    const amountSpan = document.createElement('span');
    amountSpan.className = 'tx-amount';
    amountSpan.textContent = `$${tx.amount.toFixed(2)}`;

    const categorySpan = document.createElement('span');
    categorySpan.className = 'tx-category';
    categorySpan.textContent = tx.category;
    // Apply colour for all categories (built-in rules are in CSS; this covers custom ones too)
    categorySpan.style.setProperty('--cat-colour', categoryColour(tx.category));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'tx-delete';
    deleteBtn.setAttribute('aria-label', `Delete ${tx.name}`);
    deleteBtn.textContent = '×';

    li.appendChild(nameSpan);
    li.appendChild(amountSpan);
    li.appendChild(categorySpan);
    li.appendChild(deleteBtn);

    list.appendChild(li);
  }
}

export function renderBalance() {
  const total = transactions.reduce((sum, tx) => sum + tx.amount, 0);
  const balanceEl = document.getElementById('balance');
  if (balanceEl) balanceEl.textContent = `$${total.toFixed(2)}`;
}

export function getCategoryTotals() {
  const totals = {};
  for (const cat of allCategories()) totals[cat] = 0;
  for (const tx of transactions) {
    if (totals[tx.category] === undefined) totals[tx.category] = 0;
    totals[tx.category] += tx.amount;
  }
  return totals;
}

// ── Chart ─────────────────────────────────────────────────────────────────────

let chart = null;

export function initChart() {
  if (typeof Chart === 'undefined') {
    console.warn('expense-budget-visualizer: Chart.js not loaded; chart disabled.');
    return;
  }

  const canvas = document.getElementById('spending-chart');
  if (!canvas) return;

  const cats = allCategories();
  chart = new Chart(canvas, {
    type: 'pie',
    data: {
      labels: cats,
      datasets: [{
        data: cats.map(() => 0),
        backgroundColor: cats.map(categoryColour),
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom' },
      },
    },
  });
}

export function renderChart() {
  if (!chart) return;

  const cats = allCategories();
  const totals = getCategoryTotals();

  chart.data.labels = cats;
  chart.data.datasets[0].data = cats.map(c => totals[c] ?? 0);
  chart.data.datasets[0].backgroundColor = cats.map(categoryColour);
  chart.update();
}

// ── Custom category UI ────────────────────────────────────────────────────────

/** Rebuilds the #category <select> to include all current categories. */
export function renderCategorySelect() {
  const select = document.getElementById('category');
  if (!select) return;

  const current = select.value;
  select.innerHTML = '<option value="">-- Select a category --</option>';

  for (const cat of allCategories()) {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  }

  // Restore selection if still valid
  if (allCategories().includes(current)) select.value = current;
}

/** Renders the list of custom categories with remove buttons. */
export function renderCustomCategoryList() {
  const ul = document.getElementById('custom-category-list');
  if (!ul) return;

  ul.innerHTML = '';

  if (customCategories.length === 0) {
    ul.innerHTML = '<li class="list-empty">No custom categories yet.</li>';
    return;
  }

  for (const cat of customCategories) {
    const li = document.createElement('li');
    li.className = 'custom-cat-item';

    const dot = document.createElement('span');
    dot.className = 'custom-cat-dot';
    dot.style.background = categoryColour(cat);

    const name = document.createElement('span');
    name.className = 'custom-cat-name';
    name.textContent = cat;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'custom-cat-remove';
    removeBtn.setAttribute('aria-label', `Remove ${cat} category`);
    removeBtn.textContent = '×';
    removeBtn.dataset.cat = cat;

    li.appendChild(dot);
    li.appendChild(name);
    li.appendChild(removeBtn);
    ul.appendChild(li);
  }
}

// ── Form ──────────────────────────────────────────────────────────────────────

export function resetForm() {
  const form = document.getElementById('expense-form');
  if (form) form.reset();
  ['error-name', 'error-amount', 'error-category'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

export function handleFormSubmit(event) {
  event.preventDefault();

  const errorName     = document.getElementById('error-name');
  const errorAmount   = document.getElementById('error-amount');
  const errorCategory = document.getElementById('error-category');
  if (errorName)     errorName.textContent     = '';
  if (errorAmount)   errorAmount.textContent   = '';
  if (errorCategory) errorCategory.textContent = '';

  const name     = document.getElementById('item-name')?.value  ?? '';
  const amount   = document.getElementById('amount')?.value     ?? '';
  const category = document.getElementById('category')?.value   ?? '';

  const errors = validateForm(name, amount, category);
  if (errors !== null) {
    if (errors.nameError     && errorName)     errorName.textContent     = errors.nameError;
    if (errors.amountError   && errorAmount)   errorAmount.textContent   = errors.amountError;
    if (errors.categoryError && errorCategory) errorCategory.textContent = errors.categoryError;
    return;
  }

  const newTransaction = {
    id:       crypto?.randomUUID?.() ?? Date.now().toString(),
    name:     name.trim(),
    amount:   parseFloat(amount),
    category,
  };

  transactions.push(newTransaction);
  persist();
  renderList();
  renderBalance();
  renderChart();
  resetForm();
}

// ── Delete ────────────────────────────────────────────────────────────────────

export function handleDelete(event) {
  const btn = event.target.closest('.tx-delete');
  if (!btn) return;

  const li = btn.closest('li[data-id]');
  if (!li) return;

  const id = li.dataset.id;
  const idx = transactions.findIndex(tx => tx.id === id);
  if (idx === -1) return;

  transactions.splice(idx, 1);
  persist();
  renderList();
  renderBalance();
  renderChart();
}

// ── Custom category add/remove ────────────────────────────────────────────────

function handleAddCategory() {
  const input = document.getElementById('new-category-name');
  const errorEl = document.getElementById('error-new-category');
  if (!input) return;

  const error = addCustomCategory(input.value);
  if (error) {
    if (errorEl) errorEl.textContent = error;
    return;
  }

  if (errorEl) errorEl.textContent = '';
  input.value = '';
  renderCategorySelect();
  renderCustomCategoryList();
  renderChart();
}

function handleRemoveCategory(event) {
  const btn = event.target.closest('.custom-cat-remove');
  if (!btn) return;

  const cat = btn.dataset.cat;
  removeCustomCategory(cat);
  renderCategorySelect();
  renderCustomCategoryList();
  renderChart();
}

// ── Dark / Light mode ─────────────────────────────────────────────────────────

function loadTheme() {
  return localStorage.getItem('expense_theme') ?? 'light';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('expense_theme', theme);
}

function handleThemeToggle() {
  const current = document.documentElement.getAttribute('data-theme') ?? 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  // Theme
  applyTheme(loadTheme());
  document.getElementById('theme-toggle')?.addEventListener('click', handleThemeToggle);

  // Expense form
  document.getElementById('expense-form')?.addEventListener('submit', handleFormSubmit);

  // Transaction list (delegated delete)
  document.getElementById('transaction-list')?.addEventListener('click', handleDelete);

  // Sort
  document.getElementById('sort-select')?.addEventListener('change', renderList);

  // Custom categories
  document.getElementById('add-category-btn')?.addEventListener('click', handleAddCategory);
  document.getElementById('new-category-name')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); handleAddCategory(); }
  });
  document.getElementById('custom-category-list')?.addEventListener('click', handleRemoveCategory);

  // Initial render
  renderCategorySelect();
  renderCustomCategoryList();
  initChart();
  renderList();
  renderBalance();
  renderChart();
});
