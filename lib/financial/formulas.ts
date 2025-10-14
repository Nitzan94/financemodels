import Decimal from 'decimal.js'
import { decimal, add, subtract, multiply, divide, pow, sum } from './decimal-utils'

/**
 * Calculate Net Present Value (NPV)
 * Used to determine the value of future cash flows in today's money
 *
 * @param rate - Discount rate (as decimal, e.g., 0.1 for 10%)
 * @param cashFlows - Array of cash flows (first is initial investment, usually negative)
 * @returns NPV as Decimal
 */
export function calculateNPV(
  rate: string | number | Decimal,
  cashFlows: (string | number | Decimal)[]
): Decimal {
  const discountRate = decimal(rate)

  return cashFlows.reduce<Decimal>((npv, cashFlow, index) => {
    const presentValue = divide(decimal(cashFlow), pow(add(1, discountRate), index))
    return add(npv, presentValue)
  }, decimal(0))
}

/**
 * Calculate Internal Rate of Return (IRR)
 * The discount rate that makes NPV = 0
 * Uses Newton-Raphson method for approximation
 *
 * @param cashFlows - Array of cash flows
 * @param guess - Initial guess for IRR (default 0.1 = 10%)
 * @returns IRR as Decimal (as decimal, not percentage)
 */
export function calculateIRR(
  cashFlows: (string | number | Decimal)[],
  guess: number = 0.1
): Decimal {
  const maxIterations = 100
  const tolerance = 0.000001

  let rate = decimal(guess)

  for (let i = 0; i < maxIterations; i++) {
    const npv = calculateNPV(rate, cashFlows)

    // Calculate derivative (dNPV/dRate)
    const derivative = cashFlows.reduce((sum, cashFlow, period) => {
      if (period === 0) return sum
      const term = multiply(
        multiply(-period, decimal(cashFlow)),
        pow(add(1, rate), -(period + 1))
      )
      return add(sum, term)
    }, decimal(0))

    // Newton-Raphson: rate = rate - (NPV / derivative)
    const newRate = subtract(rate, divide(npv, derivative))

    // Check convergence
    if (decimal(newRate).minus(rate).abs().lessThan(tolerance)) {
      return newRate
    }

    rate = newRate
  }

  return rate
}

/**
 * Calculate Compound Annual Growth Rate (CAGR)
 *
 * @param beginningValue - Starting value
 * @param endingValue - Ending value
 * @param years - Number of years
 * @returns CAGR as Decimal (as decimal, not percentage)
 */
export function calculateCAGR(
  beginningValue: string | number | Decimal,
  endingValue: string | number | Decimal,
  years: number
): Decimal {
  const ratio = divide(decimal(endingValue), decimal(beginningValue))
  const exponent = 1 / years
  return subtract(pow(ratio, exponent), 1)
}

/**
 * Calculate loan payment (PMT function)
 *
 * @param principal - Loan amount
 * @param rate - Annual interest rate (as decimal, e.g., 0.05 for 5%)
 * @param periods - Number of payment periods
 * @returns Monthly payment as Decimal
 */
export function calculateLoanPayment(
  principal: string | number | Decimal,
  rate: string | number | Decimal,
  periods: number
): Decimal {
  const p = decimal(principal)
  const r = decimal(rate)

  if (r.isZero()) {
    return divide(p, periods)
  }

  const numerator = multiply(multiply(p, r), pow(add(1, r), periods))
  const denominator = subtract(pow(add(1, r), periods), 1)

  return divide(numerator, denominator)
}

/**
 * Calculate future value with compound interest
 *
 * @param presentValue - Current value
 * @param rate - Growth/interest rate per period (as decimal)
 * @param periods - Number of periods
 * @returns Future value as Decimal
 */
export function calculateFutureValue(
  presentValue: string | number | Decimal,
  rate: string | number | Decimal,
  periods: number
): Decimal {
  return multiply(decimal(presentValue), pow(add(1, decimal(rate)), periods))
}

/**
 * Calculate present value
 *
 * @param futureValue - Future value
 * @param rate - Discount rate per period (as decimal)
 * @param periods - Number of periods
 * @returns Present value as Decimal
 */
export function calculatePresentValue(
  futureValue: string | number | Decimal,
  rate: string | number | Decimal,
  periods: number
): Decimal {
  return divide(decimal(futureValue), pow(add(1, decimal(rate)), periods))
}

/**
 * Generate amortization schedule for a loan
 *
 * @param principal - Loan amount
 * @param annualRate - Annual interest rate (as decimal)
 * @param years - Loan term in years
 * @param frequency - Payment frequency ('monthly' | 'quarterly')
 * @returns Array of payment details
 */
export function generateAmortizationSchedule(
  principal: string | number | Decimal,
  annualRate: string | number | Decimal,
  years: number,
  frequency: 'monthly' | 'quarterly' = 'monthly'
): Array<{
  period: number
  payment: Decimal
  principal: Decimal
  interest: Decimal
  balance: Decimal
}> {
  const periodsPerYear = frequency === 'monthly' ? 12 : 4
  const totalPeriods = years * periodsPerYear
  const periodRate = divide(decimal(annualRate), periodsPerYear)

  const payment = calculateLoanPayment(principal, periodRate, totalPeriods)
  let balance = decimal(principal)

  const schedule = []

  for (let period = 1; period <= totalPeriods; period++) {
    const interest = multiply(balance, periodRate)
    const principalPayment = subtract(payment, interest)
    balance = subtract(balance, principalPayment)

    // Handle final payment rounding
    if (period === totalPeriods) {
      balance = decimal(0)
    }

    schedule.push({
      period,
      payment,
      principal: principalPayment,
      interest,
      balance: balance.greaterThan(0) ? balance : decimal(0),
    })
  }

  return schedule
}

/**
 * Calculate break-even point
 *
 * @param fixedCosts - Fixed costs per period
 * @param pricePerUnit - Price per unit
 * @param variableCostPerUnit - Variable cost per unit
 * @returns Break-even units as Decimal
 */
export function calculateBreakEven(
  fixedCosts: string | number | Decimal,
  pricePerUnit: string | number | Decimal,
  variableCostPerUnit: string | number | Decimal
): Decimal {
  const contributionMargin = subtract(decimal(pricePerUnit), decimal(variableCostPerUnit))
  return divide(decimal(fixedCosts), contributionMargin)
}

/**
 * Calculate gross margin percentage
 *
 * @param revenue - Total revenue
 * @param cogs - Cost of goods sold
 * @returns Gross margin as percentage (0-100)
 */
export function calculateGrossMargin(
  revenue: string | number | Decimal,
  cogs: string | number | Decimal
): Decimal {
  const grossProfit = subtract(decimal(revenue), decimal(cogs))
  return multiply(divide(grossProfit, decimal(revenue)), 100)
}

/**
 * Calculate operating margin percentage
 *
 * @param revenue - Total revenue
 * @param operatingExpenses - Total operating expenses
 * @returns Operating margin as percentage (0-100)
 */
export function calculateOperatingMargin(
  revenue: string | number | Decimal,
  operatingExpenses: string | number | Decimal
): Decimal {
  const operatingIncome = subtract(decimal(revenue), decimal(operatingExpenses))
  return multiply(divide(operatingIncome, decimal(revenue)), 100)
}

/**
 * Calculate net margin percentage
 *
 * @param netIncome - Net income
 * @param revenue - Total revenue
 * @returns Net margin as percentage (0-100)
 */
export function calculateNetMargin(
  netIncome: string | number | Decimal,
  revenue: string | number | Decimal
): Decimal {
  return multiply(divide(decimal(netIncome), decimal(revenue)), 100)
}

/**
 * Calculate return on investment (ROI)
 *
 * @param gain - Gain from investment
 * @param cost - Cost of investment
 * @returns ROI as percentage (0-100)
 */
export function calculateROI(
  gain: string | number | Decimal,
  cost: string | number | Decimal
): Decimal {
  return multiply(divide(decimal(gain), decimal(cost)), 100)
}

/**
 * Calculate payback period in months
 *
 * @param initialInvestment - Initial investment amount
 * @param monthlyCashFlows - Array of monthly cash flows
 * @returns Payback period in months as Decimal
 */
export function calculatePaybackPeriod(
  initialInvestment: string | number | Decimal,
  monthlyCashFlows: (string | number | Decimal)[]
): Decimal {
  let cumulative = decimal(0)
  const investment = decimal(initialInvestment)

  for (let month = 0; month < monthlyCashFlows.length; month++) {
    cumulative = add(cumulative, decimal(monthlyCashFlows[month]))

    if (cumulative.greaterThanOrEqualTo(investment)) {
      // Linear interpolation for fractional month
      const previousCumulative = subtract(cumulative, decimal(monthlyCashFlows[month]))
      const remaining = subtract(investment, previousCumulative)
      const fraction = divide(remaining, decimal(monthlyCashFlows[month]))

      return add(month, fraction)
    }
  }

  // Investment not recovered
  return decimal(-1)
}
