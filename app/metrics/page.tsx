'use client'

import { useState, useMemo } from 'react'
import { AppLayout } from '@/components/layout/app-layout'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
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
import { calculateSaaSMetrics, benchmarkSaaSMetrics, calculateFinancialRatios } from '@/lib/financial/saas-metrics'
import { TrendingUp, Users, DollarSign, Target, AlertCircle, CheckCircle, Download } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toNumber, formatCurrency } from '@/lib/financial/decimal-utils'

export default function MetricsPage() {
  const router = useRouter()
  const store = useModelStore()
  const [selectedScenario, setSelectedScenario] = useState(0)
  const [selectedYear, setSelectedYear] = useState(0)

  // Export handler
  const handleExport = () => {
    if (!store.model || !projection || !allMetrics) return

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
      allMetrics,
      undefined, // cohorts
      {
        includeProjections: true,
        includeModel: true,
        includeMetrics: true,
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

  // Calculate metrics for selected year
  const metrics = useMemo(() => {
    if (!projection || !projection.years[selectedYear]) return null

    const currentYear = projection.years[selectedYear]
    const previousYear = selectedYear > 0 ? projection.years[selectedYear - 1] : null

    // Estimate customer count (simplified)
    const estimatedCustomers = toNumber(currentYear.recurringRevenue) > 0
      ? Math.max(10, Math.floor(toNumber(currentYear.recurringRevenue) / 1200)) // Assume $100/month average
      : 0

    const previousCustomers = previousYear
      ? Math.max(10, Math.floor(toNumber(previousYear.recurringRevenue) / 1200))
      : 0

    return calculateSaaSMetrics(currentYear, previousYear, estimatedCustomers, previousCustomers)
  }, [projection, selectedYear])

  const benchmarks = useMemo(() => {
    if (!metrics) return null
    return benchmarkSaaSMetrics(metrics)
  }, [metrics])

  const ratios = useMemo(() => {
    if (!projection || !projection.years[selectedYear]) return null
    return calculateFinancialRatios(projection.years[selectedYear])
  }, [projection, selectedYear])

  // Calculate metrics for all years for export
  const allMetrics = useMemo(() => {
    if (!projection) return null

    return projection.years.map((year, idx) => {
      const previousYear = idx > 0 ? projection.years[idx - 1] : null
      const estimatedCustomers = toNumber(year.recurringRevenue) > 0
        ? Math.max(10, Math.floor(toNumber(year.recurringRevenue) / 1200))
        : 0
      const previousCustomers = previousYear
        ? Math.max(10, Math.floor(toNumber(previousYear.recurringRevenue) / 1200))
        : 0

      return calculateSaaSMetrics(year, previousYear, estimatedCustomers, previousCustomers)
    })
  }, [projection])

  if (!store.model || !projection) {
    return (
      <AppLayout>
        <Card className="p-12 text-center">
          <h2 className="text-2xl font-semibold mb-4">No Model Found</h2>
          <p className="text-gray-600 mb-6">
            You need to create a financial model first before viewing metrics.
          </p>
          <Button onClick={() => router.push('/models/new')}>Create Model</Button>
        </Card>
      </AppLayout>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent':
        return 'text-green-600 bg-green-100'
      case 'good':
        return 'text-blue-600 bg-blue-100'
      case 'warning':
        return 'text-yellow-600 bg-yellow-100'
      case 'poor':
        return 'text-red-600 bg-red-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'excellent':
      case 'good':
        return <CheckCircle className="h-5 w-5" />
      case 'warning':
      case 'poor':
        return <AlertCircle className="h-5 w-5" />
      default:
        return null
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">SaaS Metrics & Ratios</h1>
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
            <Select
              value={selectedYear.toString()}
              onValueChange={(value) => setSelectedYear(parseInt(value))}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {projection.years.map((_, index) => (
                  <SelectItem key={index} value={index.toString()}>
                    Year {index + 1}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" className="gap-2" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Key Metrics Grid */}
        {metrics && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">MRR</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(metrics.mrr)}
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
                    <p className="text-sm text-gray-600">ARR</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(metrics.arr)}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Users className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Customers</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {metrics.customers.toLocaleString()}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Target className="h-6 w-6 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">ARPA</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(metrics.arpa)}
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Unit Economics */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">Unit Economics</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">CAC (Customer Acquisition Cost)</p>
                  <p className="text-3xl font-bold text-gray-900">{formatCurrency(metrics.cac)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">LTV (Lifetime Value)</p>
                  <p className="text-3xl font-bold text-gray-900">{formatCurrency(metrics.ltv)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">LTV:CAC Ratio</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {toNumber(metrics.ltvCacRatio).toFixed(2)}x
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Target: &gt; 3x</p>
                </div>
              </div>
            </Card>

            {/* Benchmarks */}
            {benchmarks && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4">SaaS Benchmarks</h2>
                <div className="space-y-4">
                  {Object.entries(benchmarks).map(([key, benchmark]) => (
                    <div key={key} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium capitalize">
                            {key.replace(/([A-Z])/g, ' $1').trim()}
                          </p>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(benchmark.status)}`}>
                            {getStatusIcon(benchmark.status)}
                            {benchmark.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{benchmark.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-gray-900">
                          {key.includes('Ratio') || key.includes('Multiple')
                            ? `${toNumber(benchmark.value).toFixed(2)}x`
                            : key.includes('Months')
                            ? `${toNumber(benchmark.value).toFixed(0)}mo`
                            : `${toNumber(benchmark.value).toFixed(1)}%`}
                        </p>
                        <p className="text-xs text-gray-500">
                          Target: {benchmark.benchmark}
                          {key.includes('Ratio') || key.includes('Multiple') ? 'x' : key.includes('Months') ? 'mo' : '%'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Growth Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4">Growth Metrics</h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-600">MRR Growth Rate</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {toNumber(metrics.mrrGrowthRate).toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">New MRR</p>
                    <p className="text-2xl font-bold text-green-600">
                      +{formatCurrency(metrics.newMRR)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Churned MRR</p>
                    <p className="text-2xl font-bold text-red-600">
                      -{formatCurrency(metrics.churnedMRR)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Quick Ratio</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {toNumber(metrics.quickRatio).toFixed(2)}x
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4">Retention Metrics</h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-600">Logo Retention</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {toNumber(metrics.logoRetention).toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Net Revenue Retention (NRR)</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {toNumber(metrics.netRevenueRetention).toFixed(1)}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Target: &gt; 100%</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Customer Churn Rate</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {toNumber(metrics.customerChurnRate).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Financial Ratios */}
            {ratios && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4">Financial Ratios</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <h3 className="font-medium mb-3">Profitability</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Gross Margin</span>
                        <span className="font-medium">{toNumber(ratios.grossMargin).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Operating Margin</span>
                        <span className="font-medium">{toNumber(ratios.operatingMargin).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Net Margin</span>
                        <span className="font-medium">{toNumber(ratios.netMargin).toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-medium mb-3">Returns</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">ROA</span>
                        <span className="font-medium">{toNumber(ratios.returnOnAssets).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">ROE</span>
                        <span className="font-medium">{toNumber(ratios.returnOnEquity).toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-medium mb-3">Efficiency</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Magic Number</span>
                        <span className="font-medium">{toNumber(metrics.magicNumber).toFixed(2)}x</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Rule of 40</span>
                        <span className="font-medium">{toNumber(metrics.ruleOf40).toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* Runway */}
            <Card className="p-6 bg-gradient-to-r from-purple-50 to-blue-50">
              <h2 className="text-xl font-semibold mb-4">Cash Runway</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Cash Balance</p>
                  <p className="text-3xl font-bold text-gray-900">{formatCurrency(metrics.cashBalance)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Monthly Burn</p>
                  <p className="text-3xl font-bold text-gray-900">{formatCurrency(metrics.monthlyBurn)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Runway</p>
                  <p className="text-3xl font-bold text-purple-600">
                    {toNumber(metrics.runwayMonths) > 900 ? '∞' : `${toNumber(metrics.runwayMonths).toFixed(0)} months`}
                  </p>
                </div>
              </div>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  )
}
