import { useMemo, useState } from 'react'
import { Balances } from './components/Balances.tsx'
import { ExpenseForm } from './components/ExpenseForm.tsx'
import { ExpenseTable } from './components/ExpenseTable.tsx'
import { FormBuilder } from './components/FormBuilder.tsx'
import { Toast } from './components/Toast.tsx'
import { useAppState } from './hooks/useAppState.ts'
import { createSamples } from './lib/samples.ts'
import type { Expense } from './types.ts'

const SAMPLE_COUNT = 10_000

export default function App() {
  const { state, update, undoStep, undo, dismissUndo, saveFailed } = useAppState()
  const { fields, members, expenses, samples } = state
  const [tab, setTab] = useState<'form' | 'builder'>('form')

  const allExpenses = useMemo(() => [...expenses, ...samples], [expenses, samples])

  function deleteExpense({ id, title }: Expense) {
    update(
      {
        expenses: expenses.filter((expense) => expense.id !== id),
        samples: samples.filter((expense) => expense.id !== id),
      },
      `Deleted "${title}"`,
    )
  }

  return (
    <div className="app">
      <aside className="panel">
        <h1>Expense Manager</h1>
        <div className="segmented">
          <label>
            <input type="radio" name="tab" checked={tab === 'form'} onChange={() => setTab('form')} />
            New expense
          </label>
          <label>
            <input
              type="radio"
              name="tab"
              checked={tab === 'builder'}
              onChange={() => setTab('builder')}
            />
            Customise form
          </label>
        </div>

        {/* Hidden rather than removed, so a half-filled expense survives switching tabs. */}
        <div hidden={tab !== 'form'}>
          <ExpenseForm
            fields={fields}
            members={members}
            onAdd={(expense) =>
              update({ expenses: [expense, ...expenses] }, `Added "${expense.title}"`)
            }
          />
        </div>
        {tab === 'builder' && (
          <FormBuilder
            fields={fields}
            onChange={(next, undoMessage) => update({ fields: next }, undoMessage)}
          />
        )}
      </aside>

      <main>
        {saveFailed && (
          <p className="save-warning" role="alert">
            Your browser refused to save. Changes will be lost when you close this tab.
          </p>
        )}
        <Balances
          members={members}
          expenses={allExpenses}
          onMembersChange={(next) => update({ members: next })}
        />
        <ExpenseTable
          expenses={allExpenses}
          fields={fields}
          canLoadSamples={members.length > 0}
          onLoadSamples={() => update({ samples: createSamples(SAMPLE_COUNT, members, fields) })}
          onClear={() =>
            update({ expenses: [], samples: [] }, 'Cleared all expenses. Your form setup is kept.')
          }
          onDelete={deleteExpense}
        />
      </main>

      {undoStep && <Toast message={undoStep.message} onUndo={undo} onClose={dismissUndo} />}
    </div>
  )
}
