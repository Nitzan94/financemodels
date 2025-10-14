import * as XLSX from 'xlsx'
import type { FinancialProjection, YearProjection } from '@/lib/financial/calculator'
import type { SaaSMetrics } from '@/lib/financial/saas-metrics'
import type { CohortAnalysis } from '@/lib/financial/cohort-analysis'
import type { Model, Revenue, Expense, Employee, Loan, Scenario } from '@/lib/db'
import Decimal from 'decimal.js'

/**
 * Excel Export Options
 */
export interface ExportOptions {
  includeModel?: boolean
  includeProjections?: boolean
  includeMetrics?: boolean
  includeCohorts?: boolean
  scenarioName?: string
}

/**
 * Excel Export Utility
 * Exports financial models and projections to Excel format
 */
export class ExcelExporter {
  /**
   * Export complete financial model to Excel
   */
  static exportToExcel(
    model: Model,
    revenues: Revenue[],
    expenses: Expense[],
    employees: Employee[],
    loans: Loan[],
    scenarios: Scenario[],
    projection: FinancialProjection,
    metrics?: SaaSMetrics[],
    cohorts?: CohortAnalysis,
    options: ExportOptions = {}
  ): void {
    const workbook = XLSX.utils.book_new()

    // Add Model Summary Sheet
    if (options.includeModel !== false) {
      this.addModelSummarySheet(workbook, model, revenues, expenses, employees, loans, scenarios)
    }

    // Add Projections Sheet
    if (options.includeProjections !== false) {
      this.addProjectionsSheet(workbook, projection, options.scenarioName)
    }

    // Add Detailed Breakdown Sheet
    this.addDetailedBreakdownSheet(workbook, projection)

    // Add Cash Flow Sheet
    this.addCashFlowSheet(workbook, projection)

    // Add Revenues Sheet
    this.addRevenuesSheet(workbook, revenues)

    // Add Expenses Sheet
    this.addExpensesSheet(workbook, expenses)

    // Add Employees Sheet
    this.addEmployeesSheet(workbook, employees)

    // Add Loans Sheet
    if (loans.length > 0) {
      this.addLoansSheet(workbook, loans)
    }

    // Add Scenarios Sheet
    this.addScenariosSheet(workbook, scenarios)

    // Add Metrics Sheet
    if (options.includeMetrics !== false && metrics) {
      this.addMetricsSheet(workbook, metrics)
    }

    // Add Cohorts Sheet
    if (options.includeCohorts !== false && cohorts) {
      this.addCohortsSheet(workbook, cohorts)
    }

    // Generate filename
    const filename = `${model.name.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`

    // Write file
    XLSX.writeFile(workbook, filename)
  }

  /**
   * Add Model Summary Sheet
   */
  private static addModelSummarySheet(
    workbook: XLSX.WorkBook,
    model: Model,
    revenues: Revenue[],
    expenses: Expense[],
    employees: Employee[],
    loans: Loan[],
    scenarios: Scenario[]
  ): void {
    const data = [
      ['Financial Model Summary'],
      [],
      ['Model Name', model.name],
      ['Description', model.description || ''],
      ['Start Date', new Date(model.startDate).toLocaleDateString()],
      ['Projection Years', model.projectionYears],
      ['Currency', model.currency],
      [],
      ['Data Summary'],
      ['Revenue Sources', revenues.length],
      ['Expenses', expenses.length],
      ['Employees', employees.length],
      ['Loans', loans.length],
      ['Scenarios', scenarios.length],
      [],
      ['Created', new Date(model.createdAt).toLocaleString()],
      ['Last Updated', new Date(model.updatedAt).toLocaleString()],
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)

    // Set column widths
    worksheet['!cols'] = [{ wch: 20 }, { wch: 40 }]

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Model Summary')
  }

  /**
   * Add Projections Sheet
   */
  private static addProjectionsSheet(
    workbook: XLSX.WorkBook,
    projection: FinancialProjection,
    scenarioName?: string
  ): void {
    const header = [
      'Year',
      'Revenue',
      'Recurring Revenue',
      'One-Time Revenue',
      'Total Expenses',
      'Gross Profit',
      'Gross Margin %',
      'Operating Expenses',
      'EBITDA',
      'EBIT',
      'Net Income',
      'Net Margin %',
      'Cumulative Cash Flow',
    ]

    const rows = projection.years.map((year) => [
      year.year,
      this.decimalToNumber(year.revenue),
      this.decimalToNumber(year.recurringRevenue),
      this.decimalToNumber(year.oneTimeRevenue),
      this.decimalToNumber(year.totalExpenses),
      this.decimalToNumber(year.grossProfit),
      this.decimalToNumber(year.grossMarginPercent),
      this.decimalToNumber(year.operatingExpenses),
      this.decimalToNumber(year.ebitda),
      this.decimalToNumber(year.ebit),
      this.decimalToNumber(year.netIncome),
      this.decimalToNumber(year.netMarginPercent),
      this.decimalToNumber(year.cumulativeCashFlow),
    ])

    const data = [
      [scenarioName ? `Projections - ${scenarioName}` : 'Financial Projections'],
      [],
      header,
      ...rows,
      [],
      ['Summary'],
      ['Total Revenue', this.decimalToNumber(projection.summary.totalRevenue)],
      ['Total Expenses', this.decimalToNumber(projection.summary.totalExpenses)],
      ['Total Profit', this.decimalToNumber(projection.summary.totalProfit)],
      ['Avg Gross Margin %', this.decimalToNumber(projection.summary.avgGrossMargin)],
      ['Avg Net Margin %', this.decimalToNumber(projection.summary.avgNetMargin)],
      ['CAGR %', this.decimalToNumber(projection.summary.cagr)],
      ['Peak Employees', projection.summary.peakEmployeeCount],
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)

    // Set column widths
    worksheet['!cols'] = Array(header.length).fill({ wch: 15 })

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Projections')
  }

  /**
   * Add Detailed Breakdown Sheet
   */
  private static addDetailedBreakdownSheet(
    workbook: XLSX.WorkBook,
    projection: FinancialProjection
  ): void {
    const header = [
      'Year',
      'Cost of Revenue',
      'Sales & Marketing',
      'R&D',
      'G&A',
      'Salaries',
      'Benefits',
      'Payroll Taxes',
      'Loan Principal',
      'Loan Interest',
      'Employee Count',
    ]

    const rows = projection.years.map((year) => [
      year.year,
      this.decimalToNumber(year.costOfRevenue),
      this.decimalToNumber(year.salesMarketing),
      this.decimalToNumber(year.researchDevelopment),
      this.decimalToNumber(year.generalAdmin),
      this.decimalToNumber(year.salaries),
      this.decimalToNumber(year.benefits),
      this.decimalToNumber(year.payrollTaxes),
      this.decimalToNumber(year.loanPrincipalPayments),
      this.decimalToNumber(year.loanInterestPayments),
      year.employeeCount,
    ])

    const data = [
      ['Detailed Expense Breakdown'],
      [],
      header,
      ...rows,
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)
    worksheet['!cols'] = Array(header.length).fill({ wch: 15 })

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Detailed Breakdown')
  }

  /**
   * Add Cash Flow Sheet
   */
  private static addCashFlowSheet(
    workbook: XLSX.WorkBook,
    projection: FinancialProjection
  ): void {
    const header = [
      'Year',
      'Operating Cash Flow',
      'Investing Cash Flow',
      'Financing Cash Flow',
      'Net Cash Flow',
      'Cumulative Cash Flow',
      'Burn Rate',
      'Runway (months)',
    ]

    const rows = projection.years.map((year) => [
      year.year,
      this.decimalToNumber(year.operatingCashFlow),
      this.decimalToNumber(year.investingCashFlow),
      this.decimalToNumber(year.financingCashFlow),
      this.decimalToNumber(year.netCashFlow),
      this.decimalToNumber(year.cumulativeCashFlow),
      this.decimalToNumber(year.burnRate),
      year.runway ? this.decimalToNumber(year.runway) : 'N/A',
    ])

    const data = [
      ['Cash Flow Statement'],
      [],
      header,
      ...rows,
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)
    worksheet['!cols'] = Array(header.length).fill({ wch: 18 })

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Cash Flow')
  }

  /**
   * Add Revenues Sheet
   */
  private static addRevenuesSheet(workbook: XLSX.WorkBook, revenues: Revenue[]): void {
    const header = [
      'Name',
      'Type',
      'Monthly Amount',
      'Growth Rate %',
      'Start Date',
      'End Date',
    ]

    const rows = revenues.map((rev) => [
      rev.name,
      rev.type,
      rev.monthlyAmount,
      rev.growthRate,
      new Date(rev.startDate).toLocaleDateString(),
      rev.endDate ? new Date(rev.endDate).toLocaleDateString() : 'Ongoing',
    ])

    const data = [
      ['Revenue Sources'],
      [],
      header,
      ...rows,
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)
    worksheet['!cols'] = [
      { wch: 25 },
      { wch: 12 },
      { wch: 15 },
      { wch: 15 },
      { wch: 12 },
      { wch: 12 },
    ]

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Revenues')
  }

  /**
   * Add Expenses Sheet
   */
  private static addExpensesSheet(workbook: XLSX.WorkBook, expenses: Expense[]): void {
    const header = [
      'Name',
      'Category',
      'Amount',
      'Frequency',
      'Scaling Factor',
      'Start Date',
      'End Date',
    ]

    const rows = expenses.map((exp) => [
      exp.name,
      exp.category,
      exp.amount,
      exp.frequency,
      exp.scalingFactor,
      new Date(exp.startDate).toLocaleDateString(),
      exp.endDate ? new Date(exp.endDate).toLocaleDateString() : 'Ongoing',
    ])

    const data = [
      ['Expenses'],
      [],
      header,
      ...rows,
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)
    worksheet['!cols'] = [
      { wch: 25 },
      { wch: 18 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
      { wch: 12 },
      { wch: 12 },
    ]

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Expenses')
  }

  /**
   * Add Employees Sheet
   */
  private static addEmployeesSheet(workbook: XLSX.WorkBook, employees: Employee[]): void {
    const header = [
      'Name',
      'Title',
      'Department',
      'Base Salary',
      'Benefits',
      'Start Date',
      'End Date',
    ]

    const rows = employees.map((emp) => [
      emp.name,
      emp.title,
      emp.department,
      emp.baseSalary,
      emp.benefits,
      new Date(emp.startDate).toLocaleDateString(),
      emp.endDate ? new Date(emp.endDate).toLocaleDateString() : 'Current',
    ])

    const data = [
      ['Employees'],
      [],
      header,
      ...rows,
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)
    worksheet['!cols'] = [
      { wch: 20 },
      { wch: 20 },
      { wch: 15 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
    ]

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Employees')
  }

  /**
   * Add Loans Sheet
   */
  private static addLoansSheet(workbook: XLSX.WorkBook, loans: Loan[]): void {
    const header = [
      'Name',
      'Principal',
      'Interest Rate %',
      'Origination Date',
      'Maturity Date',
      'Payment Frequency',
    ]

    const rows = loans.map((loan) => [
      loan.name,
      loan.principal,
      loan.interestRate,
      new Date(loan.originationDate).toLocaleDateString(),
      new Date(loan.maturityDate).toLocaleDateString(),
      loan.paymentFrequency,
    ])

    const data = [
      ['Loans'],
      [],
      header,
      ...rows,
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)
    worksheet['!cols'] = Array(header.length).fill({ wch: 18 })

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Loans')
  }

  /**
   * Add Scenarios Sheet
   */
  private static addScenariosSheet(workbook: XLSX.WorkBook, scenarios: Scenario[]): void {
    const header = [
      'Name',
      'Type',
      'Revenue Growth Rate %',
      'Churn Rate %',
      'Description',
    ]

    const rows = scenarios.map((scenario) => {
      const assumptions = scenario.assumptions as Record<string, number>
      return [
        scenario.name,
        scenario.type,
        assumptions.revenueGrowthRate || 0,
        assumptions.churnRate || 0,
        scenario.description || '',
      ]
    })

    const data = [
      ['Scenarios'],
      [],
      header,
      ...rows,
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)
    worksheet['!cols'] = [
      { wch: 20 },
      { wch: 12 },
      { wch: 20 },
      { wch: 15 },
      { wch: 40 },
    ]

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Scenarios')
  }

  /**
   * Add Metrics Sheet
   */
  private static addMetricsSheet(workbook: XLSX.WorkBook, metrics: SaaSMetrics[]): void {
    const header = [
      'Year',
      'MRR',
      'ARR',
      'ARPA',
      'CAC',
      'LTV',
      'LTV:CAC',
      'Payback Period',
      'Logo Retention %',
      'NRR %',
      'Magic Number',
      'Rule of 40',
    ]

    const rows = metrics.map((metric, idx) => [
      idx + 1,
      this.decimalToNumber(metric.revenue.mrr),
      this.decimalToNumber(metric.revenue.arr),
      this.decimalToNumber(metric.revenue.arpa),
      this.decimalToNumber(metric.unitEconomics.cac),
      this.decimalToNumber(metric.unitEconomics.ltv),
      this.decimalToNumber(metric.unitEconomics.ltvCacRatio),
      this.decimalToNumber(metric.unitEconomics.paybackPeriod),
      this.decimalToNumber(metric.retention.logoRetention),
      this.decimalToNumber(metric.retention.nrr),
      this.decimalToNumber(metric.efficiency.magicNumber),
      this.decimalToNumber(metric.efficiency.ruleOf40),
    ])

    const data = [
      ['SaaS Metrics'],
      [],
      header,
      ...rows,
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(data)
    worksheet['!cols'] = Array(header.length).fill({ wch: 15 })

    XLSX.utils.book_append_sheet(workbook, worksheet, 'SaaS Metrics')
  }

  /**
   * Add Cohorts Sheet
   */
  private static addCohortsSheet(workbook: XLSX.WorkBook, cohorts: CohortAnalysis): void {
    // Summary
    const summaryData = [
      ['Cohort Analysis Summary'],
      [],
      ['Metric', 'Value'],
      ['Avg Retention Rate %', this.decimalToNumber(cohorts.summary.avgRetentionRate)],
      ['Avg Revenue Retention %', this.decimalToNumber(cohorts.summary.avgRevenueRetention)],
      ['Avg Churn Rate %', this.decimalToNumber(cohorts.summary.avgChurnRate)],
      ['Lifetime Value', this.decimalToNumber(cohorts.summary.lifetimeValue)],
      ['Payback Periods', cohorts.summary.paybackPeriods],
      [],
      [],
      ['Cohort Details'],
      [],
    ]

    // Add each cohort's data
    for (const cohort of cohorts.cohorts) {
      summaryData.push([`Cohort: ${cohort.cohortName}`])
      summaryData.push(['Initial Customers', cohort.initialCustomers.toString()])
      summaryData.push(['Initial Revenue', this.decimalToNumber(cohort.initialRevenue).toString()])
      summaryData.push([])
      summaryData.push(['Period', 'Customers', 'Revenue', 'Retention %', 'Revenue Retention %', 'Churn %'])

      for (const period of cohort.periods) {
        summaryData.push([
          `Q${period.periodNumber + 1}`,
          period.customers.toString(),
          this.decimalToNumber(period.revenue).toString(),
          this.decimalToNumber(period.retentionRate).toString(),
          this.decimalToNumber(period.revenueRetentionRate).toString(),
          this.decimalToNumber(period.churnRate).toString(),
        ])
      }

      summaryData.push([])
      summaryData.push([])
    }

    const worksheet = XLSX.utils.aoa_to_sheet(summaryData)
    worksheet['!cols'] = [
      { wch: 25 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 20 },
      { wch: 15 },
    ]

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Cohort Analysis')
  }

  /**
   * Helper: Convert Decimal to number for Excel
   */
  private static decimalToNumber(value: Decimal | null): number {
    if (value === null) return 0
    return value.toNumber()
  }
}
