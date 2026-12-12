# Implementation Plan: Expense & Budget Visualizer

## Overview

Build a zero-dependency, client-side single-page web application using plain HTML, CSS, and Vanilla JavaScript. All logic lives in three files (`index.html`, `css/style.css`, `js/app.js`). The implementation follows the unidirectional data-flow pattern described in the design: every user action mutates the in-memory `transactions` array, then synchronously persists and re-renders all UI surfaces. Property-based tests (via fast-check with Vitest) verify the eight correctness properties from the design.

## Tasks

- [x] 1. Set up project structure and test scaffolding
  - Create `index.html`, `css/style.css`, and `js/app.js` with empty/skeleton content
  - Create `package.json` with Vitest and fast-check as dev dependencies
  - Create `vitest.config.js` (or `vitest.config.ts`) configured for a jsdom environment
  - Create `tests/app.test.js` as the single test file
  - Confirm that `npx vitest --run` exits cleanly with no test failures (zero tests = zero failures)
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 2. Build the HTML skeleton and CSS base styles
  - [x] 2.1 Author `index.html` with all required elements
    - `<head>` with Chart.js CDN `<script>` tag, link to `css/style.css`, and deferred `js/app.js`
    - `#expense-form` containing `#item-name`, `#amount`, `#category` (options: Food, Transport, Fun), `#submit-btn`
    - Inline error `<span>` elements: `#error-name`, `#error-amount`, `#error-category`
    - `#balance` element in a header area
    - `<ul id="transaction-list">`
    - `<canvas id="spending-chart">`
    - _Requirements: 1.1, 4.5, 7.1_
  - [x] 2.2 Write base styles in `css/style.css`
    - Use relative/fluid units (%, rem, vw) throughout
    - Single-column stacked layout as default (mobile-first)
    - Add `@media (min-width: 768px)` block for multi-column layout
    - Style `#transaction-list` with `overflow-y: auto` and a fixed max-height so it scrolls
    - _Requirements: 2.2, 6.1, 6.2, 6.3, 6.4, 7.2_

- [x] 3. Implement core state and persistence functions in `js/app.js`
  - [x] 3.1 Implement `loadFromStorage` and `persist`
    - `loadFromStorage`: reads `localStorage["expense_transactions"]`, parses JSON with `try/catch`, returns `[]` on miss or parse error, logs warning on parse error
    - `persist`: serialises the in-memory `transactions` array to JSON and writes to `localStorage["expense_transactions"]`
    - Initialise `let transactions = loadFromStorage()` at module scope
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [ ]* 3.2 Write property test for serialisation round-trip (Property 8)
    - **Property 8: Serialisation round-trip preserves transaction data**
    - **Validates: Requirements 5.3, 5.4**
    - Use `fc.array(validTransactionArbitrary())` to generate random arrays; assert `JSON.stringify(JSON.parse(JSON.stringify(arr))) === JSON.stringify(arr)` and that `loadFromStorage` after `persist` returns a deep-equal array
    - Min 100 runs

- [x] 4. Implement `validateForm` and input-form event handler
  - [x] 4.1 Implement the `validateForm` pure function
    - Returns `null` when name (trimmed, non-empty), amount (finite positive number), and category (Food/Transport/Fun) are all valid
    - Returns an error descriptor object `{ nameError?, amountError?, categoryError? }` otherwise
    - _Requirements: 1.3, 1.4_
  - [ ]* 4.2 Write property test for empty-field rejection (Property 2)
    - **Property 2: Empty-field submissions are always rejected**
    - **Validates: Requirements 1.3**
    - Generate submissions with at least one empty/whitespace field; assert `validateForm` returns non-null and `transactions` length is unchanged
    - Min 100 runs
  - [ ]* 4.3 Write property test for non-positive amount rejection (Property 3)
    - **Property 3: Non-positive amounts are always rejected**
    - **Validates: Requirements 1.4**
    - Generate invalid amounts (0, negatives, NaN, non-numeric strings); assert `validateForm` returns an object with `amountError` and `transactions` is unchanged
    - Min 100 runs
  - [x] 4.4 Implement `handleFormSubmit` and `resetForm`
    - On submit: clear all error spans, call `validateForm`, display per-field errors on failure, or push a new Transaction (with `crypto.randomUUID()` or `Date.now().toString()` as `id`) on success
    - On success: call `persist`, `renderList`, `renderBalance`, `renderChart`, then `resetForm`
    - _Requirements: 1.2, 1.3, 1.4, 1.5_
  - [ ]* 4.5 Write property test for valid transaction addition (Property 1)
    - **Property 1: Valid transaction addition is reflected in state and storage**
    - **Validates: Requirements 1.2, 2.3, 5.1**
    - Generate a valid transaction and a random initial array; assert array length increases by 1, new entry fields match, and `localStorage` deserialises to include that entry
    - Min 100 runs

- [x] 5. Implement `renderList` and delete handler
  - [x] 5.1 Implement `renderList`
    - Clears `#transaction-list` innerHTML, then appends one `<li data-id="...">` per transaction containing `.tx-name`, `.tx-amount`, `.tx-category`, and a `.tx-delete` button with `aria-label="Delete transaction"`
    - _Requirements: 2.1, 2.3, 2.4_
  - [ ]* 5.2 Write property test for transaction row rendering completeness (Property 4)
    - **Property 4: Transaction row rendering completeness**
    - **Validates: Requirements 2.1, 2.4**
    - Generate random non-empty transaction arrays; assert `renderList` produces exactly one `<li>` per transaction, each with matching name, formatted amount, category, and a delete button whose `data-id` equals the transaction's `id`
    - Min 100 runs
  - [x] 5.3 Implement `handleDelete` (event-delegated on `#transaction-list`)
    - Identify clicked `.tx-delete` button, read its parent `li[data-id]`, splice that id from `transactions`, then call `persist`, `renderList`, `renderBalance`, `renderChart`
    - _Requirements: 2.5_
  - [ ]* 5.4 Write property test for deletion correctness (Property 5)
    - **Property 5: Deletion removes exactly the targeted transaction**
    - **Validates: Requirements 2.5, 5.2**
    - Generate random non-empty arrays and pick a random index to delete; assert array length decreases by 1, deleted `id` is absent, and `localStorage` also no longer contains that `id`
    - Min 100 runs

- [x] 6. Implement `renderBalance`
  - [x] 6.1 Implement `renderBalance`
    - Sums `transactions` array `amount` fields (returns 0 for empty array) and writes the formatted value to `#balance`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_
  - [ ]* 6.2 Write property test for balance correctness (Property 6)
    - **Property 6: Balance equals sum of all transaction amounts**
    - **Validates: Requirements 3.2, 3.3, 3.4**
    - Generate random arrays and mutations (add/delete); assert displayed balance equals `arr.reduce((s, t) => s + t.amount, 0)`
    - Min 100 runs

- [x] 7. Checkpoint — core logic complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement `getCategoryTotals`, `initChart`, and `renderChart`
  - [x] 8.1 Implement `getCategoryTotals`
    - Iterates `transactions` and accumulates per-category sums into `{ Food: 0, Transport: 0, Fun: 0 }`, returning a positive value for a category only if at least one transaction has that category
    - _Requirements: 4.1_
  - [ ]* 8.2 Write property test for category totals (Property 7)
    - **Property 7: Category totals reflect only categories with transactions**
    - **Validates: Requirements 4.1**
    - Generate random transaction arrays; assert `getCategoryTotals` returns a positive value for a category if and only if that category has at least one transaction; all others must be 0
    - Min 100 runs
  - [x] 8.3 Implement `initChart`
    - Called once on `DOMContentLoaded`; guards against `typeof Chart === 'undefined'` (logs warning and returns if CDN failed to load)
    - Creates a single `Chart` instance on `#spending-chart` with pie type, labels `['Food', 'Transport', 'Fun']`, and initial data `[0, 0, 0]`
    - _Requirements: 4.4, 4.5_
  - [x] 8.4 Implement `renderChart`
    - Calls `getCategoryTotals`, mutates `chart.data.datasets[0].data` in place, calls `chart.update()`
    - Handles the case where the chart instance is null (CDN unavailable) by no-op
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 9. Wire everything together on `DOMContentLoaded`
  - [x] 9.1 Bootstrap the application
    - Attach `submit` listener on `#expense-form` → `handleFormSubmit`
    - Attach `click` listener on `#transaction-list` → `handleDelete` (event delegation)
    - Call `initChart`, `renderList`, `renderBalance`, `renderChart` in sequence to restore persisted state on load
    - _Requirements: 2.6, 5.3_
  - [ ]* 9.2 Write unit tests for page-load restore and edge cases
    - Pre-populate `localStorage` with valid JSON; simulate DOMContentLoaded bootstrap; assert list renders all stored transactions and balance is correct
    - Test `loadFromStorage` on missing key → returns `[]`
    - Test `loadFromStorage` on corrupt JSON → returns `[]` and logs `console.warn`
    - Test `initChart` when `Chart` is undefined → returns without throwing
    - _Requirements: 2.6, 5.3_

- [ ] 10. Final checkpoint — all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical boundaries
- Property tests validate universal correctness properties using fast-check with a minimum of 100 iterations per property
- Unit tests cover specific edge cases and integration scenarios
- The three required files (`index.html`, `css/style.css`, `js/app.js`) are the only application files; no additional source files should be created
- Responsive layout (Req 6) and performance targets (Req 8) are enforced through CSS rules and the synchronous update cycle; they do not require dedicated automated tasks but are covered by the CSS authoring in task 2.2 and the data-flow wiring in task 9.1

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2", "4.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "4.4"] },
    { "id": 5, "tasks": ["4.5", "5.1"] },
    { "id": 6, "tasks": ["5.2", "5.3"] },
    { "id": 7, "tasks": ["5.4", "6.1"] },
    { "id": 8, "tasks": ["6.2"] },
    { "id": 9, "tasks": ["7"] },
    { "id": 10, "tasks": ["8.1"] },
    { "id": 11, "tasks": ["8.2", "8.3"] },
    { "id": 12, "tasks": ["8.4"] },
    { "id": 13, "tasks": ["9.1"] },
    { "id": 14, "tasks": ["9.2"] },
    { "id": 15, "tasks": ["10"] }
  ]
}
```
