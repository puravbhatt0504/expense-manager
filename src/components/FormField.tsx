import type { ReactNode } from 'react'

interface Props {
  id: string
  label: string
  required?: boolean
  error?: string
  children: ReactNode
}

/** Label + input + error message. The input inside must use the same `id`. */
export function FormField({ id, label, required, error, children }: Props) {
  return (
    <div className="form-field">
      <label htmlFor={id}>
        {label}
        {required && <span className="required-mark"> *</span>}
      </label>
      {children}
      <FieldError id={id} error={error} />
    </div>
  )
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={`${id}-error`} className="field-error">
      {error}
    </p>
  ) : null
}
