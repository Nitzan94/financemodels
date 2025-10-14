import type { Decimal } from 'decimal.js'

/**
 * Financial statement periods
 */
export type Period = 'monthly' | 'quarterly' | 'annual'

/**
 * Expense categories matching database schema
 */
export type ExpenseCategory = 'cost_of_revenue' | 'sales_marketing' | 'r_and_d' | 'general_admin'

/**
 * Employee departments
 */
export type Department = 'engineering' | 'sales' | 'marketing' | 'admin'

/**
 * Scenario types
 */
export type ScenarioType = 'base' | 'best' | 'worst' | 'custom'

/**
 * Scaling factors for expenses
 */
export type ScalingFactor = 'revenue' | 'employees' | 'users' | 'fixed'

/**
 * Revenue types
 */
export type RevenueType = 'recurring' | 'one-time'

/**
 * Payment frequencies
 */
export type PaymentFrequency = 'monthly' | 'quarterly' | 'annual'

/**
 * Scenario assumptions
 */
export interface ScenarioAssumptions {
  // Revenue assumptions
  revenueGrowthRate?: number // Percentage
  churnRate?: number // Percentage
  averageRevenuePerUser?: number

  // Cost assumptions
  cacRatio?: number // Customer Acquisition Cost as % of revenue
  hostingCostPerUser?: number
  employeeGrowthRate?: number // Percentage

  // Financial assumptions
  interestRate?: number // Percentage
  taxRate?: number // Percentage

  // Macroeconomic
  inflationRate?: number // Percentage

  // SaaS specific
  nrr?: number // Net Revenue Retention
  ltv?: number // Lifetime Value
  cac?: number // Customer Acquisition Cost
}

/**
 * Cash Flow Statement structure
 */
export interface CashFlowStatement {
  period: string
  year: number

  // Operating Activities
  netIncome: Decimal
  depreciation: Decimal
  amortization: Decimal
  changesInWorkingCapital: Decimal
  operatingCashFlow: Decimal

  // Investing Activities
  capitalExpenditures: Decimal
  investingCashFlow: Decimal

  // Financing Activities
  debtProceeds: Decimal
  debtRepayment: Decimal
  equityProceeds: Decimal
  dividendsPaid: Decimal
  financingCashFlow: Decimal

  // Summary
  netCashFlow: Decimal
  beginningCash: Decimal
  endingCash: Decimal
}

/**
 * Profit & Loss Statement structure
 */
export interface ProfitLossStatement {
  period: string
  year: number

  // Revenue
  recurringRevenue: Decimal
  oneTimeRevenue: Decimal
  totalRevenue: Decimal

  // Cost of Revenue
  costOfRevenue: Decimal
  grossProfit: Decimal
  grossMarginPercent: Decimal

  // Operating Expenses
  salesMarketing: Decimal
  researchDevelopment: Decimal
  generalAdmin: Decimal
  totalOperatingExpenses: Decimal

  // Operating Income
  ebitda: Decimal
  depreciation: Decimal
  ebit: Decimal

  // Other Income/Expenses
  interestExpense: Decimal
  interestIncome: Decimal
  otherExpenses: Decimal

  // Net Income
  incomeBeforeTaxes: Decimal
  taxes: Decimal
  netIncome: Decimal
  netMarginPercent: Decimal
}

/**
 * Balance Sheet structure
 */
export interface BalanceSheet {
  period: string
  year: number

  // Assets
  cash: Decimal
  accountsReceivable: Decimal
  inventory: Decimal
  prepaidExpenses: Decimal
  currentAssets: Decimal

  fixedAssets: Decimal
  accumulatedDepreciation: Decimal
  netFixedAssets: Decimal
  intangibleAssets: Decimal
  totalAssets: Decimal

  // Liabilities
  accountsPayable: Decimal
  accruedExpenses: Decimal
  deferredRevenue: Decimal
  shortTermDebt: Decimal
  currentLiabilities: Decimal

  longTermDebt: Decimal
  totalLiabilities: Decimal

  // Equity
  commonStock: Decimal
  retainedEarnings: Decimal
  totalEquity: Decimal

  // Check
  totalLiabilitiesAndEquity: Decimal
}

/**
 * SaaS specific metrics
 */
export interface SaaSMetrics {
  // Revenue Metrics
  mrr: Decimal
  arr: Decimal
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
 * Cohort analysis data
 */
export interface Cohort {
  cohortMonth: Date
  customers: number
  initialMRR: Decimal

  retention: {
    month1: Decimal
    month3: Decimal
    month6: Decimal
    month12: Decimal
    month24?: Decimal
  }

  revenueRetention: {
    month1: Decimal
    month3: Decimal
    month6: Decimal
    month12: Decimal
    month24?: Decimal
  }
}

/**
 * Financial ratios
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

  // Leverage Ratios
  debtToEquity: Decimal
  debtToAssets: Decimal
  interestCoverage: Decimal
}

/**
 * Valuation metrics
 */
export interface ValuationMetrics {
  // Revenue Multiples
  revenueMultiple: Decimal
  arrMultiple: Decimal

  // Earnings Multiples
  ebitdaMultiple: Decimal
  peRatio: Decimal

  // DCF Valuation
  enterpriseValue: Decimal
  equityValue: Decimal
  sharePrice: Decimal

  // Per Share Metrics
  revenuePerShare: Decimal
  earningsPerShare: Decimal
  bookValuePerShare: Decimal
}
