# Expense Manager

Split shared expenses, build your own expense form, and browse 10,000 rows without pagination.
React 19, TypeScript and plain CSS. React is the only runtime dependency.

**Live link:** https://puravbhatt0504.github.io/expense-manager/

![Expense Manager with 10,000 expenses loaded](docs/screenshot.png)

## Run it

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # unit tests, using Node's built-in runner (Node 24)
npm run build
```

## What it does

- **Form builder:** add, reorder (drag or arrow buttons) and delete text, number, date and dropdown
  fields. Mark them required, or show them only when another field has a certain value.
- **Splitter:** split equally, by percentage or by exact amount. Shows each person's balance and a
  settle-up list that never needs more than N - 1 payments for N people.
- **Table:** virtual scrolling, sort and search written by hand. Custom fields appear as columns.
- **Saved in localStorage:** the form setup, people and expenses you add. The 10,000 samples are
  not saved.
- **Undo** for adding or deleting an expense, deleting a field and clearing the data.

## Two decisions I made

### 1. Money is stored as whole paise, not decimal rupees

In JavaScript `0.1 + 0.2` is `0.30000000000000004`, so decimal balances slowly drift and never reach
exactly zero. Every amount here is a whole number of paise. When a split doesn't divide evenly,
shares are rounded down and the leftover paise go to whoever lost the most in rounding, so ₹100
between three people is 33.34 + 33.33 + 33.33. One function, `splitByWeights`, handles both equal and
percentage splits.

**Trade-off:** amounts must be converted when read from the form and formatted when shown.

### 2. The table only renders the rows you can see

Putting 10,000 rows on the page makes the browser slow. Since libraries weren't allowed, every row
has a fixed height of 44px, so the first visible row is just `scrollTop / 44`. Only a few dozen
rows exist at a time, and an empty row above and below keeps the scrollbar the right size.

**Trade-off:** rows can't grow, so long text is cut off with "…" and shown in full on hover.

## Where things are

```
src/
  types.ts        The shape of a field, an expense and the app state
  App.tsx         Puts the three parts together
  lib/            Plain functions with no React: money, split, settle, fields, table, samples, storage
  hooks/          useAppState (data, saving, undo) and useVirtualRows (scrolling)
  components/     What you see on screen
tests/            Unit tests for lib/
docs/             Screenshot used in this README
```
