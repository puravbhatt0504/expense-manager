import type { CustomField, FieldType } from '../types.ts'

type Values = Record<string, string>

export const FIELD_TYPES: Record<FieldType, string> = {
  text: 'Text',
  number: 'Number',
  date: 'Date',
  dropdown: 'Dropdown',
}

export const labelOf = (field: CustomField) => field.label.trim() || 'Untitled field'

export function createField(type: FieldType): CustomField {
  return {
    id: crypto.randomUUID(),
    label: '',
    type,
    required: false,
    options: type === 'dropdown' ? ['Option 1', 'Option 2'] : [],
    condition: null,
  }
}

/* ---------- Editing the form setup ---------- */

export function moveField(fields: CustomField[], from: number, to: number): CustomField[] {
  const result = [...fields]
  const [moved] = result.splice(from, 1)
  result.splice(to, 0, moved)
  return result
}

/** Deletes a field. Fields that depended on it go back to always being shown. */
export function removeField(fields: CustomField[], id: string): CustomField[] {
  return fields
    .filter((field) => field.id !== id)
    .map((field) => (field.condition?.fieldId === id ? { ...field, condition: null } : field))
}

/** Updates a field. Conditions waiting for a dropdown option that no longer exists are blanked. */
export function updateField(
  fields: CustomField[],
  id: string,
  changes: Partial<CustomField>,
): CustomField[] {
  const { options } = changes
  return fields.map((field) => {
    if (field.id === id) return { ...field, ...changes }
    if (options && field.condition?.fieldId === id && !options.includes(field.condition.value)) {
      return { ...field, condition: { fieldId: id, value: '' } }
    }
    return field
  })
}

/** Fields that `field` may depend on. Leaves out any that would create a loop (A needs B needs A). */
export function getConditionChoices(fields: CustomField[], field: CustomField): CustomField[] {
  const dependsOnField = (candidate: CustomField): boolean => {
    if (candidate.id === field.id) return true
    const parent = fields.find((other) => other.id === candidate.condition?.fieldId)
    return parent ? dependsOnField(parent) : false
  }
  return fields.filter((candidate) => !dependsOnField(candidate))
}

/* ---------- Filling in the form ---------- */

function normalise(field: CustomField, value: string): string {
  const text = value.trim().toLowerCase()
  return field.type === 'number' && text ? String(Number(text)) : text
}

/** A field shows when its condition matches and the field it depends on is itself showing. */
function isVisible(field: CustomField, fields: CustomField[], values: Values): boolean {
  if (!field.condition?.value) return true
  const { fieldId, value } = field.condition
  const parent = fields.find((other) => other.id === fieldId)
  if (!parent) return true
  return (
    isVisible(parent, fields, values) &&
    normalise(parent, values[fieldId] ?? '') === normalise(parent, value)
  )
}

export function getVisibleFields(fields: CustomField[], values: Values): CustomField[] {
  return fields.filter((field) => isVisible(field, fields, values))
}

/** Returns the message to show under a field, or null when its value is fine. */
export function validateField(field: CustomField, value: string): string | null {
  const text = value.trim()
  if (!text) return field.required ? `${labelOf(field)} is required` : null
  if (field.type === 'number' && !Number.isFinite(Number(text))) return 'Enter a number'
  return null
}
