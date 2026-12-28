import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CustomField, Expense } from '../src/types.ts'
import {
  getConditionChoices,
  getVisibleFields,
  moveField,
  removeField,
  updateField,
  validateField,
} from '../src/lib/fields.ts'
import { formatMoney, parseHundredths } from '../src/lib/money.ts'
import { createSamples } from '../src/lib/samples.ts'
import { calculateBalances, settleUp } from '../src/lib/settle.ts'
import { calculateSplit, splitByWeights } from '../src/lib/split.ts'
import {
  buildSearchIndex,
  getColumns,
  getVisibleRange,
  searchExpenses,
  sortExpenses,
} from '../src/lib/table.ts'

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)

const field = (id: string, changes: Partial<CustomField> = {}): CustomField => ({
  id,
  label: id,
  type: 'text',
  required: false,
  options: [],
  condition: null,
  ...changes,
})

const category = field('category', { type: 'dropdown', options: ['Food', 'Travel'] })
const hotel = field('hotel', { condition: { fieldId: 'category', value: 'Travel' } })
const stars = field('stars', { type: 'number', condition: { fieldId: 'hotel', value: 'Taj' } })
const fields = [category, hotel, stars]
const ids = (list: CustomField[]) => list.map((f) => f.id)

test('money: text becomes whole paise', () => {
  assert.equal(parseHundredths('12.5'), 1250)
  assert.equal(parseHundredths('1,200'), 120000)
  assert.equal(parseHundredths('1.15'), 115)
  for (const bad of ['', '.', 'abc', '-5', '1.234', '1e3']) assert.equal(parseHundredths(bad), null)
  assert.match(formatMoney(123456), /1,234\.56/)
})

test('split: shares always add up to the total', () => {
  assert.deepEqual(splitByWeights(10000, [1, 1, 1]), [3334, 3333, 3333])
  assert.deepEqual(splitByWeights(1, [1, 1]), [1, 0])
  assert.deepEqual(splitByWeights(500, [0, 0]), [0, 0])
  assert.deepEqual(splitByWeights(100, [3333, 3333, 3334]), [33, 33, 34])
})

test('split: percentages and exact amounts report what is left', () => {
  const percent = calculateSplit(20000, 'percent', ['A', 'B'], { A: '60', B: '30' })
  assert.equal(percent.remaining, 1000)
  const exact = calculateSplit(20000, 'exact', ['A', 'B'], { A: '150', B: '50' })
  assert.deepEqual(exact, { shares: { A: 15000, B: 5000 }, remaining: 0, invalid: false })
  assert.equal(calculateSplit(20000, 'exact', ['A'], { A: 'x' }).invalid, true)
})

test('settle up: clears every balance in at most N - 1 payments', () => {
  for (let size = 1; size <= 12; size++) {
    const members = Array.from({ length: size }, (_, i) => `Person ${i}`)
    const balances = calculateBalances(members, createSamples(200, members, []))
    assert.equal(sum(balances.map((b) => b.amount)), 0)

    const payments = settleUp(balances)
    assert.ok(payments.length <= size - 1)

    const left = new Map(balances.map((b) => [b.member, b.amount]))
    for (const { from, to, amount } of payments) {
      assert.ok(amount > 0)
      left.set(from, left.get(from)! + amount)
      left.set(to, left.get(to)! - amount)
    }
    assert.ok([...left.values()].every((amount) => amount === 0))
  }
})

test('fields: conditions control visibility, including chains', () => {
  assert.deepEqual(ids(getVisibleFields(fields, { category: 'Food' })), ['category'])
  assert.deepEqual(ids(getVisibleFields(fields, { category: 'Travel' })), ['category', 'hotel'])
  assert.equal(getVisibleFields(fields, { category: 'Travel', hotel: 'taj' }).length, 3)
  // "stars" stays hidden when its parent is hidden, even if the parent still holds a match.
  assert.deepEqual(ids(getVisibleFields(fields, { category: 'Food', hotel: 'Taj' })), ['category'])
})

test('fields: conditions can never form a loop', () => {
  assert.deepEqual(ids(getConditionChoices(fields, category)), [])
  assert.deepEqual(ids(getConditionChoices(fields, stars)), ['category', 'hotel'])
})

test('fields: reorder, delete and option changes', () => {
  assert.deepEqual(ids(moveField(fields, 0, 2)), ['hotel', 'stars', 'category'])
  assert.equal(removeField(fields, 'category')[0].condition, null)
  const updated = updateField(fields, 'category', { options: ['Food'] })
  assert.deepEqual(updated[1].condition, { fieldId: 'category', value: '' })
})

test('fields: required and number validation', () => {
  assert.equal(validateField(field('Note', { required: true }), '  '), 'Note is required')
  assert.equal(validateField(field('Note'), ''), null)
  assert.equal(validateField(stars, 'five'), 'Enter a number')
  assert.equal(validateField(stars, '4.5'), null)
})

test('table: search and sort work on custom columns, blanks last', () => {
  const make = (title: string, amount: number, custom: Record<string, string>): Expense => ({
    id: title,
    title,
    amount,
    payer: 'A',
    splitMethod: 'equal',
    shares: { A: amount },
    custom,
  })
  const rows = [
    make('Cab', 120000, { stars: '10' }),
    make('Tea', 5000, {}),
    make('Stay', 90000, { stars: '9', hotel: 'Taj' }),
  ]
  const columns = getColumns(fields)
  const index = buildSearchIndex(rows, columns)
  const titles = (list: Expense[]) => list.map((e) => e.title)

  assert.deepEqual(titles(searchExpenses(rows, index, 'taj')), ['Stay'])
  assert.deepEqual(titles(searchExpenses(rows, index, '1200')), ['Cab'])
  const by = (columnId: string, direction: 'asc' | 'desc') =>
    titles(sortExpenses(rows, columns, { columnId, direction }))
  assert.deepEqual(by('amount', 'asc'), ['Tea', 'Stay', 'Cab'])
  assert.deepEqual(by('stars', 'asc'), ['Stay', 'Cab', 'Tea'])
  assert.deepEqual(by('stars', 'desc'), ['Cab', 'Stay', 'Tea'])
})

test('table: only a small window of 10,000 rows is rendered', () => {
  assert.deepEqual(getVisibleRange(0, 440, 44, 10000), { start: 0, end: 20 })
  assert.deepEqual(getVisibleRange(44000, 440, 44, 10000), { start: 990, end: 1020 })
  // Scrolled far down, then a search leaves 3 rows: they must still show.
  assert.deepEqual(getVisibleRange(44000, 440, 44, 3), { start: 0, end: 3 })
})
