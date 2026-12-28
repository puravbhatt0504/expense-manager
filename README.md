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

### 1. Storing money in paise

I store every amount in paise instead of rupees. JavaScript gets decimals slightly wrong
(`0.1 + 0.2` comes out as `0.30000000000000004`), and I didn't want someone still owing a fraction
of a paisa after settling up. Whole numbers don't have that problem. If three people split ₹100, one
of them pays the extra paisa: 33.34 + 33.33 + 33.33. It does mean I have to convert amounts whenever
I read them from the form or show them on screen.

### 2. Only drawing the rows you can see

I only draw the table rows you can see. All 10,000 at once would make scrolling slow, and I couldn't
use a library for it. So I made every row 44px tall, which means the scroll position tells me which
rows to show. The catch is that long text gets cut off. Hover over it and you'll see the rest.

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
