import type { CustomField, Expense, SplitMethod } from '../types.ts'
import { labelOf } from './fields.ts'
import { formatMoney } from './money.ts'

/** The table, sorting and search all read from this one shape, so custom fields are just more columns. */
export interface Column {
  id: string
  label: string
  width: number
  numeric?: boolean
  /** What the cell shows. */
  text: (expense: Expense) => string
  /** What sorting compares, when that differs from the text. */
  sortValue?: (expense: Expense) => string | number
}

export interface Sort {
  columnId: string
  direction: 'asc' | 'desc'
}

export const SPLIT_LABELS: Record<SplitMethod, string> = {
  equal: 'Equally',
  percent: 'Percentage',
  exact: 'Exact',
}

const FIXED_COLUMNS: Column[] = [
  { id: 'title', label: 'Title', width: 190, text: (e) => e.title },
  {
    id: 'amount',
    label: 'Amount',
    width: 130,
    numeric: true,
    text: (e) => formatMoney(e.amount),
    sortValue: (e) => e.amount,
  },
  { id: 'payer', label: 'Paid by', width: 110, text: (e) => e.payer },
  { id: 'members', label: 'Members', width: 230, text: (e) => Object.keys(e.shares).join(', ') },
  { id: 'split', label: 'Split', width: 110, text: (e) => SPLIT_LABELS[e.splitMethod] },
]

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })

function toColumn(field: CustomField): Column {
  const raw = (expense: Expense) => expense.custom[field.id] ?? ''
  const column = { id: field.id, label: labelOf(field), width: 150, text: raw }

  if (field.type === 'number') {
    return { ...column, numeric: true, sortValue: (e) => (raw(e) ? Number(raw(e)) : '') }
  }
  if (field.type === 'date') {
    // Dates are stored as YYYY-MM-DD, which already sorts correctly as text.
    const text = (e: Expense) => (raw(e) ? dateFormat.format(new Date(`${raw(e)}T00:00`)) : '')
    return { ...column, text, sortValue: raw }
  }
  return column
}

export function getColumns(fields: CustomField[]): Column[] {
  return [...FIXED_COLUMNS, ...fields.map(toColumn)]
}

/** One lowercase string per expense, built once so each keystroke only has to scan text. */
export function buildSearchIndex(expenses: Expense[], columns: Column[]): string[] {
  return expenses.map((expense) =>
    // The plain amount is added so that "1200" finds "₹1,200.00".
    [...columns.map((column) => column.text(expense)), expense.amount / 100].join(' ').toLowerCase(),
  )
}

/** Keeps expenses that contain every word of the query, in any column. */
export function searchExpenses(expenses: Expense[], index: string[], query: string): Expense[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return expenses
  return expenses.filter((_, i) => words.every((word) => index[i].includes(word)))
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/** Sorts a copy. Empty cells stay at the bottom in both directions. */
export function sortExpenses(expenses: Expense[], columns: Column[], sort: Sort | null): Expense[] {
  const column = columns.find(({ id }) => id === sort?.columnId)
  if (!sort || !column) return expenses

  const getValue = column.sortValue ?? column.text
  const sign = sort.direction === 'asc' ? 1 : -1

  return expenses
    .map((expense) => ({ expense, value: getValue(expense) }))
    .sort((a, b) => {
      if (a.value === '' || b.value === '') return Number(a.value === '') - Number(b.value === '')
      if (typeof a.value === 'number' && typeof b.value === 'number') {
        return sign * (a.value - b.value)
      }
      return sign * collator.compare(String(a.value), String(b.value))
    })
    .map(({ expense }) => expense)
}

/** Which rows to render: the ones on screen plus a few spare above and below. */
export function getVisibleRange(
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  rowCount: number,
  spare = 10,
) {
  const onScreen = Math.ceil(viewportHeight / rowHeight)
  const lastPossibleTop = Math.max(0, rowCount - onScreen)
  const top = Math.min(Math.floor(scrollTop / rowHeight), lastPossibleTop)
  return { start: Math.max(0, top - spare), end: Math.min(rowCount, top + onScreen + spare) }
}
