import Decimal from 'decimal.js'
import { addMonths, addYears, differenceInMonths } from 'date-fns'
import {
  decimal,
  add,
  subtract,
  multiply,
  divide,
  sum,
  applyGrowth,
  toCurrency,
} from './decimal-utils'
import {
  calculateLoanPayment,
  generateAmortizationSchedule,
  calculateCAGR,
} from './formulas'
import type { Revenue, Expense, Employee, Loan, Scenario } from '@/lib/db'

/**
 * Result of a single year projection
 */
export interface YearProjection {
  year: number
  startDate: Date
  endDate: Date

  // Revenue
  revenue: Decimal
  recurringRevenue: Decimal
  oneTimeRevenue: Decimal

  // Expenses
  costOfRevenue: Decimal
  salesMarketing: Decimal
  researchDevelopment: Decimal
  generalAdmin: Decimal
  totalExpenses: Decimal

  // Employee costs
  salaries: Decimal
  benefits: Decimal
  payrollTaxes: Decimal
  totalEmployeeCosts: Decimal

  // Loan payments
  loanPrincipalPayments: Decimal
  loanInterestPayments: Decimal
  totalLoanPayments: Decimal

  // Calculated fields
  grossProfit: Decimal
  grossMarginPercent: Decimal
  operatingExpenses: Decimal
  ebitda: Decimal
  ebit: Decimal
  netIncome: Decimal
  netMarginPercent: Decimal

  // Cash flow
  operatingCashFlow: Decimal
  investingCashFlow: Decimal
  financingCashFlow: Decimal
  netCashFlow: Decimal
  cumulativeCashFlow: Decimal

  // Metrics
  employeeCount: number
  burnRate: Decimal
  runway: Decimal | null // months, null if profitable
}

/**
 * Complete financial projection for multiple years
 */
export interface FinancialProjection {
  years: YearProjection[]
  summary: {
    totalYears: number
    totalRevenue: Decimal
    totalExpenses: Decimal
    totalProfit: Decimal
    avgGrossMargin: Decimal
    avgNetMargin: Decimal
    cagr: Decimal
    peakEmployeeCount: number
  }
}

/**
 * Main Financial Calculator Engine
 * Handles all financial projections and calculations
 */
export class FinancialCalculator {
  /**
   * Generate complete financial projection
   */
  static async generateProjection(
    revenues: Revenue[],
    expenses: Expense[],
    employees: Employee[],
    loans: Loan[],
    scenario: Scenario,
    startDate: Date,
    years: number
  ): Promise<FinancialProjection> {
    const yearProjections: YearProjection[] = []
    let cumulativeCashFlow = decimal(0)

    // Apply scenario assumptions
    const assumptions = scenario.assumptions as Record<string, number>
    const revenueGrowthMultiplier = decimal(assumptions.revenueGrowthRate ?? 0).plus(100).dividedBy(100)
    const churnMultiplier = decimal(1).minus(decimal(assumptions.churnRate ?? 0).dividedBy(100))

    for (let year = 0; year < years; year++) {
      const yearStart = addYears(startDate, year)
      const yearEnd = addYears(yearStart, 1)

      // Calculate revenue for this year
      const revenueData = this.calculateYearRevenue(
        revenues,
        yearStart,
        yearEnd,
        year,
        revenueGrowthMultiplier,
        churnMultiplier
      )

      // Calculate expenses for this year
      const expenseData = this.calculateYearExpenses(
        expenses,
        yearStart,
        yearEnd,
        year,
        revenueData.revenue
      )

      // Calculate employee costs
      const employeeData = this.calculateEmployeeCosts(employees, yearStart, yearEnd)

      // Calculate loan payments
      const loanData = this.calculateLoanPayments(loans, yearStart, yearEnd)

      // Calculate derived metrics
      const totalExpenses = add(
        expenseData.totalExpenses,
        employeeData.totalEmployeeCosts,
        loanData.loanInterestPayments
      )

      const grossProfit = subtract(revenueData.revenue, expenseData.costOfRevenue)
      const grossMarginPercent = revenueData.revenue.greaterThan(0)
        ? multiply(divide(grossProfit, revenueData.revenue), 100)
        : decimal(0)

      const operatingExpenses = add(
        expenseData.salesMarketing,
        expenseData.researchDevelopment,
        expenseData.generalAdmin
      )

      const ebitda = subtract(grossProfit, operatingExpenses)
      const ebit = subtract(ebitda, decimal(0)) // No depreciation for now

      const netIncome = subtract(subtract(ebit, loanData.loanInterestPayments), decimal(0)) // No taxes for now

      const netMarginPercent = revenueData.revenue.greaterThan(0)
        ? multiply(divide(netIncome, revenueData.revenue), 100)
        : decimal(0)

      // Cash flow calculations (indirect method)
      const operatingCashFlow = netIncome // Simplified: no working capital changes yet
      const investingCashFlow = decimal(0) // No capital expenditures yet
      const financingCashFlow = subtract(decimal(0), loanData.loanPrincipalPayments)

      const netCashFlow = add(operatingCashFlow, investingCashFlow, financingCashFlow)
      cumulativeCashFlow = add(cumulativeCashFlow, netCashFlow)

      // Calculate runway (months of cash remaining)
      const monthlyBurn = divide(netCashFlow, 12)
      const runway =
        monthlyBurn.lessThan(0) && cumulativeCashFlow.greaterThan(0)
          ? divide(cumulativeCashFlow, monthlyBurn.abs())
          : null

      yearProjections.push({
        year: year + 1,
        startDate: yearStart,
        endDate: yearEnd,
        ...revenueData,
        ...expenseData,
        ...employeeData,
        ...loanData,
        totalExpenses,
        grossProfit,
        grossMarginPercent,
        operatingExpenses,
        ebitda,
        ebit,
        netIncome,
        netMarginPercent,
        operatingCashFlow,
        investingCashFlow,
        financingCashFlow,
        netCashFlow,
        cumulativeCashFlow,
        burnRate: monthlyBurn.abs(),
        runway,
      })
    }

    // Calculate summary
    const totalRevenue = sum(yearProjections.map(y => y.revenue))
    const totalExpenses = sum(yearProjections.map(y => y.totalExpenses))
    const totalProfit = sum(yearProjections.map(y => y.netIncome))
    const avgGrossMargin = divide(
      sum(yearProjections.map(y => y.grossMarginPercent)),
      years
    )
    const avgNetMargin = divide(
      sum(yearProjections.map(y => y.netMarginPercent)),
      years
    )

    const firstYearRevenue = yearProjections[0]?.revenue ?? decimal(0)
    const lastYearRevenue = yearProjections[years - 1]?.revenue ?? decimal(0)
    const cagr =
      firstYearRevenue.greaterThan(0) && years > 1
        ? multiply(calculateCAGR(firstYearRevenue, lastYearRevenue, years), 100)
        : decimal(0)

    const peakEmployeeCount = Math.max(...yearProjections.map(y => y.employeeCount))

    return {
      years: yearProjections,
      summary: {
        totalYears: years,
        totalRevenue,
        totalExpenses,
        totalProfit,
        avgGrossMargin,
        avgNetMargin,
        cagr,
        peakEmployeeCount,
      },
    }
  }

  /**
   * Calculate revenue for a specific year
   */
  private static calculateYearRevenue(
    revenues: Revenue[],
    yearStart: Date,
    yearEnd: Date,
    yearIndex: number,
    growthMultiplier: Decimal,
    churnMultiplier: Decimal
  ) {
    let recurringRevenue = decimal(0)
    let oneTimeRevenue = decimal(0)

    for (const revenue of revenues) {
      // Check if revenue is active in this period
      const revenueStart = new Date(revenue.startDate)
      const revenueEnd = revenue.endDate ? new Date(revenue.endDate) : yearEnd

      if (revenueStart > yearEnd || revenueEnd < yearStart) {
        continue // Revenue not active in this period
      }

      // Calculate base amount for the year
      let yearAmount = multiply(decimal(revenue.monthlyAmount), 12)

      // Apply growth for recurring revenue
      if (revenue.type === 'recurring' && yearIndex > 0) {
        // Apply compound growth
        yearAmount = multiply(yearAmount, growthMultiplier.pow(yearIndex))
        // Apply churn
        yearAmount = multiply(yearAmount, churnMultiplier.pow(yearIndex))
      }

      // Apply revenue-specific growth rate
      if (decimal(revenue.growthRate).greaterThan(0)) {
        const specificGrowth = decimal(1).plus(decimal(revenue.growthRate).dividedBy(100))
        yearAmount = multiply(yearAmount, specificGrowth.pow(yearIndex))
      }

      if (revenue.type === 'recurring') {
        recurringRevenue = add(recurringRevenue, yearAmount)
      } else {
        // One-time revenue only in the first applicable year
        const monthsSinceStart = differenceInMonths(yearStart, revenueStart)
        if (monthsSinceStart >= 0 && monthsSinceStart < 12) {
          oneTimeRevenue = add(oneTimeRevenue, yearAmount)
        }
      }
    }

    return {
      revenue: add(recurringRevenue, oneTimeRevenue),
      recurringRevenue,
      oneTimeRevenue,
    }
  }

  /**
   * Calculate expenses for a specific year
   */
  private static calculateYearExpenses(
    expenses: Expense[],
    yearStart: Date,
    yearEnd: Date,
    yearIndex: number,
    yearRevenue: Decimal
  ) {
    let costOfRevenue = decimal(0)
    let salesMarketing = decimal(0)
    let researchDevelopment = decimal(0)
    let generalAdmin = decimal(0)

    for (const expense of expenses) {
      const expenseStart = new Date(expense.startDate)
      const expenseEnd = expense.endDate ? new Date(expense.endDate) : yearEnd

      if (expenseStart > yearEnd || expenseEnd < yearStart) {
        continue
      }

      let yearAmount = decimal(expense.amount)

      // Convert to annual based on frequency
      if (expense.frequency === 'monthly') {
        yearAmount = multiply(yearAmount, 12)
      } else if (expense.frequency === 'quarterly') {
        yearAmount = multiply(yearAmount, 4)
      } else if (expense.frequency === 'one-time') {
        const monthsSinceStart = differenceInMonths(yearStart, expenseStart)
        if (monthsSinceStart < 0 || monthsSinceStart >= 12) {
          continue // One-time expense not in this year
        }
      }

      // Apply scaling factor
      if (expense.scalingFactor === 'revenue' && yearRevenue.greaterThan(0)) {
        // Scale proportionally with revenue growth
        const scaleFactor = decimal(1).plus(multiply(yearIndex, 0.1)) // 10% per year example
        yearAmount = multiply(yearAmount, scaleFactor)
      }

      // Add to appropriate category
      switch (expense.category) {
        case 'cost_of_revenue':
          costOfRevenue = add(costOfRevenue, yearAmount)
          break
        case 'sales_marketing':
          salesMarketing = add(salesMarketing, yearAmount)
          break
        case 'r_and_d':
          researchDevelopment = add(researchDevelopment, yearAmount)
          break
        case 'general_admin':
          generalAdmin = add(generalAdmin, yearAmount)
          break
      }
    }

    return {
      costOfRevenue,
      salesMarketing,
      researchDevelopment,
      generalAdmin,
      totalExpenses: add(costOfRevenue, salesMarketing, researchDevelopment, generalAdmin),
    }
  }

  /**
   * Calculate employee costs for a specific year
   */
  private static calculateEmployeeCosts(
    employees: Employee[],
    yearStart: Date,
    yearEnd: Date
  ) {
    let salaries = decimal(0)
    let benefits = decimal(0)
    let employeeCount = 0

    for (const employee of employees) {
      const empStart = new Date(employee.startDate)
      const empEnd = employee.endDate ? new Date(employee.endDate) : yearEnd

      if (empStart > yearEnd || empEnd < yearStart) {
        continue
      }

      // Calculate months active in this year
      const activeStart = empStart > yearStart ? empStart : yearStart
      const activeEnd = empEnd < yearEnd ? empEnd : yearEnd
      const monthsActive = Math.max(1, differenceInMonths(activeEnd, activeStart) + 1)

      const monthlySalary = divide(decimal(employee.baseSalary), 12)
      const monthlyBenefits = divide(decimal(employee.benefits), 12)

      salaries = add(salaries, multiply(monthlySalary, monthsActive))
      benefits = add(benefits, multiply(monthlyBenefits, monthsActive))

      if (monthsActive >= 12) {
        employeeCount++
      }
    }

    // Payroll taxes (employer portion, ~7.65% in US)
    const payrollTaxes = multiply(salaries, 0.0765)

    return {
      salaries,
      benefits,
      payrollTaxes,
      totalEmployeeCosts: add(salaries, benefits, payrollTaxes),
      employeeCount,
    }
  }

  /**
   * Calculate loan payments for a specific year
   */
  private static calculateLoanPayments(loans: Loan[], yearStart: Date, yearEnd: Date) {
    let loanPrincipalPayments = decimal(0)
    let loanInterestPayments = decimal(0)

    for (const loan of loans) {
      const loanStart = new Date(loan.originationDate)
      const loanEnd = new Date(loan.maturityDate)

      if (loanStart > yearEnd || loanEnd < yearStart) {
        continue
      }

      // Generate amortization schedule
      const years = differenceInMonths(loanEnd, loanStart) / 12
      const schedule = generateAmortizationSchedule(
        loan.principal,
        loan.interestRate,
        years,
        loan.paymentFrequency
      )

      // Sum payments for this year
      for (const payment of schedule) {
        const paymentDate = addMonths(
          loanStart,
          payment.period * (loan.paymentFrequency === 'monthly' ? 1 : 3)
        )

        if (paymentDate >= yearStart && paymentDate <= yearEnd) {
          loanPrincipalPayments = add(loanPrincipalPayments, payment.principal)
          loanInterestPayments = add(loanInterestPayments, payment.interest)
        }
      }
    }

    return {
      loanPrincipalPayments,
      loanInterestPayments,
      totalLoanPayments: add(loanPrincipalPayments, loanInterestPayments),
    }
  }
}
