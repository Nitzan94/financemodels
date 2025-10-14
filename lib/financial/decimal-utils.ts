import Decimal from 'decimal.js'

// Configure Decimal.js for financial calculations
Decimal.set({
  precision: 20, // High precision for financial calculations
  rounding: Decimal.ROUND_HALF_UP, // Standard financial rounding
  toExpNeg: -7,
  toExpPos: 21,
})

/**
 * Create a Decimal from various input types
 * Always use this instead of new Decimal() for consistency
 */
export function decimal(value: string | number | Decimal): Decimal {
  if (value instanceof Decimal) {
    return value
  }
  return new Decimal(value)
}

/**
 * Add two or more decimal values
 */
export function add(...values: (string | number | Decimal)[]): Decimal {
  return values.reduce<Decimal>((sum, val) => decimal(sum).plus(decimal(val)), decimal(0))
}

/**
 * Subtract decimal values
 */
export function subtract(a: string | number | Decimal, b: string | number | Decimal): Decimal {
  return decimal(a).minus(decimal(b))
}

/**
 * Multiply decimal values
 */
export function multiply(a: string | number | Decimal, b: string | number | Decimal): Decimal {
  return decimal(a).times(decimal(b))
}

/**
 * Divide decimal values
 */
export function divide(a: string | number | Decimal, b: string | number | Decimal): Decimal {
  return decimal(a).dividedBy(decimal(b))
}

/**
 * Calculate percentage (e.g., 5% of 100 = 5)
 */
export function percentage(
  value: string | number | Decimal,
  percent: string | number | Decimal
): Decimal {
  return decimal(value).times(decimal(percent)).dividedBy(100)
}

/**
 * Calculate growth amount (e.g., 100 with 5% growth = 105)
 */
export function applyGrowth(
  value: string | number | Decimal,
  growthRate: string | number | Decimal
): Decimal {
  return decimal(value).times(decimal(1).plus(decimal(growthRate).dividedBy(100)))
}

/**
 * Round to 2 decimal places (for currency)
 */
export function toCurrency(value: string | number | Decimal): string {
  return decimal(value).toFixed(2)
}

/**
 * Round to specific decimal places
 */
export function toFixed(value: string | number | Decimal, decimals: number = 2): string {
  return decimal(value).toFixed(decimals)
}

/**
 * Convert to number (use only for display, never for calculations!)
 */
export function toNumber(value: string | number | Decimal): number {
  return decimal(value).toNumber()
}

/**
 * Check if value is zero
 */
export function isZero(value: string | number | Decimal): boolean {
  return decimal(value).isZero()
}

/**
 * Check if value is positive
 */
export function isPositive(value: string | number | Decimal): boolean {
  return decimal(value).greaterThan(0)
}

/**
 * Check if value is negative
 */
export function isNegative(value: string | number | Decimal): boolean {
  return decimal(value).lessThan(0)
}

/**
 * Get absolute value
 */
export function abs(value: string | number | Decimal): Decimal {
  return decimal(value).abs()
}

/**
 * Get maximum of values
 */
export function max(...values: (string | number | Decimal)[]): Decimal {
  return Decimal.max(...values.map(v => decimal(v)))
}

/**
 * Get minimum of values
 */
export function min(...values: (string | number | Decimal)[]): Decimal {
  return Decimal.min(...values.map(v => decimal(v)))
}

/**
 * Calculate sum of array
 */
export function sum(values: (string | number | Decimal)[]): Decimal {
  return values.reduce<Decimal>((total, val) => decimal(total).plus(decimal(val)), decimal(0))
}

/**
 * Calculate average of array
 */
export function average(values: (string | number | Decimal)[]): Decimal {
  if (values.length === 0) return decimal(0)
  return sum(values).dividedBy(values.length)
}

/**
 * Power calculation (for compound interest, etc.)
 */
export function pow(base: string | number | Decimal, exponent: number): Decimal {
  return decimal(base).pow(exponent)
}

/**
 * Format as currency string with symbol
 */
export function formatCurrency(
  value: string | number | Decimal,
  currency: string = 'USD',
  locale: string = 'en-US'
): string {
  const num = toNumber(value)
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(num)
}

/**
 * Format as percentage string
 */
export function formatPercentage(
  value: string | number | Decimal,
  decimals: number = 2
): string {
  return `${toFixed(value, decimals)}%`
}

/**
 * Compare two decimal values
 */
export function compare(
  a: string | number | Decimal,
  b: string | number | Decimal
): -1 | 0 | 1 {
  return decimal(a).comparedTo(decimal(b)) as -1 | 0 | 1
}

/**
 * Check if two values are equal
 */
export function equals(a: string | number | Decimal, b: string | number | Decimal): boolean {
  return decimal(a).equals(decimal(b))
}

/**
 * Type guard for Decimal
 */
export function isDecimal(value: unknown): value is Decimal {
  return value instanceof Decimal
}
