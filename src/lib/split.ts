import type { SplitMethod } from '../types.ts'
import { formatMoney, parseHundredths } from './money.ts'

const FULL_PERCENT = 100_00

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0)

/**
 * Splits a total in proportion to the weights, without losing or inventing a paisa.
 * Everyone's share is rounded down, then the leftover paise go to whoever lost most in rounding.
 *
 * splitByWeights(10000, [1, 1, 1]) -> [3334, 3333, 3333]
 */
export function splitByWeights(total: number, weights: number[]): number[] {
  const weightSum = sum(weights)
  if (weightSum === 0) return weights.map(() => 0)

  const shares = weights.map((weight) => Math.floor((total * weight) / weightSum))
  const leftover = total - sum(shares)

  weights
    .map((weight, index) => ({ index, lost: (total * weight) % weightSum }))
    .sort((a, b) => b.lost - a.lost)
    .slice(0, leftover)
    .forEach(({ index }) => shares[index]++)

  return shares
}

export interface SplitResult {
  shares: Record<string, number>
  /** What is still unassigned: paise for exact splits, hundredths of a percent for percentages. */
  remaining: number
  /** True when someone typed something that is not a number. */
  invalid: boolean
}

/** Works out each member's share. `inputs` holds the text typed next to each member. */
export function calculateSplit(
  amount: number,
  method: SplitMethod,
  members: string[],
  inputs: Record<string, string>,
): SplitResult {
  const toShares = (values: number[]) =>
    Object.fromEntries(members.map((member, index) => [member, values[index]]))

  if (method === 'equal') {
    const shares = splitByWeights(amount, members.map(() => 1))
    return { shares: toShares(shares), remaining: 0, invalid: false }
  }

  const parsed = members.map((member) => parseHundredths(inputs[member] || '0'))
  const values = parsed.map((value) => value ?? 0)
  const invalid = parsed.includes(null)

  if (method === 'exact') {
    return { shares: toShares(values), remaining: amount - sum(values), invalid }
  }

  // Until the percentages reach 100, only that part of the amount has been assigned.
  const assigned = Math.round((amount * sum(values)) / FULL_PERCENT)
  return {
    shares: toShares(splitByWeights(assigned, values)),
    remaining: FULL_PERCENT - sum(values),
    invalid,
  }
}

/** describeRemaining('percent', 1000) -> "10% left to assign" */
export function describeRemaining(method: SplitMethod, remaining: number): string {
  const size = Math.abs(remaining)
  const amount = method === 'percent' ? `${size / 100}%` : formatMoney(size)
  return remaining > 0 ? `${amount} left to assign` : `${amount} too much`
}
