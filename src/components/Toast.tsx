import { useEffect } from 'react'

interface Props {
  message: string
  onUndo: () => void
  onClose: () => void
}

const VISIBLE_FOR_MS = 8000

export function Toast({ message, onUndo, onClose }: Props) {
  useEffect(() => {
    const timer = setTimeout(onClose, VISIBLE_FOR_MS)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <div className="toast" role="status">
      <span>{message}</span>
      <button type="button" onClick={onUndo}>
        Undo
      </button>
      <button type="button" className="icon" aria-label="Dismiss" onClick={onClose}>
        ×
      </button>
    </div>
  )
}
