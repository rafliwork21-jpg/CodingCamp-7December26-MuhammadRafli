# Requirements Document

## Introduction

The Expense & Budget Visualizer is a mobile-friendly, client-side web application that helps users track daily spending. It presents a running total balance, a scrollable transaction history, and a pie chart of spending by category. The entire application runs as a single HTML page using HTML, CSS, and Vanilla JavaScript, with all data persisted in the browser's Local Storage. No backend server or build tooling is required.

## Glossary

- **System**: The Expense & Budget Visualizer web application.
- **Transaction**: A single spending record consisting of an item name, a monetary amount, and a category.
- **Category**: One of three spending labels — Food, Transport, or Fun — assigned to a Transaction.
- **Balance**: The running total of all Transaction amounts currently stored.
- **Transaction_List**: The scrollable UI component that displays all stored Transactions.
- **Input_Form**: The UI component that collects item name, amount, and category for a new Transaction.
- **Chart**: The pie chart UI component that visualises spending distribution by Category.
- **Local_Storage**: The browser's Web Storage API used for client-side data persistence.
- **Validator**: The logic component that checks whether all Input_Form fields are filled and the amount is a valid positive number before submission.

---

## Requirements

### Requirement 1: Input Form

**User Story:** As a user, I want to fill in an item name, amount, and category and submit the form, so that I can record a new spending transaction quickly.

#### Acceptance Criteria

1. THE Input_Form SHALL provide a text field for the item name, a numeric field for the amount, and a dropdown selector containing the options Food, Transport, and Fun.
2. WHEN the user submits the Input_Form with all fields filled and a valid positive numeric amount, THE App SHALL add the Transaction to the Transaction_List and persist it to Local_Storage.
3. IF the user submits the Input_Form with any field empty, THEN THE Validator SHALL display an inline error message indicating which field is missing and SHALL prevent the Transaction from being added.
4. IF the user submits the Input_Form with an amount that is not a positive number, THEN THE Validator SHALL display an inline error message on the amount field and SHALL prevent the Transaction from being added.
5. WHEN a Transaction is successfully added, THE Input_Form SHALL clear all fields and return to its default state.

---

### Requirement 2: Transaction List

**User Story:** As a user, I want to see all my recorded transactions in a scrollable list, so that I can review and manage my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display each Transaction as a row containing the item name, amount, and category.
2. THE Transaction_List SHALL be scrollable when the number of Transactions exceeds the visible area.
3. WHEN a new Transaction is added, THE Transaction_List SHALL append the Transaction to the list without requiring a page reload.
4. THE Transaction_List SHALL provide a delete control on each Transaction row.
5. WHEN the user activates the delete control on a Transaction row, THE App SHALL remove that Transaction from the Transaction_List and from Local_Storage.
6. WHEN Local_Storage contains previously saved Transactions on page load, THE Transaction_List SHALL restore and display all saved Transactions.

---

### Requirement 3: Total Balance

**User Story:** As a user, I want to see my total spending balance at the top of the page, so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE App SHALL display the Balance at the top of the page at all times.
2. WHEN a Transaction is added, THE App SHALL recalculate and update the Balance display immediately without requiring a page reload.
3. WHEN a Transaction is deleted, THE App SHALL recalculate and update the Balance display immediately without requiring a page reload.
4. WHEN no Transactions are stored, THE App SHALL display a Balance of 0.

---

### Requirement 4: Visual Chart

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand at a glance where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL display a pie chart showing the proportional spending for each Category that has at least one Transaction.
2. WHEN a Transaction is added, THE Chart SHALL update to reflect the new spending distribution without requiring a page reload.
3. WHEN a Transaction is deleted, THE Chart SHALL update to reflect the revised spending distribution without requiring a page reload.
4. WHEN no Transactions are stored, THE Chart SHALL display an empty or placeholder state that communicates no data is available.
5. THE App SHALL render the Chart using Chart.js loaded from a CDN, requiring no local installation.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my transactions to be saved between browser sessions, so that I do not lose my spending history when I close and reopen the page.

#### Acceptance Criteria

1. WHEN a Transaction is added, THE App SHALL write the full Transaction_List to Local_Storage as a serialised JSON string.
2. WHEN a Transaction is deleted, THE App SHALL write the updated Transaction_List to Local_Storage as a serialised JSON string.
3. WHEN the App loads, THE App SHALL read the Transaction_List from Local_Storage and deserialise it into the in-memory Transaction collection.
4. FOR ALL valid Transaction collections, serialising then deserialising then serialising the collection SHALL produce an identical JSON string (round-trip property).

---

### Requirement 6: Responsive Layout

**User Story:** As a user, I want the app to work on both desktop and mobile screens, so that I can track spending from any device.

#### Acceptance Criteria

1. THE App SHALL render all primary components — Input_Form, Balance, Transaction_List, and Chart — in a readable and usable layout on viewport widths from 320 px to 1920 px.
2. WHILE the viewport width is below 768 px, THE App SHALL stack the Input_Form, Balance, Transaction_List, and Chart vertically in a single column.
3. WHILE the viewport width is 768 px or above, THE App SHALL arrange the components in a multi-column layout.
4. THE App SHALL use relative or fluid units (%, rem, vw) so that text and controls scale appropriately across screen sizes.

---

### Requirement 7: Technology and File Structure

**User Story:** As a developer, I want the codebase to follow strict file structure and technology constraints, so that the project remains simple, maintainable, and free of external build tooling.

#### Acceptance Criteria

1. THE App SHALL be implemented using HTML for structure, CSS for styling, and Vanilla JavaScript without any JavaScript framework or transpiler.
2. THE App SHALL contain exactly one CSS file located at `css/style.css`.
3. THE App SHALL contain exactly one JavaScript file located at `js/app.js`.
4. THE App SHALL function correctly in the latest stable releases of Chrome, Firefox, Edge, and Safari without any polyfills or transpilation.
5. THE App SHALL load and become interactive in under 3 seconds on a standard broadband connection.

---

### Requirement 8: Performance and UI Responsiveness

**User Story:** As a user, I want the app to respond immediately to my actions, so that I can record transactions without frustrating delays.

#### Acceptance Criteria

1. WHEN a Transaction is added or deleted, THE App SHALL update the Balance, Transaction_List, and Chart within 100 ms of the user action completing.
2. THE App SHALL not block the browser's main thread for more than 50 ms during any single user interaction.
