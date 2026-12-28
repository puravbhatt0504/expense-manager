import { useState } from 'react'
import { createField, FIELD_TYPES, labelOf, moveField, removeField, updateField } from '../lib/fields.ts'
import type { CustomField, FieldType } from '../types.ts'
import { FieldEditor } from './FieldEditor.tsx'

interface Props {
  fields: CustomField[]
  onChange: (fields: CustomField[], undoMessage?: string) => void
}

export function FormBuilder({ fields, onChange }: Props) {
  const [newFieldId, setNewFieldId] = useState<string | null>(null)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  function addField(type: FieldType) {
    const field = createField(type)
    setNewFieldId(field.id)
    onChange([...fields, field])
  }

  return (
    <div className="form-builder">
      <p className="hint">
        Changes show up in the form and the table straight away. Drag fields or use the arrows to
        reorder them.
      </p>

      {fields.length === 0 && <p className="empty">No custom fields yet. Add one below.</p>}

      <ol className="field-list">
        {fields.map((field, index) => (
          <FieldEditor
            key={field.id}
            field={field}
            fields={fields}
            isNew={field.id === newFieldId}
            onChange={(changes) => onChange(updateField(fields, field.id, changes))}
            onDelete={() =>
              onChange(removeField(fields, field.id), `Deleted the ${labelOf(field)} field`)
            }
            onMove={(step) => onChange(moveField(fields, index, index + step))}
            isFirst={index === 0}
            isLast={index === fields.length - 1}
            isDragging={index === draggedIndex}
            canDrop={draggedIndex !== null && index !== draggedIndex}
            onDragStart={() => setDraggedIndex(index)}
            onDragEnd={() => setDraggedIndex(null)}
            onDrop={() => {
              if (draggedIndex !== null) onChange(moveField(fields, draggedIndex, index))
            }}
          />
        ))}
      </ol>

      <div className="add-field">
        <h3>Add a field</h3>
        {Object.entries(FIELD_TYPES).map(([type, label]) => (
          <button key={type} type="button" onClick={() => addField(type as FieldType)}>
            + {label}
          </button>
        ))}
      </div>
    </div>
  )
}
