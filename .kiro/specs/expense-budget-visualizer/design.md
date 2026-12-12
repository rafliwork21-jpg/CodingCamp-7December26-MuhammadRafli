# Design Document

## Overview

The Expense & Budget Visualizer is a zero-dependency, client-side single-page web application. It runs entirely in the browser as three plain files (`index.html`, `css/style.css`, `js/app.js`) with no build step, no framework, and no server. All transaction data is serialised as JSON and stored in `localStorage` so it survives page reloads.

The application presents four primary UI surfaces:

- **Input Form** — collects item name, amount, and category for a new transaction.
- **Balance Display** — shows the running total of all transaction amounts.
- **Transaction List** — scrollable history of every recorded transaction with per-row deletion.
- **Pie Chart** — visual breakdown of spending by category, rendered via Chart.js from a CDN.

Every user action (add, delete) triggers a synchronous update cycle that recalculates the balance, re-renders the transaction list, redraws the chart, and flushes the new state to `localStorage`, all within a single call stack. Because all data lives in memory as a plain JavaScript array, these operations complete well within the 100 ms responsiveness budget.

---

## Architecture

The application follows a **unidirectional data-flow** pattern inside a single JS module (`app.js`):

```
User Action
    │
    ▼
Event Handler  (adds or removes from in-memory array)
    │
    ▼
State Mutation  (transactions[])
    │
    ├──► persist()       → localStorage.setItem(...)
    ├──► renderList()    → DOM update: Transaction_List
    ├──► renderBalance() → DOM update: Balance display
    └──► renderChart()   → Chart.js redraw
```

There is no virtual DOM, no reactive framework, and no asynchronous I/O. Every render function reads directly from the single source of truth — the in-memory `transactions` array — and writes directly to the DOM.

### Mermaid Diagram

```mermaid
flowchart TD
    A([User submits form / clicks delete]) --> B[Event Handler]
    B --> C{Action type}
    C -- add --> D[Validate input]
    D -- valid --> E[Push new Transaction to array]
    D -- invalid --> F[Show inline error, stop]
    C -- delete --> G[Splice Transaction from array]
    E --> H[persist to localStorage]
    G --> H
    H --> I[renderList]
    H --> J[renderBalance]
    H --> K[renderChart]
```

### File Structure

```
index.html          ← single HTML entry point; loads Chart.js CDN, style.css, app.js
css/
  style.css         ← all styles, including responsive breakpoints
js/
  app.js            ← all application logic (state, validation, rendering, persistence)
```

No other files are required or permitted (Requirement 7).

---

## Components and Interfaces

### 1. Input Form (`#expense-form`)

HTML fields:
- `#item-name` — `<input type="text">` for the item name.
- `#amount` — `<input type="number" min="0.01" step="any">` for the amount.
- `#category` — `<select>` with options `Food`, `Transport`, `Fun`.
- `#submit-btn` — `<button type="submit">` to submit the form.
- `#error-name`, `#error-amount`, `#error-category` — inline `<span>` elements for per-field validation messages.

JS interface:
```js
// Called on form 'submit' event
function handleFormSubmit(event) { ... }

// Validates form fields; returns null on success or an error object
function validateForm(name, amount, category) { ... }

// Clears all fields and error spans after a successful submission
function resetForm() { ... }
```

### 2. Transaction List (`#transaction-list`)

A `<ul>` element. Each transaction renders as a `<li>` with a `data-id` attribute holding the transaction's unique ID.

```html
<li data-id="uuid">
  <span class="tx-name">Coffee</span>
  <span class="tx-amount">$4.50</span>
  <span class="tx-category">Food</span>
  <button class="tx-delete" aria-label="Delete transaction">×</button>
</li>
```

JS interface:
```js
// Clears and re-renders the entire list from the transactions array
function renderList() { ... }

// Event-delegated handler on #transaction-list for delete button clicks
function handleDelete(event) { ... }
```

### 3. Balance Display (`#balance`)

A single `<span>` or `<p>` element inside a header area.

JS interface:
```js
// Sums all transaction amounts and writes the formatted value to #balance
function renderBalance() { ... }
```

### 4. Chart (`#spending-chart`)

A `<canvas id="spending-chart">` element. A single `Chart` instance is created on page load and updated (not recreated) on every state change.

JS interface:
```js
// Initialises the Chart.js pie chart instance; called once on DOMContentLoaded
function initChart() { ... }

// Aggregates amounts by category and updates the existing chart instance
function renderChart() { ... }
```

### 5. Persistence (`localStorage`)

JS interface:
```js
// Serialises the transactions array to JSON and writes to localStorage
function persist() { ... }

// Reads and deserialises the transactions array from localStorage; returns [] on miss
function loadFromStorage() { ... }
```

### 6. Validator

A pure function with no side effects on the DOM. Called by `handleFormSubmit`.

```js
/**
 * @param {string} name
 * @param {string} amount  - raw string from input field
 * @param {string} category
 * @returns {{ nameError?: string, amountError?: string, categoryError?: string } | null}
 *   null means valid; an object means one or more fields failed.
 */
function validateForm(name, amount, category) { ... }
```

---

## Data Models

### Transaction Object

```js
/**
 * @typedef {Object} Transaction
 * @property {string}  id        - UUID (crypto.randomUUID() or Date.now().toString())
 * @property {string}  name      - item name (non-empty string)
 * @property {number}  amount    - positive number (stored as a JS number, not a string)
 * @property {'Food'|'Transport'|'Fun'} category
 */
```

### In-Memory State

```js
/** @type {Transaction[]} */
let transactions = [];
```

This is the single source of truth. All render functions derive their output from this array.

### localStorage Schema

Key: `"expense_transactions"`

Value: a JSON-serialised array of Transaction objects.

```json
[
  { "id": "1700000000000", "name": "Coffee", "amount": 4.5,  "category": "Food" },
  { "id": "1700000001000", "name": "Bus",    "amount": 2.0,  "category": "Transport" },
  { "id": "1700000002000", "name": "Movie",  "amount": 12.0, "category": "Fun" }
]
```

Constraints enforced before writing:
- `name` must be a non-empty string (trimmed).
- `amount` must be a finite positive number.
- `category` must be one of `"Food"`, `"Transport"`, `"Fun"`.

### Chart.js Data Shape

The chart is updated by aggregating the `transactions` array into a per-category sum:

```js
function getCategoryTotals() {
  const totals = { Food: 0, Transport: 0, Fun: 0 };
  for (const tx of transactions) totals[tx.category] += tx.amount;
  return totals; // { Food: 6.5, Transport: 2.0, Fun: 12.0 }
}
```

The Chart.js config passed to `initChart`:

```js
{
  type: 'pie',
  data: {
    labels: ['Food', 'Transport', 'Fun'],
    datasets: [{
      data: [0, 0, 0],
      backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56']
    }]
  },
  options: {
    responsive: true,
    plugins: {
      legend: { position: 'bottom' }
    }
  }
}
```

`renderChart()` mutates `chart.data.datasets[0].data` in place and calls `chart.update()`.

---


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid transaction addition is reflected in state and storage

*For any* valid transaction (non-empty name, positive finite amount, valid category), adding it to a transactions array of any initial length should: (a) increase the array length by exactly 1, (b) result in the new entry being present with matching `name`, `amount`, and `category` fields, and (c) cause `localStorage["expense_transactions"]` to deserialise to an array containing that entry.

**Validates: Requirements 1.2, 2.3, 5.1**

---

### Property 2: Empty-field submissions are always rejected

*For any* form submission where at least one field (name, amount, or category) is empty or composed entirely of whitespace, `validateForm` should return a non-null error object, and the transactions array should remain unchanged.

**Validates: Requirements 1.3**

---

### Property 3: Non-positive amounts are always rejected

*For any* amount value that is not a finite positive number (zero, negative, `NaN`, non-numeric string), `validateForm` should return an error object containing an `amountError` field, and the transactions array should remain unchanged.

**Validates: Requirements 1.4**

---

### Property 4: Transaction row rendering completeness

*For any* non-empty transactions array, `renderList` should produce one `<li>` element per transaction, and each element should contain the transaction's name, formatted amount, category label, and a delete button with a `data-id` attribute matching the transaction's `id`.

**Validates: Requirements 2.1, 2.4**

---

### Property 5: Deletion removes exactly the targeted transaction

*For any* transactions array of length ≥ 1 and any transaction in that array, after deleting that transaction: (a) the array length decreases by exactly 1, (b) no remaining entry has the deleted transaction's `id`, and (c) `localStorage["expense_transactions"]` deserialises to an array that also does not contain that `id`.

**Validates: Requirements 2.5, 5.2**

---

### Property 6: Balance equals sum of all transaction amounts

*For any* transactions array (including the empty array), `renderBalance` should display a value numerically equal to the sum of all `amount` fields (and 0 for an empty array). This holds after any add or delete mutation.

**Validates: Requirements 3.2, 3.3, 3.4**

---

### Property 7: Category totals reflect only categories with transactions

*For any* transactions array, `getCategoryTotals` should return a positive value for a category if and only if at least one transaction in the array has that category; all other categories should have a value of 0.

**Validates: Requirements 4.1**

---

### Property 8: Serialisation round-trip preserves transaction data

*For any* valid transactions array, serialising then deserialising then serialising again should produce an identical JSON string — that is, `JSON.stringify(JSON.parse(JSON.stringify(arr)))` equals `JSON.stringify(arr)`. Equivalently, `loadFromStorage` called after `persist(arr)` should return an array deep-equal to `arr`.

**Validates: Requirements 5.3, 5.4**

---

## Error Handling

### Validation Errors (Input Form)

`validateForm` returns an error descriptor object instead of throwing. The caller (`handleFormSubmit`) maps the descriptor fields to per-field `<span>` elements that display inline messages next to the offending field. No alert dialogs or console errors are shown to the user.

| Condition | Field | Message shown |
|---|---|---|
| Name is empty / whitespace | `#error-name` | "Please enter an item name." |
| Amount is empty | `#error-amount` | "Please enter an amount." |
| Amount ≤ 0 or non-numeric | `#error-amount` | "Amount must be a positive number." |
| Category not selected | `#error-category` | "Please select a category." |

Error spans are cleared (`textContent = ''`) at the start of every submit handler call so stale messages do not persist.

### localStorage Errors

`loadFromStorage` wraps `JSON.parse` in a `try/catch`. If parsing fails (corrupt data), it logs a warning to the console and returns an empty array, allowing the app to start in a clean state rather than crashing.

```js
function loadFromStorage() {
  try {
    return JSON.parse(localStorage.getItem('expense_transactions')) ?? [];
  } catch {
    console.warn('expense-budget-visualizer: failed to parse localStorage; starting fresh.');
    return [];
  }
}
```

### Chart.js Availability

If `Chart` is not defined (CDN load failure), `initChart` logs a warning and returns without throwing, allowing the rest of the app (form, list, balance) to function without the chart.

```js
function initChart() {
  if (typeof Chart === 'undefined') {
    console.warn('expense-budget-visualizer: Chart.js not loaded; chart disabled.');
    return;
  }
  // ... initialise chart
}
```

---

## Testing Strategy

### Approach

The testing strategy uses a **dual-layer** approach: property-based tests for universal logical invariants (the Correctness Properties above), and example-based unit tests for specific scenarios, edge cases, and integration points.

Property-based testing is appropriate here because the core logic (`validateForm`, `getCategoryTotals`, `persist`/`loadFromStorage`, `renderBalance`) consists of pure or near-pure functions whose correctness must hold across a wide input space. The serialisation round-trip (Property 8) is the canonical case. Input variation is cheap (all in-memory), making 100+ iterations cost-effective.

**PBT Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript, well-maintained, works without a build step in Node test runners like Vitest or Jest).

### Property-Based Tests

Each property maps to a single fast-check test with a minimum of 100 iterations. Comments reference the design property by number.

```js
// Feature: expense-budget-visualizer, Property 8: Serialisation round-trip preserves transaction data
test('serialisation round-trip', () => {
  fc.assert(
    fc.property(fc.array(validTransactionArbitrary()), (arr) => {
      const serialised = JSON.stringify(arr);
      const roundTripped = JSON.stringify(JSON.parse(serialised));
      expect(roundTripped).toBe(serialised);
    }),
    { numRuns: 100 }
  );
});
```

| Property | Test focus |
|---|---|
| Property 1 | Random valid transactions added to array of random initial size |
| Property 2 | Generated submissions with at least one empty/whitespace field |
| Property 3 | Generated invalid amounts (0, negatives, NaN, random strings) |
| Property 4 | Random transactions rendered via renderList; DOM checked per row |
| Property 5 | Random non-empty arrays; random index chosen for deletion |
| Property 6 | Random arrays after add/delete; balance checked against `arr.reduce` |
| Property 7 | Random transactions; category presence compared to totals keys > 0 |
| Property 8 | Random valid transaction arrays; round-trip JSON equality |

### Unit Tests (Example-Based)

- **Form UI structure** (Req 1.1): Verify presence of `#item-name`, `#amount`, `#category` with correct option values.
- **Balance zero state** (Req 3.4): `transactions = []` → balance displays `0`.
- **Chart empty state** (Req 4.4): `transactions = []` → `getCategoryTotals` returns all-zero object; chart renders without error.
- **loadFromStorage on missing key** (Req 5.3 edge): No localStorage key → returns `[]`.
- **loadFromStorage on corrupt JSON** (error handling): Invalid JSON in key → returns `[]`, logs warning.
- **Chart.js unavailable** (error handling): `Chart` undefined → `initChart` returns without throwing.
- **Page load restore** (Req 2.6): Pre-populate localStorage, reload simulation → list renders all stored transactions.

### Non-Automated Checks

The following are verified manually or via CSS inspection:

- **Responsiveness** (Req 6.1–6.4): Visual check at 320 px, 768 px, and 1920 px viewport widths; CSS review for fluid units.
- **Performance** (Req 8.1–8.2): Browser DevTools Performance panel; add/delete cycles measured at < 100 ms total.
- **Chart.js CDN** (Req 4.5): Confirm `<script>` tag in `index.html` references the official Chart.js CDN URL.
- **Cross-browser** (Req 7.4): Manual smoke test in Chrome, Firefox, Edge, Safari.
- **Load time** (Req 7.5): Lighthouse audit confirming interactive < 3 s on simulated broadband.
