'use client'

import { useMemo } from 'react'
import { AppLayout } from '@/components/layout/app-layout'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useModelStore } from '@/lib/store/model-store'
import { FinancialCalculator } from '@/lib/financial/calculator'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useRouter } from 'next/navigation'
import { toNumber, formatCurrency } from '@/lib/financial/decimal-utils'

export default function ComparePage() {
  const router = useRouter()
  const store = useModelStore()

  // Calculate projections for all scenarios
  const projections = useMemo(() => {
    if (!store.model || store.scenarios.length === 0) return []

    return store.scenarios.map((scenario) => {
      try {
        const projection = FinancialCalculator.generateProjection(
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

        return {
          name: scenario.name,
          type: scenario.type,
          projection,
        }
      } catch (error) {
        console.error(`Projection error for ${scenario.name}:`, error)
        return null
      }
    }).filter(Boolean)
  }, [store])

  // Format data for comparison charts
  const comparisonData = useMemo(() => {
    if (projections.length === 0) return []

    const years = projections[0]?.projection.years.length || 0
    const data = []

    for (let i = 0; i < years; i++) {
      const yearData: any = { year: `Year ${i + 1}` }

      projections.forEach((proj) => {
        if (proj && proj.projection.years[i]) {
          const year = proj.projection.years[i]
          yearData[`${proj.name}_revenue`] = toNumber(year.revenue)
          yearData[`${proj.name}_profit`] = toNumber(year.netIncome)
          yearData[`${proj.name}_cashflow`] = toNumber(year.netCashFlow)
        }
      })

      data.push(yearData)
    }

    return data
  }, [projections])

  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

  if (!store.model) {
    return (
      <AppLayout>
        <Card className="p-12 text-center">
          <h2 className="text-2xl font-semibold mb-4">No Model Found</h2>
          <p className="text-gray-600 mb-6">
            You need to create a financial model first before comparing scenarios.
          </p>
          <Button onClick={() => router.push('/models/new')}>Create Model</Button>
        </Card>
      </AppLayout>
    )
  }

  if (store.scenarios.length < 2) {
    return (
      <AppLayout>
        <Card className="p-12 text-center">
          <h2 className="text-2xl font-semibold mb-4">Not Enough Scenarios</h2>
          <p className="text-gray-600 mb-6">
            You need at least 2 scenarios to compare. Add more scenarios to your model.
          </p>
          <Button onClick={() => router.push('/models/new?tab=scenarios')}>Add Scenarios</Button>
        </Card>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Scenario Comparison</h1>
          <p className="mt-2 text-gray-600">{store.model.name} - Comparing {projections.length} scenarios</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {projections.map((proj, index) => {
            if (!proj) return null
            return (
              <Card key={index} className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: colors[index % colors.length] }}
                  />
                  <h3 className="font-semibold text-lg">{proj.name}</h3>
                  <span className="px-2 py-1 bg-gray-100 rounded text-xs font-medium text-gray-600">
                    {proj.type}
                  </span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Total Revenue</p>
                    <p className="text-xl font-bold text-gray-900">
                      {formatCurrency(proj.projection.summary.totalRevenue)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Profit</p>
                    <p className="text-xl font-bold text-gray-900">
                      {formatCurrency(proj.projection.summary.totalProfit)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">CAGR</p>
                    <p className="text-xl font-bold text-gray-900">
                      {toNumber(proj.projection.summary.cagr).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>

        {/* Revenue Comparison Chart */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Revenue Comparison</h2>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
              <Legend />
              {projections.map((proj, index) => {
                if (!proj) return null
                return (
                  <Line
                    key={index}
                    type="monotone"
                    dataKey={`${proj.name}_revenue`}
                    stroke={colors[index % colors.length]}
                    strokeWidth={2}
                    name={`${proj.name} Revenue`}
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Profit Comparison Chart */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Net Profit Comparison</h2>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
              <Legend />
              {projections.map((proj, index) => {
                if (!proj) return null
                return (
                  <Line
                    key={index}
                    type="monotone"
                    dataKey={`${proj.name}_profit`}
                    stroke={colors[index % colors.length]}
                    strokeWidth={2}
                    name={`${proj.name} Profit`}
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Cash Flow Comparison Chart */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Cash Flow Comparison</h2>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
              <Legend />
              {projections.map((proj, index) => {
                if (!proj) return null
                return (
                  <Line
                    key={index}
                    type="monotone"
                    dataKey={`${proj.name}_cashflow`}
                    stroke={colors[index % colors.length]}
                    strokeWidth={2}
                    name={`${proj.name} Cash Flow`}
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Side-by-Side Comparison Table */}
        <Card className="p-6 overflow-x-auto">
          <h2 className="text-xl font-semibold mb-4">Detailed Comparison</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2">Metric</th>
                {projections.map((proj, index) => (
                  <th key={index} className="text-right p-2">{proj?.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium">Total Revenue</td>
                {projections.map((proj, index) => (
                  <td key={index} className="text-right p-2">
                    {proj && formatCurrency(proj.projection.summary.totalRevenue)}
                  </td>
                ))}
              </tr>
              <tr className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium">Total Expenses</td>
                {projections.map((proj, index) => (
                  <td key={index} className="text-right p-2">
                    {proj && formatCurrency(proj.projection.summary.totalExpenses)}
                  </td>
                ))}
              </tr>
              <tr className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium">Total Profit</td>
                {projections.map((proj, index) => (
                  <td key={index} className="text-right p-2">
                    {proj && formatCurrency(proj.projection.summary.totalProfit)}
                  </td>
                ))}
              </tr>
              <tr className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium">Avg Gross Margin</td>
                {projections.map((proj, index) => (
                  <td key={index} className="text-right p-2">
                    {proj && `${toNumber(proj.projection.summary.avgGrossMargin).toFixed(1)}%`}
                  </td>
                ))}
              </tr>
              <tr className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium">Avg Net Margin</td>
                {projections.map((proj, index) => (
                  <td key={index} className="text-right p-2">
                    {proj && `${toNumber(proj.projection.summary.avgNetMargin).toFixed(1)}%`}
                  </td>
                ))}
              </tr>
              <tr className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium">CAGR</td>
                {projections.map((proj, index) => (
                  <td key={index} className="text-right p-2">
                    {proj && `${toNumber(proj.projection.summary.cagr).toFixed(1)}%`}
                  </td>
                ))}
              </tr>
              <tr className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium">Peak Employee Count</td>
                {projections.map((proj, index) => (
                  <td key={index} className="text-right p-2">
                    {proj && proj.projection.summary.peakEmployeeCount}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Card>
      </div>
    </AppLayout>
  )
}
