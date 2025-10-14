'use client'

import { useState } from 'react'
import { AppLayout } from '@/components/layout/app-layout'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useModelStore } from '@/lib/store/model-store'
import { RevenueForm } from '@/components/forms/revenue-form'
import { ExpenseForm } from '@/components/forms/expense-form'
import { EmployeeForm } from '@/components/forms/employee-form'
import { LoanForm } from '@/components/forms/loan-form'
import { ScenarioForm } from '@/components/forms/scenario-form'
import type {
  RevenueInput,
  ExpenseInput,
  EmployeeInput,
  LoanInput,
  ScenarioInput,
  FinancialModelInput,
} from '@/lib/validation/schemas'
import { financialModelSchema } from '@/lib/validation/schemas'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { CalendarIcon } from 'lucide-react'
import { format } from 'date-fns'

export default function NewModelPage() {
  const router = useRouter()
  const store = useModelStore()
  const [activeTab, setActiveTab] = useState('setup')
  const [showRevenueForm, setShowRevenueForm] = useState(false)
  const [showExpenseForm, setShowExpenseForm] = useState(false)
  const [showEmployeeForm, setShowEmployeeForm] = useState(false)
  const [showLoanForm, setShowLoanForm] = useState(false)
  const [showScenarioForm, setShowScenarioForm] = useState(false)

  // Model setup state
  const [modelSetup, setModelSetup] = useState<Partial<FinancialModelInput>>({
    name: '',
    description: '',
    years: 5,
    startDate: new Date(),
    currency: 'USD',
  })

  const tabs = [
    { id: 'setup', label: 'Model Setup', complete: !!store.model },
    { id: 'revenues', label: 'Revenues', complete: store.revenues.length > 0 },
    { id: 'expenses', label: 'Expenses', complete: store.expenses.length > 0 },
    { id: 'employees', label: 'Employees', complete: true }, // Optional
    { id: 'loans', label: 'Loans', complete: true }, // Optional
    { id: 'scenarios', label: 'Scenarios', complete: store.scenarios.length > 0 },
  ]

  const currentIndex = tabs.findIndex((t) => t.id === activeTab)
  const canGoNext = tabs[currentIndex].complete
  const isLastStep = currentIndex === tabs.length - 1

  const handleNext = () => {
    if (currentIndex < tabs.length - 1) {
      setActiveTab(tabs[currentIndex + 1].id)
    } else {
      router.push('/projections')
    }
  }

  const handleBack = () => {
    if (currentIndex > 0) {
      setActiveTab(tabs[currentIndex - 1].id)
    }
  }

  const handleModelSetup = () => {
    try {
      const validated = financialModelSchema.parse(modelSetup)
      store.setModel(validated)
      handleNext()
    } catch (error) {
      console.error('Validation error:', error)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <Button variant="ghost" size="sm" onClick={() => router.push('/')} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
          <h1 className="mt-4 text-3xl font-bold text-gray-900">Create Financial Model</h1>
          <p className="mt-2 text-gray-600">
            Set up your financial model step by step. All data is saved automatically.
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="flex items-center gap-2">
          {tabs.map((tab, index) => (
            <div key={tab.id} className="flex-1 flex items-center">
              <div className="flex-1">
                <div
                  className={`h-2 rounded-full ${
                    index <= currentIndex ? 'bg-blue-600' : 'bg-gray-200'
                  }`}
                />
              </div>
              {tab.complete && (
                <div className="ml-2 h-6 w-6 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="h-4 w-4 text-white" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-6 w-full">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="gap-2">
                {tab.complete && <Check className="h-4 w-4" />}
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Model Setup */}
          <TabsContent value="setup">
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">Model Configuration</h2>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Model Name *</Label>
                  <Input
                    id="name"
                    value={modelSetup.name}
                    onChange={(e) => setModelSetup({ ...modelSetup, name: e.target.value })}
                    placeholder="e.g., SaaS Startup Q1 2025"
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={modelSetup.description}
                    onChange={(e) => setModelSetup({ ...modelSetup, description: e.target.value })}
                    placeholder="Describe your model..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="years">Projection Years *</Label>
                    <Input
                      id="years"
                      type="number"
                      min={1}
                      max={20}
                      value={modelSetup.years}
                      onChange={(e) =>
                        setModelSetup({ ...modelSetup, years: parseInt(e.target.value) })
                      }
                    />
                  </div>

                  <div>
                    <Label>Start Date *</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {modelSetup.startDate ? format(modelSetup.startDate, 'PPP') : 'Pick date'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={modelSetup.startDate}
                          onSelect={(date) => date && setModelSetup({ ...modelSetup, startDate: date })}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div>
                    <Label htmlFor="currency">Currency *</Label>
                    <Input
                      id="currency"
                      value={modelSetup.currency}
                      onChange={(e) => setModelSetup({ ...modelSetup, currency: e.target.value })}
                      placeholder="USD"
                      maxLength={3}
                    />
                  </div>
                </div>

                <Button onClick={handleModelSetup} className="w-full">
                  Continue to Revenues
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* Revenues */}
          <TabsContent value="revenues">
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="text-xl font-semibold">Revenue Sources</h2>
                  <p className="text-sm text-gray-600">
                    Add all revenue sources for your business. You need at least one revenue source.
                  </p>
                </div>
                <Button onClick={() => setShowRevenueForm(!showRevenueForm)}>
                  {showRevenueForm ? 'Cancel' : 'Add Revenue'}
                </Button>
              </div>

              <div className="space-y-4">
                {store.revenues.length > 0 && (
                  <div className="space-y-2">
                    {store.revenues.map((rev, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg flex justify-between items-center">
                        <div>
                          <p className="font-medium">{rev.name}</p>
                          <p className="text-sm text-gray-600">
                            ${Number(rev.monthlyAmount).toLocaleString()}/month • {rev.type}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => store.deleteRevenue(index)}>
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {store.revenues.length === 0 && !showRevenueForm && (
                  <div className="text-center py-8 text-gray-500">
                    No revenue sources yet. Click "Add Revenue" to get started.
                  </div>
                )}

                {showRevenueForm && (
                  <RevenueForm
                    onSubmit={(data) => {
                      store.addRevenue(data)
                      setShowRevenueForm(false)
                    }}
                    onCancel={() => setShowRevenueForm(false)}
                  />
                )}
              </div>
            </Card>
          </TabsContent>

          {/* Expenses */}
          <TabsContent value="expenses">
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="text-xl font-semibold">Expenses</h2>
                  <p className="text-sm text-gray-600">
                    Track all business expenses. You need at least one expense.
                  </p>
                </div>
                <Button onClick={() => setShowExpenseForm(!showExpenseForm)}>
                  {showExpenseForm ? 'Cancel' : 'Add Expense'}
                </Button>
              </div>

              <div className="space-y-4">
                {store.expenses.length > 0 && (
                  <div className="space-y-2">
                    {store.expenses.map((exp, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg flex justify-between items-center">
                        <div>
                          <p className="font-medium">{exp.name}</p>
                          <p className="text-sm text-gray-600">
                            ${Number(exp.amount).toLocaleString()} • {exp.category}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => store.deleteExpense(index)}>
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {store.expenses.length === 0 && !showExpenseForm && (
                  <div className="text-center py-8 text-gray-500">
                    No expenses yet. Click "Add Expense" to get started.
                  </div>
                )}

                {showExpenseForm && (
                  <ExpenseForm
                    onSubmit={(data) => {
                      store.addExpense(data)
                      setShowExpenseForm(false)
                    }}
                    onCancel={() => setShowExpenseForm(false)}
                  />
                )}
              </div>
            </Card>
          </TabsContent>

          {/* Employees */}
          <TabsContent value="employees">
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="text-xl font-semibold">Employees (Optional)</h2>
                  <p className="text-sm text-gray-600">
                    Add employees to track headcount and compensation costs.
                  </p>
                </div>
                <Button onClick={() => setShowEmployeeForm(!showEmployeeForm)}>
                  {showEmployeeForm ? 'Cancel' : 'Add Employee'}
                </Button>
              </div>

              <div className="space-y-4">
                {store.employees.length > 0 && (
                  <div className="space-y-2">
                    {store.employees.map((emp, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg flex justify-between items-center">
                        <div>
                          <p className="font-medium">{emp.name}</p>
                          <p className="text-sm text-gray-600">
                            {emp.role} • ${Number(emp.baseSalary).toLocaleString()}/year
                          </p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => store.deleteEmployee(index)}>
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {store.employees.length === 0 && !showEmployeeForm && (
                  <div className="text-center py-8 text-gray-500">
                    No employees yet. Click "Add Employee" to add your team.
                  </div>
                )}

                {showEmployeeForm && (
                  <EmployeeForm
                    onSubmit={(data) => {
                      store.addEmployee(data)
                      setShowEmployeeForm(false)
                    }}
                    onCancel={() => setShowEmployeeForm(false)}
                  />
                )}
              </div>
            </Card>
          </TabsContent>

          {/* Loans */}
          <TabsContent value="loans">
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="text-xl font-semibold">Loans (Optional)</h2>
                  <p className="text-sm text-gray-600">
                    Add any business loans or financing arrangements.
                  </p>
                </div>
                <Button onClick={() => setShowLoanForm(!showLoanForm)}>
                  {showLoanForm ? 'Cancel' : 'Add Loan'}
                </Button>
              </div>

              <div className="space-y-4">
                {store.loans.length > 0 && (
                  <div className="space-y-2">
                    {store.loans.map((loan, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg flex justify-between items-center">
                        <div>
                          <p className="font-medium">{loan.name}</p>
                          <p className="text-sm text-gray-600">
                            ${Number(loan.principal).toLocaleString()} @ {loan.interestRate}%
                          </p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => store.deleteLoan(index)}>
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {store.loans.length === 0 && !showLoanForm && (
                  <div className="text-center py-8 text-gray-500">
                    No loans yet. Click "Add Loan" if you have business financing.
                  </div>
                )}

                {showLoanForm && (
                  <LoanForm
                    onSubmit={(data) => {
                      store.addLoan(data)
                      setShowLoanForm(false)
                    }}
                    onCancel={() => setShowLoanForm(false)}
                  />
                )}
              </div>
            </Card>
          </TabsContent>

          {/* Scenarios */}
          <TabsContent value="scenarios">
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="text-xl font-semibold">Scenarios</h2>
                  <p className="text-sm text-gray-600">
                    Create scenarios to model different business outcomes. You need at least one scenario.
                  </p>
                </div>
                <Button onClick={() => setShowScenarioForm(!showScenarioForm)}>
                  {showScenarioForm ? 'Cancel' : 'Add Scenario'}
                </Button>
              </div>

              <div className="space-y-4">
                {store.scenarios.length > 0 && (
                  <div className="space-y-2">
                    {store.scenarios.map((scenario, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg flex justify-between items-center">
                        <div>
                          <p className="font-medium">{scenario.name}</p>
                          <p className="text-sm text-gray-600">{scenario.type}</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => store.deleteScenario(index)}>
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {store.scenarios.length === 0 && !showScenarioForm && (
                  <div className="text-center py-8 text-gray-500">
                    No scenarios yet. Click "Add Scenario" to create projections.
                  </div>
                )}

                {showScenarioForm && (
                  <ScenarioForm
                    onSubmit={(data) => {
                      store.addScenario(data)
                      setShowScenarioForm(false)
                    }}
                    onCancel={() => setShowScenarioForm(false)}
                  />
                )}
              </div>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Navigation */}
        <div className="flex justify-between">
          <Button variant="outline" onClick={handleBack} disabled={currentIndex === 0}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Button onClick={handleNext} disabled={!canGoNext}>
            {isLastStep ? 'View Projections' : 'Next'}
            {!isLastStep && <ArrowRight className="ml-2 h-4 w-4" />}
          </Button>
        </div>
      </div>
    </AppLayout>
  )
}
