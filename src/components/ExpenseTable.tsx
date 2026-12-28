import { memo, useDeferredValue, useMemo, useState } from 'react'
import { useVirtualRows } from '../hooks/useVirtualRows.ts'
import {
  buildSearchIndex,
  getColumns,
  searchExpenses,
  sortExpenses,
  type Column,
  type Sort,
} from '../lib/table.ts'
import type { CustomField, Expense } from '../types.ts'

/** Must match --row-height in index.css. */
const ROW_HEIGHT = 44
const ACTIONS_WIDTH = 48

interface Props {
  expenses: Expense[]
  fields: CustomField[]
  /** Samples need at least one person to pay for them. */
  canLoadSamples: boolean
  onLoadSamples: () => void
  onClear: () => void
  onDelete: (expense: Expense) => void
}

export function ExpenseTable(props: Props) {
  const { expenses, fields, canLoadSamples, onLoadSamples, onClear, onDelete } = props
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort | null>(null)
  // Typing stays instant: React updates the input first and filters just after.
  const deferredQuery = useDeferredValue(query)

  const columns = useMemo(() => getColumns(fields), [fields])
  const index = useMemo(() => buildSearchIndex(expenses, columns), [expenses, columns])
  const rows = useMemo(
    () => sortExpenses(searchExpenses(expenses, index, deferredQuery), columns, sort),
    [expenses, index, deferredQuery, columns, sort],
  )

  const { start, end, scrollRef, onScroll, scrollToTop } = useVirtualRows(rows.length, ROW_HEIGHT)
  const totalWidth = columns.reduce((total, { width }) => total + width, ACTIONS_WIDTH)

  function handleSort(columnId: string) {
    setSort(nextSort(sort, columnId))
    scrollToTop()
  }

  return (
    <section className="card table-card" aria-labelledby="table-title">
      <div className="toolbar">
        <h2 id="table-title">
          Expenses
          <small aria-live="polite">
            {rows.length === expenses.length
              ? expenses.length.toLocaleString('en-IN')
              : `${rows.length.toLocaleString('en-IN')} of ${expenses.length.toLocaleString('en-IN')}`}
          </small>
        </h2>
        <input
          type="search"
          aria-label="Search expenses"
          placeholder="Search any column"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            scrollToTop()
          }}
        />
        <button type="button" onClick={onLoadSamples} disabled={!canLoadSamples}>
          Load 10,000 samples
        </button>
        <button type="button" className="danger" onClick={onClear} disabled={expenses.length === 0}>
          Clear all data
        </button>
      </div>

      <div
        className="table-scroll"
        ref={scrollRef}
        onScroll={onScroll}
        tabIndex={0}
        role="region"
        aria-labelledby="table-title"
      >
        <table style={{ minWidth: totalWidth }} aria-rowcount={rows.length + 1}>
          <colgroup>
            {columns.map(({ id, width }) => (
              <col key={id} style={{ width }} />
            ))}
            <col style={{ width: ACTIONS_WIDTH }} />
          </colgroup>
          <thead>
            <tr>
              {columns.map((column) => (
                <HeaderCell
                  key={column.id}
                  column={column}
                  direction={sort?.columnId === column.id ? sort.direction : null}
                  onSort={() => handleSort(column.id)}
                />
              ))}
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {/* Empty rows stand in for everything off screen, so the scrollbar has the right size. */}
            <Spacer rowCount={start} />
            {rows.slice(start, end).map((expense, i) => (
              <Row
                key={expense.id}
                expense={expense}
                columns={columns}
                rowIndex={start + i + 2}
                onDelete={onDelete}
              />
            ))}
            <Spacer rowCount={rows.length - end} />
          </tbody>
        </table>

        {rows.length === 0 && (
          <p className="empty">
            {expenses.length === 0
              ? 'No expenses yet. Add one with the form, or load the samples.'
              : `Nothing matches "${deferredQuery}".`}
          </p>
        )}
      </div>
    </section>
  )
}

/** Clicking a header goes ascending, then descending, then back to newest first. */
function nextSort(sort: Sort | null, columnId: string): Sort | null {
  if (sort?.columnId !== columnId) return { columnId, direction: 'asc' }
  return sort.direction === 'asc' ? { columnId, direction: 'desc' } : null
}

interface HeaderCellProps {
  column: Column
  direction: Sort['direction'] | null
  onSort: () => void
}

function HeaderCell({ column, direction, onSort }: HeaderCellProps) {
  const ariaSort = direction && (direction === 'asc' ? 'ascending' : 'descending')
  return (
    <th className={column.numeric ? 'numeric' : undefined} aria-sort={ariaSort ?? undefined}>
      <button type="button" onClick={onSort} title={`Sort by ${column.label}`}>
        <span className="ellipsis">{column.label}</span>
        {direction && <span aria-hidden="true">{direction === 'asc' ? '↑' : '↓'}</span>}
      </button>
    </th>
  )
}

function Spacer({ rowCount }: { rowCount: number }) {
  return rowCount > 0 ? <tr aria-hidden="true" style={{ height: rowCount * ROW_HEIGHT }} /> : null
}

interface RowProps {
  expense: Expense
  columns: Column[]
  rowIndex: number
  onDelete: (expense: Expense) => void
}

/** Memoised: while scrolling, rows that stay on screen are not rendered again. */
const Row = memo(function Row({ expense, columns, rowIndex, onDelete }: RowProps) {
  return (
    <tr className="row" aria-rowindex={rowIndex}>
      {columns.map((column) => {
        const text = column.text(expense)
        return (
          <td key={column.id} className={column.numeric ? 'numeric' : undefined} title={text}>
            {text}
          </td>
        )
      })}
      <td>
        <button
          type="button"
          className="icon danger"
          aria-label={`Delete ${expense.title}`}
          onClick={() => onDelete(expense)}
        >
          ×
        </button>
      </td>
    </tr>
  )
})
