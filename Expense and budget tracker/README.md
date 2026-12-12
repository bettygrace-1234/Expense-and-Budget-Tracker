# Expense & Budget Tracker

A responsive expense and budget tracker built with plain HTML, CSS and JavaScript. No frameworks, no build step.

## Features
- Add income and expenses with category, date and description
- Set a monthly budget and see a progress bar (turns amber at 80%, red when exceeded)
- Summary of income, spending and balance for the selected month
- Spending-by-category breakdown
- Search and filter transactions
- Export the month's transactions as CSV
- Light and dark theme (follows your system setting)
- Data is saved in your browser with `localStorage`; amounts are shown in INR (₹)

## Run it
Open `index.html` in any modern browser.

## Publish with GitHub Pages
1. Push this folder to a GitHub repository.
2. Go to **Settings → Pages**, choose the `main` branch and the root folder.
3. Your app will be live at `https://<your-username>.github.io/<repo-name>/`.

## Project structure
```
index.html   page structure
style.css    layout, theme and responsive styles
script.js    state, rendering, storage, CSV export
```

## Ideas to extend
- Recurring transactions
- Per-category budgets
- Charts with Chart.js
- Import from CSV
