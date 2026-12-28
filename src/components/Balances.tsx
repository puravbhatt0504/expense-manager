import { useMemo, useState, type FormEvent } from 'react'
import { formatMoney } from '../lib/money.ts'
import { calculateBalances, settleUp, type Balance } from '../lib/settle.ts'
import type { Expense } from '../types.ts'

interface Props {
  members: string[]
  expenses: Expense[]
  onMembersChange: (members: string[]) => void
}

export function Balances({ members, expenses, onMembersChange }: Props) {
  const balances = useMemo(() => calculateBalances(members, expenses), [members, expenses])
  const payments = settleUp(balances)
  const largest = Math.max(1, ...balances.map(({ amount }) => Math.abs(amount)))

  return (
    <div className="summary">
      <section className="card" aria-labelledby="balances-title">
        <h2 id="balances-title">Balances</h2>
        <ul className="balance-list">
          {balances.map((balance) => (
            <BalanceRow
              key={balance.member}
              balance={balance}
              largest={largest}
              onRemove={() => onMembersChange(members.filter((name) => name !== balance.member))}
            />
          ))}
        </ul>
        <AddMember members={members} onAdd={(name) => onMembersChange([...members, name])} />
      </section>

      <section className="card" aria-labelledby="settle-title">
        <h2 id="settle-title">
          Settle up
          {payments.length > 0 && (
            <small>
              {payments.length} {payments.length === 1 ? 'payment' : 'payments'} for{' '}
              {members.length} people
            </small>
          )}
        </h2>
        {payments.length === 0 ? (
          <p className="empty">
            {expenses.length === 0 ? 'Add an expense to see who owes whom.' : 'Everyone is settled.'}
          </p>
        ) : (
          <ol className="payment-list">
            {payments.map(({ from, to, amount }) => (
              <li key={`${from}-${to}`}>
                <span>
                  <strong>{from}</strong> pays <strong>{to}</strong>
                </span>
                <span className="money">{formatMoney(amount)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

interface BalanceRowProps {
  balance: Balance
  largest: number
  onRemove: () => void
}

/** A bar growing right from the centre when someone gets money back, left when they owe. */
function BalanceRow({ balance, largest, onRemove }: BalanceRowProps) {
  const { member, amount, hasExpenses } = balance
  const status = amount > 0 ? 'gets back' : amount < 0 ? 'owes' : 'settled'

  return (
    <li>
      <span className="ellipsis" title={member}>
        {member}
      </span>
      <span className="balance-bar" data-status={status} aria-hidden="true">
        <span style={{ width: `${(Math.abs(amount) / largest) * 50}%` }} />
      </span>
      <span className="balance-amount">
        <small>{status}</small> <span className="money">{formatMoney(Math.abs(amount))}</span>
      </span>
      <button
        type="button"
        className="icon"
        aria-label={`Remove ${member}`}
        title={hasExpenses ? 'Part of an expense, so cannot be removed' : `Remove ${member}`}
        disabled={hasExpenses}
        onClick={onRemove}
      >
        ×
      </button>
    </li>
  )
}

function AddMember({ members, onAdd }: { members: string[]; onAdd: (name: string) => void }) {
  const [name, setName] = useState('')
  const trimmed = name.trim()
  const isTaken = members.some((member) => member.toLowerCase() === trimmed.toLowerCase())

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!trimmed || isTaken) return
    onAdd(trimmed)
    setName('')
  }

  return (
    <form className="add-member" onSubmit={handleSubmit}>
      <input
        aria-label="New person's name"
        placeholder="Add a person"
        value={name}
        maxLength={30}
        onChange={(event) => setName(event.target.value)}
      />
      <button type="submit" disabled={!trimmed || isTaken}>
        Add
      </button>
      {isTaken && <p className="field-error">{trimmed} is already here</p>}
    </form>
  )
}
