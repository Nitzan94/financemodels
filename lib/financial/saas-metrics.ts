import Decimal from 'decimal.js'
import { decimal, add, subtract, multiply, divide, toNumber } from './decimal-utils'
import type { YearProjection } from './calculator'

/**
 * SaaS Metrics Calculator
 * Calculates key SaaS business metrics from financial projections
 */

export interface SaaSMetrics {
  // Revenue Metrics
  mrr: Decimal // Monthly Recurring Revenue
  arr: Decimal // Annual Recurring Revenue
  arpa: Decimal // Average Revenue Per Account

  // Growth Metrics
  mrrGrowthRate: Decimal
  newMRR: Decimal
  expansionMRR: Decimal
  contractionMRR: Decimal
  churnedMRR: Decimal
  netNewMRR: Decimal
  quickRatio: Decimal // (New + Expansion) / (Contraction + Churn)

  // Customer Metrics
  customers: number
  newCustomers: number
  churnedCustomers: number
  netNewCustomers: number
  customerChurnRate: Decimal

  // Unit Economics
  cac: Decimal // Customer Acquisition Cost
  ltv: Decimal // Lifetime Value
  ltvCacRatio: Decimal // Should be > 3
  cacPaybackMonths: Decimal // Should be < 12

  // Efficiency Metrics
  grossMargin: Decimal // Should be > 70%
  burnMultiple: Decimal // Net Burn / Net New ARR
  magicNumber: Decimal // Net New ARR / S&M Spend
  ruleOf40: Decimal // Growth Rate + Profit Margin

  // Retention
  logoRetention: Decimal // % customers retained
  netRevenueRetention: Decimal // Should be > 100%

  // Runway
  cashBalance: Decimal
  monthlyBurn: Decimal
  runwayMonths: Decimal
}

/**
 * Calculate comprehensive SaaS metrics from year projection
 */
export function calculateSaaSMetrics(
  currentYear: YearProjection,
  previousYear: YearProjection | null,
  customerCount: number = 0,
  previousCustomerCount: number = 0
): SaaSMetrics {
  // Basic Revenue Metrics
  const mrr = divide(currentYear.recurringRevenue, 12)
  const arr = multiply(mrr, 12)
  const arpa = customerCount > 0 ? divide(arr, customerCount) : decimal(0)

  // Growth Metrics
  let mrrGrowthRate = decimal(0)
  let newMRR = mrr
  let expansionMRR = decimal(0)
  let contractionMRR = decimal(0)
  let churnedMRR = decimal(0)

  if (previousYear) {
    const previousMRR = divide(previousYear.recurringRevenue, 12)
    mrrGrowthRate = previousMRR.greaterThan(0)
      ? multiply(divide(subtract(mrr, previousMRR), previousMRR), 100)
      : decimal(0)

    // Simplified growth breakdown (in real app, would track per-customer)
    const mrrChange = subtract(mrr, previousMRR)
    if (mrrChange.greaterThan(0)) {
      newMRR = multiply(mrrChange, 0.7) // Assume 70% from new
      expansionMRR = multiply(mrrChange, 0.3) // 30% from expansion
    } else {
      contractionMRR = multiply(mrrChange.abs(), 0.6)
      churnedMRR = multiply(mrrChange.abs(), 0.4)
    }
  }

  const netNewMRR = add(
    add(newMRR, expansionMRR),
    subtract(decimal(0), add(contractionMRR, churnedMRR))
  )

  const quickRatio = add(contractionMRR, churnedMRR).greaterThan(0)
    ? divide(add(newMRR, expansionMRR), add(contractionMRR, churnedMRR))
    : decimal(0)

  // Customer Metrics
  const newCustomers = previousCustomerCount > 0
    ? Math.max(0, customerCount - previousCustomerCount)
    : customerCount
  const churnedCustomers = previousCustomerCount > 0
    ? Math.max(0, previousCustomerCount - customerCount + newCustomers)
    : 0
  const netNewCustomers = newCustomers - churnedCustomers
  const customerChurnRate = previousCustomerCount > 0
    ? multiply(divide(churnedCustomers, previousCustomerCount), 100)
    : decimal(0)

  // Unit Economics
  const cac = currentYear.salesMarketing.greaterThan(0) && newCustomers > 0
    ? divide(currentYear.salesMarketing, newCustomers)
    : decimal(0)

  // LTV = ARPA / Churn Rate (simplified)
  const monthlyChurnRate = divide(customerChurnRate, 12)
  const ltv = monthlyChurnRate.greaterThan(0) && arpa.greaterThan(0)
    ? divide(arpa, divide(monthlyChurnRate, 100))
    : multiply(arpa, 36) // Default to 3 years if no churn

  const ltvCacRatio = cac.greaterThan(0) ? divide(ltv, cac) : decimal(0)

  // CAC Payback = CAC / (ARPA * Gross Margin)
  const monthlyARPA = divide(arpa, 12)
  const grossMarginDecimal = divide(currentYear.grossMarginPercent, 100)
  const cacPaybackMonths = monthlyARPA.greaterThan(0) && grossMarginDecimal.greaterThan(0)
    ? divide(cac, multiply(monthlyARPA, grossMarginDecimal))
    : decimal(0)

  // Efficiency Metrics
  const grossMargin = currentYear.grossMarginPercent

  // Burn Multiple = Net Burn / Net New ARR
  const netBurn = currentYear.netIncome.lessThan(0) ? currentYear.netIncome.abs() : decimal(0)
  const burnMultiple = netNewMRR.greaterThan(0)
    ? divide(divide(netBurn, 12), netNewMRR)
    : decimal(0)

  // Magic Number = Net New ARR / S&M Spend
  const netNewARR = multiply(netNewMRR, 12)
  const magicNumber = currentYear.salesMarketing.greaterThan(0)
    ? divide(netNewARR, currentYear.salesMarketing)
    : decimal(0)

  // Rule of 40 = Revenue Growth Rate + Profit Margin
  const profitMargin = currentYear.netMarginPercent
  const ruleOf40 = add(mrrGrowthRate, profitMargin)

  // Retention
  const logoRetention = previousCustomerCount > 0
    ? multiply(
        divide(customerCount - newCustomers, previousCustomerCount),
        100
      )
    : decimal(100)

  // NRR = (MRR - Churned MRR - Contraction MRR + Expansion MRR) / Previous MRR
  const netRevenueRetention = previousYear
    ? multiply(
        divide(
          add(
            subtract(mrr, add(churnedMRR, contractionMRR)),
            expansionMRR
          ),
          divide(previousYear.recurringRevenue, 12)
        ),
        100
      )
    : decimal(100)

  // Runway
  const cashBalance = currentYear.cumulativeCashFlow
  const monthlyBurn = divide(currentYear.netCashFlow, 12).abs()
  const runwayMonths = monthlyBurn.greaterThan(0) && cashBalance.greaterThan(0)
    ? divide(cashBalance, monthlyBurn)
    : decimal(999) // Infinite runway if profitable

  return {
    mrr,
    arr,
    arpa,
    mrrGrowthRate,
    newMRR,
    expansionMRR,
    contractionMRR,
    churnedMRR,
    netNewMRR,
    quickRatio,
    customers: customerCount,
    newCustomers,
    churnedCustomers,
    netNewCustomers,
    customerChurnRate,
    cac,
    ltv,
    ltvCacRatio,
    cacPaybackMonths,
    grossMargin,
    burnMultiple,
    magicNumber,
    ruleOf40,
    logoRetention,
    netRevenueRetention,
    cashBalance,
    monthlyBurn,
    runwayMonths,
  }
}

/**
 * Calculate financial ratios
 */
export interface FinancialRatios {
  // Profitability Ratios
  grossMargin: Decimal
  operatingMargin: Decimal
  netMargin: Decimal
  returnOnAssets: Decimal
  returnOnEquity: Decimal

  // Liquidity Ratios
  currentRatio: Decimal
  quickRatio: Decimal
  cashRatio: Decimal

  // Efficiency Ratios
  assetTurnover: Decimal
  inventoryTurnover: Decimal
  receivablesTurnover: Decimal
}

export function calculateFinancialRatios(
  year: YearProjection,
  totalAssets: Decimal = decimal(1000000),
  totalEquity: Decimal = decimal(500000),
  currentAssets: Decimal = decimal(300000),
  currentLiabilities: Decimal = decimal(100000)
): FinancialRatios {
  // Profitability Ratios
  const grossMargin = year.grossMarginPercent
  const operatingMargin = year.revenue.greaterThan(0)
    ? multiply(divide(year.ebitda, year.revenue), 100)
    : decimal(0)
  const netMargin = year.netMarginPercent

  const returnOnAssets = totalAssets.greaterThan(0)
    ? multiply(divide(year.netIncome, totalAssets), 100)
    : decimal(0)

  const returnOnEquity = totalEquity.greaterThan(0)
    ? multiply(divide(year.netIncome, totalEquity), 100)
    : decimal(0)

  // Liquidity Ratios
  const currentRatio = currentLiabilities.greaterThan(0)
    ? divide(currentAssets, currentLiabilities)
    : decimal(0)

  const cash = year.cumulativeCashFlow
  const quickRatio = currentLiabilities.greaterThan(0)
    ? divide(cash, currentLiabilities)
    : decimal(0)

  const cashRatio = currentLiabilities.greaterThan(0)
    ? divide(cash, currentLiabilities)
    : decimal(0)

  // Efficiency Ratios
  const assetTurnover = totalAssets.greaterThan(0)
    ? divide(year.revenue, totalAssets)
    : decimal(0)

  // Simplified - would need inventory and receivables data
  const inventoryTurnover = decimal(0)
  const receivablesTurnover = decimal(0)

  return {
    grossMargin,
    operatingMargin,
    netMargin,
    returnOnAssets,
    returnOnEquity,
    currentRatio,
    quickRatio,
    cashRatio,
    assetTurnover,
    inventoryTurnover,
    receivablesTurnover,
  }
}

/**
 * Benchmark comparison for SaaS metrics
 */
export interface MetricBenchmark {
  value: Decimal
  benchmark: number
  status: 'excellent' | 'good' | 'warning' | 'poor'
  description: string
}

export function benchmarkSaaSMetrics(metrics: SaaSMetrics): Record<string, MetricBenchmark> {
  return {
    ltvCacRatio: {
      value: metrics.ltvCacRatio,
      benchmark: 3,
      status: toNumber(metrics.ltvCacRatio) >= 3 ? 'excellent' :
              toNumber(metrics.ltvCacRatio) >= 2 ? 'good' :
              toNumber(metrics.ltvCacRatio) >= 1 ? 'warning' : 'poor',
      description: 'Should be > 3x for healthy SaaS',
    },
    cacPaybackMonths: {
      value: metrics.cacPaybackMonths,
      benchmark: 12,
      status: toNumber(metrics.cacPaybackMonths) <= 12 ? 'excellent' :
              toNumber(metrics.cacPaybackMonths) <= 18 ? 'good' :
              toNumber(metrics.cacPaybackMonths) <= 24 ? 'warning' : 'poor',
      description: 'Should be < 12 months',
    },
    grossMargin: {
      value: metrics.grossMargin,
      benchmark: 70,
      status: toNumber(metrics.grossMargin) >= 70 ? 'excellent' :
              toNumber(metrics.grossMargin) >= 60 ? 'good' :
              toNumber(metrics.grossMargin) >= 50 ? 'warning' : 'poor',
      description: 'Should be > 70% for SaaS',
    },
    netRevenueRetention: {
      value: metrics.netRevenueRetention,
      benchmark: 100,
      status: toNumber(metrics.netRevenueRetention) >= 110 ? 'excellent' :
              toNumber(metrics.netRevenueRetention) >= 100 ? 'good' :
              toNumber(metrics.netRevenueRetention) >= 90 ? 'warning' : 'poor',
      description: 'Should be > 100% (net expansion)',
    },
    ruleOf40: {
      value: metrics.ruleOf40,
      benchmark: 40,
      status: toNumber(metrics.ruleOf40) >= 40 ? 'excellent' :
              toNumber(metrics.ruleOf40) >= 30 ? 'good' :
              toNumber(metrics.ruleOf40) >= 20 ? 'warning' : 'poor',
      description: 'Growth + Margin should be > 40%',
    },
  }
}
