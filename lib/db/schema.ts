import { pgTable, uuid, text, integer, numeric, date, jsonb, timestamp, unique } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

// Financial Models
export const financialModels = pgTable('financial_models', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  years: integer('years').notNull().default(5),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// Revenue Streams
export const revenues = pgTable('revenues', {
  id: uuid('id').primaryKey().defaultRandom(),
  modelId: uuid('model_id').notNull().references(() => financialModels.id, { onDelete: 'cascade' }),
  type: text('type', { enum: ['recurring', 'one-time'] }).notNull(),
  name: text('name').notNull(),
  monthlyAmount: numeric('monthly_amount', { precision: 15, scale: 2 }).notNull(),
  growthRate: numeric('growth_rate', { precision: 5, scale: 2 }).notNull().default('0'),
  startDate: date('start_date').notNull(),
  endDate: date('end_date'),
})

// Expenses
export const expenses = pgTable('expenses', {
  id: uuid('id').primaryKey().defaultRandom(),
  modelId: uuid('model_id').notNull().references(() => financialModels.id, { onDelete: 'cascade' }),
  category: text('category', {
    enum: ['cost_of_revenue', 'sales_marketing', 'r_and_d', 'general_admin']
  }).notNull(),
  name: text('name').notNull(),
  amount: numeric('amount', { precision: 15, scale: 2 }).notNull(),
  frequency: text('frequency', {
    enum: ['one-time', 'monthly', 'quarterly', 'annual']
  }).notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date'),
  scalingFactor: text('scaling_factor', {
    enum: ['revenue', 'employees', 'users', 'fixed']
  }),
})

// Employees
export const employees = pgTable('employees', {
  id: uuid('id').primaryKey().defaultRandom(),
  modelId: uuid('model_id').notNull().references(() => financialModels.id, { onDelete: 'cascade' }),
  role: text('role').notNull(),
  department: text('department', {
    enum: ['engineering', 'sales', 'marketing', 'admin']
  }).notNull(),
  baseSalary: numeric('base_salary', { precision: 15, scale: 2 }).notNull(),
  benefits: numeric('benefits', { precision: 15, scale: 2 }).notNull().default('0'),
  startDate: date('start_date').notNull(),
  endDate: date('end_date'),
})

// Loans
export const loans = pgTable('loans', {
  id: uuid('id').primaryKey().defaultRandom(),
  modelId: uuid('model_id').notNull().references(() => financialModels.id, { onDelete: 'cascade' }),
  lender: text('lender').notNull(),
  principal: numeric('principal', { precision: 15, scale: 2 }).notNull(),
  interestRate: numeric('interest_rate', { precision: 5, scale: 2 }).notNull(),
  originationDate: date('origination_date').notNull(),
  maturityDate: date('maturity_date').notNull(),
  paymentFrequency: text('payment_frequency', {
    enum: ['monthly', 'quarterly']
  }).notNull(),
})

// Scenarios
export const scenarios = pgTable('scenarios', {
  id: uuid('id').primaryKey().defaultRandom(),
  modelId: uuid('model_id').notNull().references(() => financialModels.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  type: text('type', {
    enum: ['base', 'best', 'worst', 'custom']
  }).notNull(),
  assumptions: jsonb('assumptions').notNull().default('{}'),
})

// Projection Cache
export const projectionCache = pgTable('projection_cache', {
  id: uuid('id').primaryKey().defaultRandom(),
  scenarioId: uuid('scenario_id').notNull().references(() => scenarios.id, { onDelete: 'cascade' }),
  year: integer('year').notNull(),
  revenue: numeric('revenue', { precision: 15, scale: 2 }).notNull(),
  expenses: numeric('expenses', { precision: 15, scale: 2 }).notNull(),
  profit: numeric('profit', { precision: 15, scale: 2 }).notNull(),
  cashFlow: numeric('cash_flow', { precision: 15, scale: 2 }).notNull(),
  metrics: jsonb('metrics').notNull().default('{}'),
  calculatedAt: timestamp('calculated_at').notNull().defaultNow(),
}, (table) => ({
  uniqueScenarioYear: unique().on(table.scenarioId, table.year),
}))

// Relations
export const financialModelsRelations = relations(financialModels, ({ many }) => ({
  revenues: many(revenues),
  expenses: many(expenses),
  employees: many(employees),
  loans: many(loans),
  scenarios: many(scenarios),
}))

export const revenuesRelations = relations(revenues, ({ one }) => ({
  model: one(financialModels, {
    fields: [revenues.modelId],
    references: [financialModels.id],
  }),
}))

export const expensesRelations = relations(expenses, ({ one }) => ({
  model: one(financialModels, {
    fields: [expenses.modelId],
    references: [financialModels.id],
  }),
}))

export const employeesRelations = relations(employees, ({ one }) => ({
  model: one(financialModels, {
    fields: [employees.modelId],
    references: [financialModels.id],
  }),
}))

export const loansRelations = relations(loans, ({ one }) => ({
  model: one(financialModels, {
    fields: [loans.modelId],
    references: [financialModels.id],
  }),
}))

export const scenariosRelations = relations(scenarios, ({ one, many }) => ({
  model: one(financialModels, {
    fields: [scenarios.modelId],
    references: [financialModels.id],
  }),
  projections: many(projectionCache),
}))

export const projectionCacheRelations = relations(projectionCache, ({ one }) => ({
  scenario: one(scenarios, {
    fields: [projectionCache.scenarioId],
    references: [scenarios.id],
  }),
}))

// TypeScript types
export type FinancialModel = typeof financialModels.$inferSelect
export type NewFinancialModel = typeof financialModels.$inferInsert

export type Revenue = typeof revenues.$inferSelect
export type NewRevenue = typeof revenues.$inferInsert

export type Expense = typeof expenses.$inferSelect
export type NewExpense = typeof expenses.$inferInsert

export type Employee = typeof employees.$inferSelect
export type NewEmployee = typeof employees.$inferInsert

export type Loan = typeof loans.$inferSelect
export type NewLoan = typeof loans.$inferInsert

export type Scenario = typeof scenarios.$inferSelect
export type NewScenario = typeof scenarios.$inferInsert

export type ProjectionCache = typeof projectionCache.$inferSelect
export type NewProjectionCache = typeof projectionCache.$inferInsert
