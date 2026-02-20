# Inventory Management System

Single-file React 18 + Tailwind CSS app. All state in memory (no backend, no localStorage).

## Run

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (e.g. http://localhost:5173).

## Features

- **Inventory**: Add, edit, delete items (name, SKU, category, quantity, unit, price, supplier, description, image URL). Form validation and delete confirmation.
- **Status**: In Stock, Low Stock, Ordered, Discontinued with one-click cycle or dropdown. Auto-suggest Low Stock when quantity &lt; 10.
- **Search & filter**: By name/SKU/category/supplier; by status, category, price range; sort by name/quantity/price. Real-time result count.
- **Roles**: Admin (full), Manager (add/edit), Viewer (read-only). Login page with demo accounts; Logout in navbar; permission-denied toasts.
- **Dashboard**: Total items, total value, low stock count, ordered count; bar chart of items per category (CSS-only).
- **Activity log**: Last 10 actions with user avatar and timestamp.
- **Bulk actions**: Multi-select, bulk delete (Admin), bulk status change, export selected as CSV.
- **Low stock alerts**: Bell icon with count; dropdown list and “Mark as Ordered” per item.
- **Categories**: Default list; Admin can add custom categories; colored tags.
- **UI**: Light/dark mode (default: light/white theme), sidebar (Dashboard, Inventory, Activity Log, Settings), toasts, modals, empty states, responsive layout.

## Demo accounts (login)

| Name    | Username | Password   | Role   |
|---------|----------|------------|--------|
| Alice   | alice    | admin123   | Admin  |
| Bob     | bob      | manager123 | Manager|
| Charlie | charlie  | viewer123  | Viewer |
| Diana   | diana    | manager123 | Manager|
| Eve     | eve      | viewer123  | Viewer |

Sign in on the login page; use **Logout** in the navbar to return to the login screen.
