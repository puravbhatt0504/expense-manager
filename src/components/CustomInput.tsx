import { labelOf } from '../lib/fields.ts'
import type { CustomField } from '../types.ts'
import { errorProps } from './errorProps.ts'
import { FormField } from './FormField.tsx'

interface Props {
  field: CustomField
  value: string
  error?: string
  onChange: (value: string) => void
}

/** Draws the right input for one custom field. */
export function CustomInput({ field, value, error, onChange }: Props) {
  const shared = {
    id: field.id,
    value,
    required: field.required,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
    ...errorProps(field.id, error),
  }

  return (
    <FormField id={field.id} label={labelOf(field)} required={field.required} error={error}>
      {field.type === 'dropdown' ? (
        <select {...shared}>
          <option value="">Choose…</option>
          {field.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : (
        <input
          {...shared}
          type={field.type === 'date' ? 'date' : 'text'}
          inputMode={field.type === 'number' ? 'decimal' : undefined}
        />
      )}
    </FormField>
  )
}
