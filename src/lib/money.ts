/** ₹10 crore, in paise. Keeps every calculation well inside JavaScript's safe integers. */
export const MAX_AMOUNT = 10_00_00_000 * 100

/**
 * "12.5" -> 1250. Returns null when the text is not a number with up to 2 decimals.
 * Used for rupees -> paise and for percent -> hundredths of a percent.
 */
export function parseHundredths(input: string): number | null {
  const text = input.trim().replaceAll(',', '')
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(text)) return null
  return Math.round(Number(text) * 100)
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

export function formatMoney(paise: number): string {
  return rupees.format(paise / 100)
}
