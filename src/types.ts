export type FieldType = 'text' | 'number' | 'date' | 'dropdown'

/** Show a field only when another field has this value. A blank value means "not set up yet". */
export interface Condition {
  fieldId: string
  value: string
}

export interface CustomField {
  id: string
  label: string
  type: FieldType
  required: boolean
  /** Choices, used by dropdowns only. */
  options: string[]
  condition: Condition | null
}

export type SplitMethod = 'equal' | 'percent' | 'exact'

/** All money is stored as whole paise (₹1 = 100) so sums never pick up rounding errors. */
export interface Expense {
  id: string
  title: string
  amount: number
  payer: string
  splitMethod: SplitMethod
  /** Member name -> paise they owe for this expense. Always adds up to `amount`. */
  shares: Record<string, number>
  /** Custom field id -> value typed in the form. */
  custom: Record<string, string>
}

export interface AppState {
  fields: CustomField[]
  members: string[]
  /** Added by hand. Saved to localStorage. */
  expenses: Expense[]
  /** The generated 10,000. Kept in memory only. */
  samples: Expense[]
}
