'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/app-layout'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useModelStore } from '@/lib/store/model-store'
import { FinancialCalculator } from '@/lib/financial/calculator'
import { ExcelExporter } from '@/lib/export/excel-export'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { TrendingUp, DollarSign, TrendingDown, Download } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toNumber, formatCurrency } from '@/lib/financial/decimal-utils'

export default function ProjectionsPage() {
  const router = useRouter()
  const store = useModelStore()
  const [selectedScenario, setSelectedScenario] = useState(0)

  // Export handler
  const handleExport = () => {
    if (!store.model || !projection) return

    const scenario = store.scenarios[selectedScenario]

    ExcelExporter.exportToExcel(
      {
        id: '',
        name: store.model.name,
        description: store.model.description || '',
        startDate: new Date(store.model.startDate),
        projectionYears: store.model.years,
        currency: store.model.currency,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      store.revenues.map(r => ({
        ...r,
        startDate: new Date(r.startDate),
        endDate: r.endDate ? new Date(r.endDate) : undefined,
      })),
      store.expenses.map(e => ({
        ...e,
        startDate: new Date(e.startDate),
        endDate: e.endDate ? new Date(e.endDate) : undefined,
      })),
      store.employees.map(emp => ({
        ...emp,
        startDate: new Date(emp.startDate),
        endDate: emp.endDate ? new Date(emp.endDate) : undefined,
      })),
      store.loans.map(l => ({
        ...l,
        originationDate: new Date(l.originationDate),
        maturityDate: new Date(l.maturityDate),
      })),
      store.scenarios.map(s => ({
        id: '',
        modelId: '',
        name: s.name,
        type: s.type,
        description: s.description,
        assumptions: s.assumptions,
        createdAt: new Date(),
      })),
      projection,
      undefined, // metrics
      undefined, // cohorts
      {
        includeProjections: true,
        includeModel: true,
        scenarioName: scenario?.name,
      }
    )
  }

  // Calculate projections
  const projection = useMemo(() => {
    if (!store.model || store.scenarios.length === 0) return null

    const scenario = store.scenarios[selectedScenario]
    if (!scenario) return null

    try {
      return FinancialCalculator.generateProjection(
        store.revenues.map(r => ({
          ...r,
          startDate: new Date(r.startDate),
          endDate: r.endDate ? new Date(r.endDate) : undefined,
        })),
        store.expenses.map(e => ({
          ...e,
          startDate: new Date(e.startDate),
          endDate: e.endDate ? new Date(e.endDate) : undefined,
        })),
        store.employees.map(emp => ({
          ...emp,
          startDate: new Date(emp.startDate),
          endDate: emp.endDate ? new Date(emp.endDate) : undefined,
        })),
        store.loans.map(l => ({
          ...l,
          originationDate: new Date(l.originationDate),
          maturityDate: new Date(l.maturityDate),
        })),
        {
          id: '',
          modelId: '',
          name: scenario.name,
          type: scenario.type,
          description: scenario.description,
          assumptions: scenario.assumptions,
          createdAt: new Date(),
        },
        new Date(store.model.startDate),
        store.model.years
      )
    } catch (error) {
      console.error('Projection error:', error)
      return null
    }
  }, [store, selectedScenario])

  // Format data for charts
  const chartData = useMemo(() => {
    if (!projection) return []
    return projection.years.map(year => ({
      year: `Year ${year.year}`,
      revenue: toNumber(year.revenue),
      expenses: toNumber(year.totalExpenses),
      profit: toNumber(year.netIncome),
      cashFlow: toNumber(year.netCashFlow),
    }))
  }, [projection])

  if (!store.model) {
    return (
      <AppLayout>
        <Card className="p-12 text-center">
          <h2 className="text-2xl font-semibold mb-4">No Model Found</h2>
          <p className="text-gray-600 mb-6">
            You need to create a financial model first before viewing projections.
          </p>
          <Button onClick={() => router.push('/models/new')}>Create Model</Button>
        </Card>
      </AppLayout>
    )
  }

  if (store.scenarios.length === 0) {
    return (
      <AppLayout>
        <Card className="p-12 text-center">
          <h2 className="text-2xl font-semibold mb-4">No Scenarios Found</h2>
          <p className="text-gray-600 mb-6">
            You need to add at least one scenario to generate projections.
          </p>
          <Button onClick={() => router.push('/models/new?tab=scenarios')}>Add Scenario</Button>
        </Card>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Financial Projections</h1>
            <p className="mt-2 text-gray-600">{store.model.name}</p>
          </div>
          <div className="flex gap-3">
            <Select
              value={selectedScenario.toString()}
              onValueChange={(value) => setSelectedScenario(parseInt(value))}
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {store.scenarios.map((scenario, index) => (
                  <SelectItem key={index} value={index.toString()}>
                    {scenario.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" className="gap-2" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export to Excel
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        {projection && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(projection.summary.totalRevenue)}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <TrendingDown className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Expenses</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(projection.summary.totalExpenses)}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Net Profit</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(projection.summary.totalProfit)}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">CAGR</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {toNumber(projection.summary.cagr).toFixed(1)}%
                  </p>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Charts */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="expenses">Expenses</TabsTrigger>
            <TabsTrigger value="cashflow">Cash Flow</TabsTrigger>
            <TabsTrigger value="details">Detailed Table</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Revenue vs Expenses vs Profit</h3>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} name="Revenue" />
                  <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="Expenses" />
                  <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} name="Net Profit" />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </TabsContent>

          {/* Revenue Tab */}
          <TabsContent value="revenue" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Revenue Growth</h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="revenue" fill="#3b82f6" name="Total Revenue" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            {projection && (
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-6">
                  <h4 className="font-semibold mb-2">Average Gross Margin</h4>
                  <p className="text-3xl font-bold text-blue-600">
                    {toNumber(projection.summary.avgGrossMargin).toFixed(1)}%
                  </p>
                </Card>
                <Card className="p-6">
                  <h4 className="font-semibold mb-2">Average Net Margin</h4>
                  <p className="text-3xl font-bold text-green-600">
                    {toNumber(projection.summary.avgNetMargin).toFixed(1)}%
                  </p>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* Expenses Tab */}
          <TabsContent value="expenses" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Expense Breakdown</h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="expenses" fill="#ef4444" name="Total Expenses" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </TabsContent>

          {/* Cash Flow Tab */}
          <TabsContent value="cashflow" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Net Cash Flow</h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="cashFlow" fill="#8b5cf6" name="Net Cash Flow" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </TabsContent>

          {/* Detailed Table Tab */}
          <TabsContent value="details">
            <Card className="p-6 overflow-x-auto">
              <h3 className="text-lg font-semibold mb-4">Detailed Projections</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Year</th>
                    <th className="text-right p-2">Revenue</th>
                    <th className="text-right p-2">Expenses</th>
                    <th className="text-right p-2">Gross Profit</th>
                    <th className="text-right p-2">EBITDA</th>
                    <th className="text-right p-2">Net Income</th>
                    <th className="text-right p-2">Cash Flow</th>
                    <th className="text-right p-2">Employees</th>
                  </tr>
                </thead>
                <tbody>
                  {projection?.years.map((year) => (
                    <tr key={year.year} className="border-b hover:bg-gray-50">
                      <td className="p-2">Year {year.year}</td>
                      <td className="text-right p-2">{formatCurrency(year.revenue)}</td>
                      <td className="text-right p-2">{formatCurrency(year.totalExpenses)}</td>
                      <td className="text-right p-2">{formatCurrency(year.grossProfit)}</td>
                      <td className="text-right p-2">{formatCurrency(year.ebitda)}</td>
                      <td className="text-right p-2">{formatCurrency(year.netIncome)}</td>
                      <td className="text-right p-2">{formatCurrency(year.netCashFlow)}</td>
                      <td className="text-right p-2">{year.employeeCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  )
}
