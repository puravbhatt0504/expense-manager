import type { Expense } from '../types.ts'

export interface Balance {
  member: string
  /** Positive: the group owes them. Negative: they owe the group. */
  amount: number
  hasExpenses: boolean
}

export interface Payment {
  from: string
  to: string
  amount: number
}

export function calculateBalances(members: string[], expenses: Expense[]): Balance[] {
  const totals = new Map<string, number>()
  const add = (member: string, amount: number) =>
    totals.set(member, (totals.get(member) ?? 0) + amount)

  for (const expense of expenses) {
    add(expense.payer, expense.amount)
    for (const [member, share] of Object.entries(expense.shares)) add(member, -share)
  }

  return members.map((member) => ({
    member,
    amount: totals.get(member) ?? 0,
    hasExpenses: totals.has(member),
  }))
}

/**
 * Repeatedly pairs whoever owes the most with whoever is owed the most.
 * Each payment brings at least one of the two to zero, and the last payment brings
 * both to zero, so N members never need more than N - 1 payments.
 */
export function settleUp(balances: Balance[]): Payment[] {
  const open = balances.map(({ member, amount }) => ({ member, amount }))
  const payments: Payment[] = []

  while (true) {
    open.sort((a, b) => a.amount - b.amount)
    const debtor = open[0]
    const creditor = open[open.length - 1]
    if (!debtor || debtor.amount >= 0 || creditor.amount <= 0) return payments

    const amount = Math.min(-debtor.amount, creditor.amount)
    debtor.amount += amount
    creditor.amount -= amount
    payments.push({ from: debtor.member, to: creditor.member, amount })
  }
}
