import { z } from 'zod'

/**
 * Validation schemas for all financial model inputs
 * Using Zod for type-safe runtime validation
 */

// Helper schemas
const positiveNumber = z.coerce
  .number()
  .positive('Must be a positive number')
  .finite('Must be a finite number')

const nonNegativeNumber = z.coerce
  .number()
  .nonnegative('Must be zero or greater')
  .finite('Must be a finite number')

const percentageNumber = z.coerce
  .number()
  .min(0, 'Percentage cannot be negative')
  .max(100, 'Percentage cannot exceed 100')

const decimalString = z.string().regex(/^\d+(\.\d{1,2})?$/, 'Must be a valid decimal number')

// Date validation
const futureDate = z.date().refine((date) => date >= new Date(), {
  message: 'Date must be in the future',
})

/**
 * Financial Model Schema
 */
export const financialModelSchema = z.object({
  name: z.string().min(1, 'Model name is required').max(100, 'Name is too long'),
  description: z.string().max(500, 'Description is too long').optional(),
  years: z.coerce.number().int().min(1, 'Minimum 1 year').max(20, 'Maximum 20 years'),
  startDate: z.date(),
  currency: z.string().length(3, 'Currency code must be 3 characters').default('USD'),
})

export type FinancialModelInput = z.infer<typeof financialModelSchema>

/**
 * Revenue Schema
 */
export const revenueSchema = z.object({
  name: z.string().min(1, 'Revenue name is required').max(100, 'Name is too long'),
  type: z.enum(['recurring', 'one-time']),
  monthlyAmount: positiveNumber,
  growthRate: nonNegativeNumber.max(1000, 'Growth rate seems unrealistic'),
  startDate: z.date(),
  endDate: z.date().optional(),
  description: z.string().max(500).optional(),
})
  .refine(
    (data) => {
      if (data.endDate) {
        return data.endDate > data.startDate
      }
      return true
    },
    {
      message: 'End date must be after start date',
      path: ['endDate'],
    }
  )
  .refine(
    (data) => {
      if (data.type === 'one-time' && !data.endDate) {
        return false
      }
      return true
    },
    {
      message: 'One-time revenue must have an end date',
      path: ['endDate'],
    }
  )

export type RevenueInput = z.infer<typeof revenueSchema>

/**
 * Expense Schema
 */
export const expenseSchema = z.object({
  name: z.string().min(1, 'Expense name is required').max(100, 'Name is too long'),
  category: z.enum(['cost_of_revenue', 'sales_marketing', 'r_and_d', 'general_admin']),
  amount: positiveNumber,
  frequency: z.enum(['one-time', 'monthly', 'quarterly', 'annual']),
  scalingFactor: z
    .enum(['revenue', 'employees', 'users', 'fixed'])
    .default('fixed')
    .optional(),
  startDate: z.date(),
  endDate: z.date().optional(),
  description: z.string().max(500).optional(),
})
  .refine(
    (data) => {
      if (data.endDate) {
        return data.endDate > data.startDate
      }
      return true
    },
    {
      message: 'End date must be after start date',
      path: ['endDate'],
    }
  )
  .refine(
    (data) => {
      if (data.frequency === 'one-time' && !data.endDate) {
        return false
      }
      return true
    },
    {
      message: 'One-time expenses must have an end date',
      path: ['endDate'],
    }
  )

export type ExpenseInput = z.infer<typeof expenseSchema>

/**
 * Employee Schema
 */
export const employeeSchema = z.object({
  name: z.string().min(1, 'Employee name is required').max(100, 'Name is too long'),
  role: z.string().min(1, 'Role is required').max(100, 'Role is too long'),
  department: z.enum(['engineering', 'sales', 'marketing', 'admin']),
  baseSalary: positiveNumber.min(1000, 'Salary seems too low'),
  benefits: nonNegativeNumber,
  startDate: z.date(),
  endDate: z.date().optional(),
  notes: z.string().max(500).optional(),
})
  .refine(
    (data) => {
      if (data.endDate) {
        return data.endDate > data.startDate
      }
      return true
    },
    {
      message: 'End date must be after start date',
      path: ['endDate'],
    }
  )
  .refine(
    (data) => {
      // Benefits should typically be 20-40% of salary
      const benefitsRatio = data.benefits / data.baseSalary
      return benefitsRatio <= 1
    },
    {
      message: 'Benefits seem unusually high compared to salary',
      path: ['benefits'],
    }
  )

export type EmployeeInput = z.infer<typeof employeeSchema>

/**
 * Loan Schema
 */
export const loanSchema = z.object({
  name: z.string().min(1, 'Loan name is required').max(100, 'Name is too long'),
  lender: z.string().min(1, 'Lender is required').max(100, 'Lender name is too long'),
  principal: positiveNumber.min(1000, 'Principal seems too low'),
  interestRate: nonNegativeNumber.max(50, 'Interest rate seems unrealistic'),
  originationDate: z.date(),
  maturityDate: z.date(),
  paymentFrequency: z.enum(['monthly', 'quarterly']),
  notes: z.string().max(500).optional(),
})
  .refine(
    (data) => {
      return data.maturityDate > data.originationDate
    },
    {
      message: 'Maturity date must be after origination date',
      path: ['maturityDate'],
    }
  )
  .refine(
    (data) => {
      // Loan should be at least 3 months
      const months = (data.maturityDate.getTime() - data.originationDate.getTime()) / (1000 * 60 * 60 * 24 * 30)
      return months >= 3
    },
    {
      message: 'Loan term must be at least 3 months',
      path: ['maturityDate'],
    }
  )

export type LoanInput = z.infer<typeof loanSchema>

/**
 * Scenario Schema
 */
export const scenarioSchema = z.object({
  name: z.string().min(1, 'Scenario name is required').max(100, 'Name is too long'),
  type: z.enum(['base', 'best', 'worst', 'custom']),
  description: z.string().max(500).optional(),
  assumptions: z.object({
    revenueGrowthRate: percentageNumber.optional(),
    churnRate: percentageNumber.optional(),
    averageRevenuePerUser: positiveNumber.optional(),
    cacRatio: percentageNumber.optional(),
    hostingCostPerUser: nonNegativeNumber.optional(),
    employeeGrowthRate: percentageNumber.optional(),
    interestRate: percentageNumber.optional(),
    taxRate: percentageNumber.optional(),
    inflationRate: percentageNumber.optional(),
    nrr: percentageNumber.optional(),
    ltv: positiveNumber.optional(),
    cac: positiveNumber.optional(),
  }),
})

export type ScenarioInput = z.infer<typeof scenarioSchema>

/**
 * Bulk Import Schemas (CSV)
 */
export const bulkRevenueSchema = z.array(revenueSchema)
export const bulkExpenseSchema = z.array(expenseSchema)
export const bulkEmployeeSchema = z.array(employeeSchema)
export const bulkLoanSchema = z.array(loanSchema)

/**
 * Form state schemas for multi-step forms
 */
export const modelSetupStepSchema = financialModelSchema
export const revenueStepSchema = z.object({
  revenues: z.array(revenueSchema).min(1, 'At least one revenue source is required'),
})
export const expenseStepSchema = z.object({
  expenses: z.array(expenseSchema).min(1, 'At least one expense is required'),
})
export const employeeStepSchema = z.object({
  employees: z.array(employeeSchema).optional(),
})
export const loanStepSchema = z.object({
  loans: z.array(loanSchema).optional(),
})
export const scenarioStepSchema = z.object({
  scenarios: z.array(scenarioSchema).min(1, 'At least one scenario is required'),
})

/**
 * Complete form schema (all steps combined)
 */
export const completeModelSchema = z.object({
  model: financialModelSchema,
  revenues: z.array(revenueSchema).min(1),
  expenses: z.array(expenseSchema).min(1),
  employees: z.array(employeeSchema).optional(),
  loans: z.array(loanSchema).optional(),
  scenarios: z.array(scenarioSchema).min(1),
})

export type CompleteModelInput = z.infer<typeof completeModelSchema>

/**
 * Helper function to get user-friendly error messages
 */
export function getFieldError(error: z.ZodError<any>, field: string): string | undefined {
  const fieldError = error.issues.find((err) => err.path.join('.') === field)
  return fieldError?.message
}

/**
 * Helper function to check if form has errors
 */
export function hasFormErrors(error: z.ZodError<any> | null): boolean {
  return error !== null && error.issues.length > 0
}
