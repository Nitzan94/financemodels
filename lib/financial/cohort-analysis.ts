import Decimal from 'decimal.js'
import { decimal, divide, multiply, subtract, add } from './decimal-utils'
import type { YearProjection } from './calculator'

/**
 * Cohort data for a specific time period
 */
export interface CohortData {
  cohortName: string
  cohortDate: Date
  initialCustomers: number
  initialRevenue: Decimal
  periods: CohortPeriod[]
}

/**
 * Performance metrics for a cohort in a specific period
 */
export interface CohortPeriod {
  periodNumber: number // 0 = cohort start, 1 = 1 month later, etc.
  periodDate: Date
  customers: number
  revenue: Decimal
  retentionRate: Decimal // Percentage of original customers retained
  revenueRetentionRate: Decimal // Percentage of original revenue retained
  churnRate: Decimal // Percentage of customers lost from previous period
  revenueChurnRate: Decimal // Percentage of revenue lost from previous period
}

/**
 * Aggregated cohort analysis results
 */
export interface CohortAnalysis {
  cohorts: CohortData[]
  summary: {
    avgRetentionRate: Decimal
    avgRevenueRetention: Decimal
    avgChurnRate: Decimal
    lifetimeValue: Decimal
    paybackPeriods: number
  }
}

/**
 * Cohort Analysis Calculator
 * Analyzes customer behavior and retention patterns over time
 */
export class CohortAnalyzer {
  /**
   * Generate cohort analysis from projection data
   */
  static analyzeCohorts(
    projections: YearProjection[],
    initialCustomers: number,
    avgCAC: number,
    cohortPeriodMonths: number = 3 // Quarter by default
  ): CohortAnalysis {
    const cohorts: CohortData[] = []

    // Create cohorts based on projection periods
    for (let i = 0; i < projections.length; i++) {
      const projection = projections[i]
      const cohortDate = projection.startDate
      const monthlyRevenue = divide(projection.recurringRevenue, 12)

      // Calculate initial customers for this cohort (proportional to revenue growth)
      const cohortCustomers = i === 0
        ? initialCustomers
        : Math.round(initialCustomers * (1 + i * 0.1)) // 10% growth per year

      const cohortInitialRevenue = multiply(monthlyRevenue, cohortPeriodMonths)

      // Generate periods for this cohort
      const periods = this.generateCohortPeriods(
        cohortCustomers,
        cohortInitialRevenue,
        cohortDate,
        projections.slice(i), // Future projections
        cohortPeriodMonths
      )

      cohorts.push({
        cohortName: `Year ${projection.year}`,
        cohortDate,
        initialCustomers: cohortCustomers,
        initialRevenue: cohortInitialRevenue,
        periods,
      })
    }

    // Calculate summary metrics
    const summary = this.calculateCohortSummary(cohorts, avgCAC)

    return { cohorts, summary }
  }

  /**
   * Generate period-by-period data for a cohort
   */
  private static generateCohortPeriods(
    initialCustomers: number,
    initialRevenue: Decimal,
    cohortDate: Date,
    futureProjections: YearProjection[],
    periodMonths: number
  ): CohortPeriod[] {
    const periods: CohortPeriod[] = []
    const maxPeriods = Math.min(futureProjections.length * (12 / periodMonths), 12)

    // Assume gradual churn over time
    const baseChurnRate = 0.05 // 5% per period base
    const churnDecay = 0.98 // Churn improves slightly over time

    let currentCustomers = initialCustomers
    let currentRevenue = initialRevenue

    for (let period = 0; period < maxPeriods; period++) {
      // Calculate retention metrics
      const retentionRate = multiply(
        divide(decimal(currentCustomers), decimal(initialCustomers)),
        100
      )

      const revenueRetentionRate = divide(currentRevenue, initialRevenue).times(100)

      // Calculate churn for next period
      const periodChurnRate = decimal(baseChurnRate * Math.pow(churnDecay, period))
      const churnedCustomers = Math.floor(currentCustomers * periodChurnRate.toNumber())
      const churnedRevenue = multiply(currentRevenue, periodChurnRate)

      const churnRate = currentCustomers > 0
        ? multiply(divide(decimal(churnedCustomers), decimal(currentCustomers)), 100)
        : decimal(0)

      const revenueChurnRate = currentRevenue.greaterThan(0)
        ? multiply(divide(churnedRevenue, currentRevenue), 100)
        : decimal(0)

      // Store period data
      const periodDate = new Date(cohortDate)
      periodDate.setMonth(periodDate.getMonth() + period * periodMonths)

      periods.push({
        periodNumber: period,
        periodDate,
        customers: currentCustomers,
        revenue: currentRevenue,
        retentionRate,
        revenueRetentionRate,
        churnRate,
        revenueChurnRate,
      })

      // Update for next period
      currentCustomers -= churnedCustomers
      currentRevenue = subtract(currentRevenue, churnedRevenue)

      // Add expansion revenue (some customers increase spending)
      const expansionRate = 1.02 // 2% expansion
      currentRevenue = multiply(currentRevenue, expansionRate)

      if (currentCustomers <= 0) break
    }

    return periods
  }

  /**
   * Calculate aggregate cohort metrics
   */
  private static calculateCohortSummary(
    cohorts: CohortData[],
    avgCAC: number
  ): CohortAnalysis['summary'] {
    if (cohorts.length === 0) {
      return {
        avgRetentionRate: decimal(0),
        avgRevenueRetention: decimal(0),
        avgChurnRate: decimal(0),
        lifetimeValue: decimal(0),
        paybackPeriods: 0,
      }
    }

    // Calculate average retention rate (at 6-month mark)
    let totalRetention = decimal(0)
    let totalRevenueRetention = decimal(0)
    let totalChurn = decimal(0)
    let validCohorts = 0

    for (const cohort of cohorts) {
      // Use 2nd period (6 months) if available
      const period = cohort.periods[2] || cohort.periods[cohort.periods.length - 1]
      if (period) {
        totalRetention = add(totalRetention, period.retentionRate)
        totalRevenueRetention = add(totalRevenueRetention, period.revenueRetentionRate)
        totalChurn = add(totalChurn, period.churnRate)
        validCohorts++
      }
    }

    const avgRetentionRate = validCohorts > 0
      ? divide(totalRetention, validCohorts)
      : decimal(0)

    const avgRevenueRetention = validCohorts > 0
      ? divide(totalRevenueRetention, validCohorts)
      : decimal(0)

    const avgChurnRate = validCohorts > 0
      ? divide(totalChurn, validCohorts)
      : decimal(0)

    // Calculate average LTV from cohort data
    let totalLTV = decimal(0)
    for (const cohort of cohorts) {
      const totalCohortRevenue = cohort.periods.reduce(
        (sum, period) => add(sum, period.revenue),
        decimal(0)
      )
      const avgRevenuePerCustomer = divide(totalCohortRevenue, decimal(cohort.initialCustomers))
      totalLTV = add(totalLTV, avgRevenuePerCustomer)
    }

    const lifetimeValue = divide(totalLTV, cohorts.length)

    // Calculate payback periods (how many periods to recover CAC)
    const avgMonthlyRevenuePerCustomer = divide(
      cohorts[0]?.initialRevenue || decimal(0),
      decimal(cohorts[0]?.initialCustomers || 1)
    ).dividedBy(3) // Convert quarterly to monthly

    const paybackPeriods = avgMonthlyRevenuePerCustomer.greaterThan(0)
      ? Math.ceil(divide(decimal(avgCAC), avgMonthlyRevenuePerCustomer).toNumber())
      : 0

    return {
      avgRetentionRate,
      avgRevenueRetention,
      avgChurnRate,
      lifetimeValue,
      paybackPeriods,
    }
  }

  /**
   * Generate cohort retention heatmap data
   */
  static generateRetentionHeatmap(cohorts: CohortData[]): number[][] {
    const maxPeriods = Math.max(...cohorts.map(c => c.periods.length))
    const heatmap: number[][] = []

    for (const cohort of cohorts) {
      const row: number[] = []
      for (let i = 0; i < maxPeriods; i++) {
        const period = cohort.periods[i]
        row.push(period ? period.retentionRate.toNumber() : 0)
      }
      heatmap.push(row)
    }

    return heatmap
  }

  /**
   * Calculate Net Revenue Retention (NRR) from cohort data
   */
  static calculateNRR(cohortData: CohortData, periodNumber: number): Decimal {
    if (periodNumber >= cohortData.periods.length || periodNumber < 1) {
      return decimal(100)
    }

    const currentPeriod = cohortData.periods[periodNumber]
    const previousPeriod = cohortData.periods[periodNumber - 1]

    if (!currentPeriod || !previousPeriod || previousPeriod.revenue.isZero()) {
      return decimal(100)
    }

    return multiply(
      divide(currentPeriod.revenue, previousPeriod.revenue),
      100
    )
  }
}
