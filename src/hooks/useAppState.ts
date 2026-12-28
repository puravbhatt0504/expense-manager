import { useState } from 'react'
import { loadState, saveState } from '../lib/storage.ts'
import type { AppState } from '../types.ts'

interface UndoStep {
  message: string
  previous: AppState
}

/**
 * All app data lives here. State is never mutated, so "undo" is just putting the previous object back.
 */
export function useAppState() {
  const [state, setState] = useState(loadState)
  const [undoStep, setUndoStep] = useState<UndoStep | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  function commit(next: AppState) {
    setState(next)
    setSaveFailed(!saveState(next))
  }

  /** Applies a change. Pass `undoMessage` to also offer an Undo button for it. */
  function update(changes: Partial<AppState>, undoMessage?: string) {
    commit({ ...state, ...changes })
    setUndoStep(undoMessage ? { message: undoMessage, previous: state } : null)
  }

  function undo() {
    if (undoStep) commit(undoStep.previous)
    setUndoStep(null)
  }

  return { state, update, undoStep, undo, dismissUndo: () => setUndoStep(null), saveFailed }
}
