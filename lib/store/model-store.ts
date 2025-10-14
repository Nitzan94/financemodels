import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  FinancialModelInput,
  RevenueInput,
  ExpenseInput,
  EmployeeInput,
  LoanInput,
  ScenarioInput,
} from '@/lib/validation/schemas'

/**
 * Store for managing financial model form data
 * Persists to localStorage with auto-save functionality
 */

export interface ModelStore {
  // Model configuration
  model: FinancialModelInput | null
  setModel: (model: FinancialModelInput) => void

  // Data arrays
  revenues: RevenueInput[]
  expenses: ExpenseInput[]
  employees: EmployeeInput[]
  loans: LoanInput[]
  scenarios: ScenarioInput[]

  // Revenue CRUD
  addRevenue: (revenue: RevenueInput) => void
  updateRevenue: (index: number, revenue: RevenueInput) => void
  deleteRevenue: (index: number) => void

  // Expense CRUD
  addExpense: (expense: ExpenseInput) => void
  updateExpense: (index: number, expense: ExpenseInput) => void
  deleteExpense: (index: number) => void

  // Employee CRUD
  addEmployee: (employee: EmployeeInput) => void
  updateEmployee: (index: number, employee: EmployeeInput) => void
  deleteEmployee: (index: number) => void

  // Loan CRUD
  addLoan: (loan: LoanInput) => void
  updateLoan: (index: number, loan: LoanInput) => void
  deleteLoan: (index: number) => void

  // Scenario CRUD
  addScenario: (scenario: ScenarioInput) => void
  updateScenario: (index: number, scenario: ScenarioInput) => void
  deleteScenario: (index: number) => void

  // Utility functions
  clearAll: () => void
  isComplete: () => boolean
  lastSaved: Date | null
  markSaved: () => void
}

const initialState = {
  model: null,
  revenues: [],
  expenses: [],
  employees: [],
  loans: [],
  scenarios: [],
  lastSaved: null,
}

export const useModelStore = create<ModelStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      // Model configuration
      setModel: (model) =>
        set({ model, lastSaved: null }),

      // Revenue CRUD
      addRevenue: (revenue) =>
        set((state) => ({
          revenues: [...state.revenues, revenue],
          lastSaved: null,
        })),

      updateRevenue: (index, revenue) =>
        set((state) => ({
          revenues: state.revenues.map((r, i) => (i === index ? revenue : r)),
          lastSaved: null,
        })),

      deleteRevenue: (index) =>
        set((state) => ({
          revenues: state.revenues.filter((_, i) => i !== index),
          lastSaved: null,
        })),

      // Expense CRUD
      addExpense: (expense) =>
        set((state) => ({
          expenses: [...state.expenses, expense],
          lastSaved: null,
        })),

      updateExpense: (index, expense) =>
        set((state) => ({
          expenses: state.expenses.map((e, i) => (i === index ? expense : e)),
          lastSaved: null,
        })),

      deleteExpense: (index) =>
        set((state) => ({
          expenses: state.expenses.filter((_, i) => i !== index),
          lastSaved: null,
        })),

      // Employee CRUD
      addEmployee: (employee) =>
        set((state) => ({
          employees: [...state.employees, employee],
          lastSaved: null,
        })),

      updateEmployee: (index, employee) =>
        set((state) => ({
          employees: state.employees.map((e, i) => (i === index ? employee : e)),
          lastSaved: null,
        })),

      deleteEmployee: (index) =>
        set((state) => ({
          employees: state.employees.filter((_, i) => i !== index),
          lastSaved: null,
        })),

      // Loan CRUD
      addLoan: (loan) =>
        set((state) => ({
          loans: [...state.loans, loan],
          lastSaved: null,
        })),

      updateLoan: (index, loan) =>
        set((state) => ({
          loans: state.loans.map((l, i) => (i === index ? loan : l)),
          lastSaved: null,
        })),

      deleteLoan: (index) =>
        set((state) => ({
          loans: state.loans.filter((_, i) => i !== index),
          lastSaved: null,
        })),

      // Scenario CRUD
      addScenario: (scenario) =>
        set((state) => ({
          scenarios: [...state.scenarios, scenario],
          lastSaved: null,
        })),

      updateScenario: (index, scenario) =>
        set((state) => ({
          scenarios: state.scenarios.map((s, i) => (i === index ? scenario : s)),
          lastSaved: null,
        })),

      deleteScenario: (index) =>
        set((state) => ({
          scenarios: state.scenarios.filter((_, i) => i !== index),
          lastSaved: null,
        })),

      // Utility functions
      clearAll: () => set(initialState),

      isComplete: () => {
        const state = get()
        return (
          state.model !== null &&
          state.revenues.length > 0 &&
          state.expenses.length > 0 &&
          state.scenarios.length > 0
        )
      },

      markSaved: () => set({ lastSaved: new Date() }),
    }),
    {
      name: 'financial-model-storage',
      storage: createJSONStorage(() => localStorage),
      // Custom serialization to handle Date objects
      partialize: (state) => ({
        model: state.model,
        revenues: state.revenues,
        expenses: state.expenses,
        employees: state.employees,
        loans: state.loans,
        scenarios: state.scenarios,
        lastSaved: state.lastSaved,
      }),
    }
  )
)

/**
 * Hook to get computed statistics about the current model
 */
export function useModelStats() {
  const { revenues, expenses, employees, loans, scenarios } = useModelStore()

  return {
    totalRevenues: revenues.length,
    totalExpenses: expenses.length,
    totalEmployees: employees.length,
    totalLoans: loans.length,
    totalScenarios: scenarios.length,
    hasData:
      revenues.length > 0 ||
      expenses.length > 0 ||
      employees.length > 0 ||
      loans.length > 0,
  }
}

/**
 * Hook to check if model is valid for projection
 */
export function useModelValidation() {
  const store = useModelStore()

  return {
    isValid: store.isComplete(),
    errors: {
      model: !store.model ? 'Model configuration required' : null,
      revenues: store.revenues.length === 0 ? 'At least one revenue source required' : null,
      expenses: store.expenses.length === 0 ? 'At least one expense required' : null,
      scenarios: store.scenarios.length === 0 ? 'At least one scenario required' : null,
    },
  }
}
