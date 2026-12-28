import type { AppState, CustomField } from '../types.ts'

const KEY = 'expense-manager'

const defaultFields: CustomField[] = [
  {
    id: 'category',
    label: 'Category',
    type: 'dropdown',
    required: true,
    options: ['Food', 'Travel', 'Bills', 'Other'],
    condition: null,
  },
  {
    id: 'hotel-name',
    label: 'Hotel name',
    type: 'text',
    required: false,
    options: [],
    condition: { fieldId: 'category', value: 'Travel' },
  },
  { id: 'date', label: 'Date', type: 'date', required: false, options: [], condition: null },
]

const defaultState: AppState = {
  fields: defaultFields,
  members: ['Aarav', 'Meera', 'Priya', 'Rohan'],
  expenses: [],
  samples: [],
}

export function loadState(): AppState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    const isValid = [saved?.fields, saved?.members, saved?.expenses].every(Array.isArray)
    return isValid ? { ...saved, samples: [] } : defaultState
  } catch {
    return defaultState
  }
}

/** Saves everything except the samples. Returns false when the browser refuses (full or blocked). */
export function saveState({ fields, members, expenses }: AppState): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ fields, members, expenses }))
    return true
  } catch {
    return false
  }
}
