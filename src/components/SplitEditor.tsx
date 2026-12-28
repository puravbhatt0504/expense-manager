import { formatMoney } from '../lib/money.ts'
import { describeRemaining, type SplitResult } from '../lib/split.ts'
import type { SplitMethod } from '../types.ts'
import { FieldError } from './FormField.tsx'

const METHODS: { value: SplitMethod; label: string }[] = [
  { value: 'equal', label: 'Equally' },
  { value: 'percent', label: 'By %' },
  { value: 'exact', label: 'By amount' },
]

interface Props {
  /** Paise. 0 until a valid amount is typed. */
  amount: number
  members: string[]
  excluded: string[]
  method: SplitMethod
  inputs: Record<string, string>
  split: SplitResult
  error?: string
  onMethodChange: (method: SplitMethod) => void
  onToggleMember: (member: string) => void
  onInputChange: (member: string, value: string) => void
}

/** Chooses who shares the expense and how, showing each person's share as you type. */
export function SplitEditor(props: Props) {
  const { amount, members, excluded, method, inputs, split, error } = props

  return (
    <fieldset className="split-editor" id="split" tabIndex={-1}>
      <legend>Split between</legend>

      <div className="segmented">
        {METHODS.map(({ value, label }) => (
          <label key={value}>
            <input
              type="radio"
              name="split-method"
              checked={method === value}
              onChange={() => props.onMethodChange(value)}
            />
            {label}
          </label>
        ))}
      </div>

      <ul className="split-members">
        {members.map((member) => {
          const included = !excluded.includes(member)
          return (
            <li key={member}>
              <label>
                <input
                  type="checkbox"
                  checked={included}
                  onChange={() => props.onToggleMember(member)}
                />
                <span className="ellipsis">{member}</span>
              </label>
              {included && method !== 'equal' && (
                <input
                  className="split-input"
                  inputMode="decimal"
                  placeholder="0"
                  aria-label={`${member}'s ${method === 'percent' ? 'percentage' : 'amount in rupees'}`}
                  value={inputs[member] ?? ''}
                  onChange={(event) => props.onInputChange(member, event.target.value)}
                />
              )}
              {method !== 'exact' && (
                <output>{included ? formatMoney(split.shares[member]) : 'Not included'}</output>
              )}
            </li>
          )
        })}
      </ul>

      {method !== 'equal' && amount > 0 && !error && (
        <p className="split-status">
          {split.remaining === 0 ? 'Adds up exactly' : describeRemaining(method, split.remaining)}
        </p>
      )}
      <FieldError id="split" error={error} />
    </fieldset>
  )
}
