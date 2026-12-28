import { useState } from 'react'

interface Props {
  options: string[]
  onChange: (options: string[]) => void
}

/** The list of choices for a dropdown field. */
export function OptionsEditor({ options, onChange }: Props) {
  const [text, setText] = useState('')

  function addOption() {
    const option = text.trim()
    if (option && !options.includes(option)) onChange([...options, option])
    setText('')
  }

  return (
    <div className="options-editor">
      {options.map((option) => (
        <span key={option} className="chip">
          {option}
          <button
            type="button"
            aria-label={`Remove option ${option}`}
            onClick={() => onChange(options.filter((other) => other !== option))}
          >
            ×
          </button>
        </span>
      ))}
      <input
        aria-label="New option"
        placeholder="Add option, press Enter"
        value={text}
        maxLength={40}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && addOption()}
        onBlur={addOption}
      />
    </div>
  )
}
