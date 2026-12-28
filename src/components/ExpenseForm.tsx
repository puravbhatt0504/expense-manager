import { useState, type FormEvent } from 'react'
import { getVisibleFields, validateField } from '../lib/fields.ts'
import { MAX_AMOUNT, parseHundredths } from '../lib/money.ts'
import { calculateSplit, describeRemaining } from '../lib/split.ts'
import type { CustomField, Expense, SplitMethod } from '../types.ts'
import { CustomInput } from './CustomInput.tsx'
import { errorProps } from './errorProps.ts'
import { FormField } from './FormField.tsx'
import { SplitEditor } from './SplitEditor.tsx'

interface Props {
  fields: CustomField[]
  members: string[]
  onAdd: (expense: Expense) => void
}

export function ExpenseForm({ fields, members, onAdd }: Props) {
  const [title, setTitle] = useState('')
  const [amountText, setAmountText] = useState('')
  const [chosenPayer, setChosenPayer] = useState('')
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equal')
  // We store who is left out, so newly added people are included by default.
  const [excluded, setExcluded] = useState<string[]>([])
  const [splitInputs, setSplitInputs] = useState<Record<string, string>>({})
  const [custom, setCustom] = useState<Record<string, string>>({})
  const [showErrors, setShowErrors] = useState(false)

  const payer = members.includes(chosenPayer) ? chosenPayer : (members[0] ?? '')
  const amount = parseHundredths(amountText) ?? 0
  const sharedBy = members.filter((member) => !excluded.includes(member))
  const split = calculateSplit(amount, splitMethod, sharedBy, splitInputs)
  const visibleFields = getVisibleFields(fields, custom)

  /** Input id -> message, in the same order as the inputs on screen. */
  function getErrors(): Record<string, string> {
    const errors: Record<string, string> = {}

    if (!title.trim()) errors.title = 'Title is required'
    if (amount <= 0) errors.amount = 'Enter an amount above 0, with up to 2 decimals'
    else if (amount > MAX_AMOUNT) errors.amount = 'Enter an amount up to ₹10 crore'
    if (!payer) errors.payer = 'Add people first, in the Balances section'

    for (const field of visibleFields) {
      const error = validateField(field, custom[field.id] ?? '')
      if (error) errors[field.id] = error
    }

    if (sharedBy.length === 0) errors.split = 'Choose at least one person'
    else if (split.invalid) errors.split = 'Use only numbers with up to 2 decimals'
    else if (split.remaining !== 0) errors.split = describeRemaining(splitMethod, split.remaining)

    return errors
  }

  const errors = getErrors()
  const shownErrors = showErrors ? errors : {}

  function handleSubmit(event: FormEvent) {
    event.preventDefault()

    const [firstInvalidId] = Object.keys(errors)
    if (firstInvalidId) {
      setShowErrors(true)
      document.getElementById(firstInvalidId)?.focus()
      return
    }

    onAdd({
      id: crypto.randomUUID(),
      title: title.trim(),
      amount,
      payer,
      splitMethod,
      shares: split.shares,
      // Only visible fields are saved, so a hidden field never leaves a stale value behind.
      custom: Object.fromEntries(visibleFields.map(({ id }) => [id, (custom[id] ?? '').trim()])),
    })

    // Payer and split stay as they are: the next expense usually has the same people.
    setTitle('')
    setAmountText('')
    setSplitInputs({})
    setCustom({})
    setShowErrors(false)
    document.getElementById('title')?.focus()
  }

  return (
    <form className="expense-form" onSubmit={handleSubmit} noValidate>
      <FormField id="title" label="Title" required error={shownErrors.title}>
        <input
          id="title"
          value={title}
          maxLength={80}
          onChange={(event) => setTitle(event.target.value)}
          {...errorProps('title', shownErrors.title)}
        />
      </FormField>

      <div className="form-row">
        <FormField id="amount" label="Amount (₹)" required error={shownErrors.amount}>
          <input
            id="amount"
            inputMode="decimal"
            placeholder="0.00"
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            {...errorProps('amount', shownErrors.amount)}
          />
        </FormField>
        <FormField id="payer" label="Paid by" required error={shownErrors.payer}>
          <select
            id="payer"
            value={payer}
            onChange={(event) => setChosenPayer(event.target.value)}
            {...errorProps('payer', shownErrors.payer)}
          >
            {members.map((member) => (
              <option key={member}>{member}</option>
            ))}
          </select>
        </FormField>
      </div>

      {visibleFields.map((field) => (
        <CustomInput
          key={field.id}
          field={field}
          value={custom[field.id] ?? ''}
          error={shownErrors[field.id]}
          onChange={(value) => setCustom({ ...custom, [field.id]: value })}
        />
      ))}

      <SplitEditor
        amount={amount}
        members={members}
        excluded={excluded}
        method={splitMethod}
        inputs={splitInputs}
        split={split}
        error={shownErrors.split}
        onMethodChange={(method) => {
          setSplitMethod(method)
          setSplitInputs({})
        }}
        onToggleMember={(member) =>
          setExcluded(
            excluded.includes(member)
              ? excluded.filter((name) => name !== member)
              : [...excluded, member],
          )
        }
        onInputChange={(member, value) => setSplitInputs({ ...splitInputs, [member]: value })}
      />

      <button className="primary" type="submit">
        Add expense
      </button>
    </form>
  )
}
