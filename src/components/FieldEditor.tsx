import { useRef, useState } from 'react'
import { FIELD_TYPES, getConditionChoices, labelOf } from '../lib/fields.ts'
import type { CustomField } from '../types.ts'
import { OptionsEditor } from './OptionsEditor.tsx'

interface Props {
  field: CustomField
  fields: CustomField[]
  isNew: boolean
  isFirst: boolean
  isLast: boolean
  isDragging: boolean
  canDrop: boolean
  onChange: (changes: Partial<CustomField>) => void
  onDelete: () => void
  /** -1 moves the field up, 1 moves it down. */
  onMove: (step: -1 | 1) => void
  onDragStart: () => void
  onDragEnd: () => void
  onDrop: () => void
}

/** The settings of one custom field inside the form builder. */
export function FieldEditor(props: Props) {
  const { field, fields, onChange } = props
  const rowRef = useRef<HTMLLIElement>(null)
  const [isDropTarget, setIsDropTarget] = useState(false)
  const name = labelOf(field)

  return (
    <li
      ref={rowRef}
      className="field-editor"
      data-dragging={props.isDragging || undefined}
      data-drop-target={(props.canDrop && isDropTarget) || undefined}
      onDragOver={(event) => {
        if (!props.canDrop) return
        event.preventDefault()
        setIsDropTarget(true)
      }}
      onDragLeave={() => setIsDropTarget(false)}
      onDrop={(event) => {
        event.preventDefault()
        setIsDropTarget(false)
        props.onDrop()
      }}
    >
      <div className="field-editor-head">
        {/* Only the handle is draggable, so text inside the inputs can still be selected. */}
        <span
          className="drag-handle"
          title="Drag to reorder"
          draggable
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('text/plain', name)
            event.dataTransfer.setDragImage(rowRef.current!, 12, 24)
            props.onDragStart()
          }}
          onDragEnd={props.onDragEnd}
        />
        <input
          aria-label="Field name"
          placeholder="Field name"
          value={field.label}
          maxLength={40}
          autoFocus={props.isNew}
          onChange={(event) => onChange({ label: event.target.value })}
        />
        <button
          type="button"
          className="icon"
          aria-label={`Move ${name} up`}
          disabled={props.isFirst}
          onClick={() => props.onMove(-1)}
        >
          ↑
        </button>
        <button
          type="button"
          className="icon"
          aria-label={`Move ${name} down`}
          disabled={props.isLast}
          onClick={() => props.onMove(1)}
        >
          ↓
        </button>
        <button
          type="button"
          className="icon danger"
          aria-label={`Delete ${name}`}
          onClick={props.onDelete}
        >
          ×
        </button>
      </div>

      {field.type === 'dropdown' && (
        <OptionsEditor options={field.options} onChange={(options) => onChange({ options })} />
      )}

      <div className="field-editor-settings">
        <span className="type-tag">{FIELD_TYPES[field.type]}</span>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={field.required}
            onChange={(event) => onChange({ required: event.target.checked })}
          />
          Required
        </label>
        <ConditionEditor field={field} fields={fields} onChange={onChange} />
      </div>
    </li>
  )
}

/** "Show: Always" or "Show: when [Category] is [Travel]". */
function ConditionEditor({ field, fields, onChange }: Pick<Props, 'field' | 'fields' | 'onChange'>) {
  const { condition } = field
  const choices = getConditionChoices(fields, field)
  const parent = fields.find(({ id }) => id === condition?.fieldId)
  if (choices.length === 0) return null

  return (
    <div className="condition">
      <select
        aria-label={`When to show ${labelOf(field)}`}
        value={condition?.fieldId ?? ''}
        onChange={(event) => {
          const fieldId = event.target.value
          onChange({ condition: fieldId ? { fieldId, value: '' } : null })
        }}
      >
        <option value="">Always show</option>
        {choices.map((choice) => (
          <option key={choice.id} value={choice.id}>
            Show when {labelOf(choice)} is
          </option>
        ))}
      </select>

      {condition && parent && (
        <ConditionValue
          parent={parent}
          value={condition.value}
          onChange={(value) => onChange({ condition: { ...condition, value } })}
        />
      )}
      {condition && !condition.value && (
        <p className="hint">Always shown until you pick a value.</p>
      )}
    </div>
  )
}

interface ConditionValueProps {
  parent: CustomField
  value: string
  onChange: (value: string) => void
}

function ConditionValue({ parent, value, onChange }: ConditionValueProps) {
  const label = `Value of ${labelOf(parent)}`

  if (parent.type === 'dropdown') {
    return (
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose…</option>
        {parent.options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    )
  }
  return (
    <input
      aria-label={label}
      placeholder="Value"
      type={parent.type === 'date' ? 'date' : 'text'}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}
