import type { CustomField, Expense, SplitMethod } from '../types.ts'
import { getVisibleFields, labelOf } from './fields.ts'
import { splitByWeights } from './split.ts'

const TEMPLATES = [
  { title: 'Groceries', category: 'Food' },
  { title: 'Team lunch', category: 'Food' },
  { title: 'Coffee run', category: 'Food' },
  { title: 'Hotel stay', category: 'Travel' },
  { title: 'Train tickets', category: 'Travel' },
  { title: 'Airport cab', category: 'Travel' },
  { title: 'Electricity bill', category: 'Bills' },
  { title: 'Internet bill', category: 'Bills' },
  { title: 'Movie night', category: 'Other' },
  { title: 'Birthday gift', category: 'Other' },
]
const HOTELS = ['Lakeside Inn', 'Hilltop Lodge', 'Palm Court', 'Old Town Rooms']
const METHODS: SplitMethod[] = ['equal', 'percent', 'exact']
const DAY = 24 * 60 * 60 * 1000

const randomInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
const pick = <T,>(items: T[]): T => items[randomInt(0, items.length - 1)]

/** A believable value for any custom field, including ones the user has just invented. */
function sampleValue(field: CustomField, category: string): string {
  switch (field.type) {
    case 'number':
      return String(randomInt(1, 500))
    case 'date':
      return new Date(Date.now() - randomInt(0, 364) * DAY).toISOString().slice(0, 10)
    case 'dropdown':
      if (field.options.includes(category)) return category
      return field.options.length > 0 ? pick(field.options) : ''
    case 'text':
      return /hotel/i.test(field.label) ? pick(HOTELS) : `${labelOf(field)} ${randomInt(1, 99)}`
  }
}

function createSample(members: string[], fields: CustomField[]): Expense {
  const { title, category } = pick(TEMPLATES)
  const amount = randomInt(50, 5000) * 100
  const splitMethod = pick(METHODS)

  const sharedBy = members.filter(() => Math.random() < 0.8)
  const people = sharedBy.length > 0 ? sharedBy : members
  const shares = splitByWeights(
    amount,
    people.map(() => (splitMethod === 'equal' ? 1 : randomInt(1, 4))),
  )

  const values = Object.fromEntries(fields.map((f) => [f.id, sampleValue(f, category)]))
  const visible = getVisibleFields(fields, values)

  return {
    id: crypto.randomUUID(),
    title,
    amount,
    payer: pick(members),
    splitMethod,
    shares: Object.fromEntries(people.map((person, i) => [person, shares[i]])),
    custom: Object.fromEntries(visible.map((f) => [f.id, values[f.id]])),
  }
}

export function createSamples(count: number, members: string[], fields: CustomField[]): Expense[] {
  return Array.from({ length: count }, () => createSample(members, fields))
}
