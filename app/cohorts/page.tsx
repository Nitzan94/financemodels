'use client'

import { useModelStore } from '@/lib/store/model-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FinancialCalculator } from '@/lib/financial/calculator'
import { CohortAnalyzer, type CohortAnalysis } from '@/lib/financial/cohort-analysis'
import { useMemo, useState } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'
import { TrendingDown, TrendingUp, Users, DollarSign, Clock, Target } from 'lucide-react'

export default function CohortsPage() {
  const store = useModelStore()
  const [selectedScenario, setSelectedScenario] = useState<string>('')

  const scenario = useMemo(() => {
    if (selectedScenario) {
      return store.scenarios.find(s => s.id === selectedScenario) || store.scenarios[0]
    }
    return store.scenarios[0]
  }, [store.scenarios, selectedScenario])

  const cohortAnalysis = useMemo((): CohortAnalysis | null => {
    if (!store.model || !scenario) return null

    try {
      const projection = FinancialCalculator.generateProjection(
        store.revenues,
        store.expenses,
        store.employees,
        store.loans,
        scenario,
        new Date(store.model.startDate),
        store.model.projectionYears
      )

      // Estimate initial customers (10 per 1000 of MRR)
      const firstYearMRR = projection.years[0]?.recurringRevenue.dividedBy(12).toNumber() || 10000
      const estimatedCustomers = Math.max(10, Math.round(firstYearMRR / 1000))

      // Estimate CAC (assume 20% of first year sales & marketing)
      const avgCAC = projection.years[0]?.salesMarketing
        .dividedBy(estimatedCustomers)
        .times(0.2)
        .toNumber() || 1000

      return CohortAnalyzer.analyzeCohorts(
        projection.years,
        estimatedCustomers,
        avgCAC,
        3 // Quarterly cohorts
      )
    } catch (error) {
      console.error('Failed to generate cohort analysis:', error)
      return null
    }
  }, [store, scenario])

  if (!store.model) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>No Model Found</CardTitle>
            <CardDescription>Create a financial model first to view cohort analysis</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (!cohortAnalysis) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Unable to Generate Analysis</CardTitle>
            <CardDescription>Add revenues and scenarios to see cohort analysis</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  // Prepare retention chart data
  const retentionChartData = cohortAnalysis.cohorts.map(cohort => ({
    name: cohort.cohortName,
    retention: cohort.periods[2]?.retentionRate.toNumber() || 0,
    revenueRetention: cohort.periods[2]?.revenueRetentionRate.toNumber() || 0,
  }))

  // Prepare cohort timeline data (track first cohort over time)
  const firstCohort = cohortAnalysis.cohorts[0]
  const cohortTimelineData = firstCohort?.periods.map(period => ({
    period: `Q${period.periodNumber + 1}`,
    customers: period.customers,
    retention: period.retentionRate.toNumber(),
    revenue: period.revenue.toNumber(),
  })) || []

  // Prepare churn analysis data
  const churnData = cohortAnalysis.cohorts.map(cohort => {
    const period = cohort.periods[1] || cohort.periods[0]
    return {
      name: cohort.cohortName,
      churnRate: period?.churnRate.toNumber() || 0,
      revenueChurn: period?.revenueChurnRate.toNumber() || 0,
    }
  })

  // Generate heatmap data
  const heatmapData = CohortAnalyzer.generateRetentionHeatmap(cohortAnalysis.cohorts)

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Cohort Analysis</h1>
          <p className="text-muted-foreground mt-1">
            Track customer retention and revenue patterns over time
          </p>
        </div>
        <Select value={selectedScenario} onValueChange={setSelectedScenario}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder={scenario?.name || 'Select scenario'} />
          </SelectTrigger>
          <SelectContent>
            {store.scenarios.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Retention Rate</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cohortAnalysis.summary.avgRetentionRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">Customer retention at 6 months</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue Retention</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cohortAnalysis.summary.avgRevenueRetention.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">Revenue retained vs original</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Churn Rate</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cohortAnalysis.summary.avgChurnRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">Per quarter</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Payback Period</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cohortAnalysis.summary.paybackPeriods} mo
            </div>
            <p className="text-xs text-muted-foreground">Time to recover CAC</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="retention" className="space-y-4">
        <TabsList>
          <TabsTrigger value="retention">Retention Overview</TabsTrigger>
          <TabsTrigger value="timeline">Cohort Timeline</TabsTrigger>
          <TabsTrigger value="churn">Churn Analysis</TabsTrigger>
          <TabsTrigger value="heatmap">Retention Heatmap</TabsTrigger>
          <TabsTrigger value="table">Cohort Details</TabsTrigger>
        </TabsList>

        {/* Retention Overview */}
        <TabsContent value="retention" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Retention by Cohort</CardTitle>
              <CardDescription>Customer and revenue retention rates at 6-month mark</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={retentionChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 100]} label={{ value: 'Retention %', angle: -90, position: 'insideLeft' }} />
                  <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                  <Legend />
                  <Bar dataKey="retention" fill="#3b82f6" name="Customer Retention" />
                  <Bar dataKey="revenueRetention" fill="#10b981" name="Revenue Retention" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cohort Timeline */}
        <TabsContent value="timeline" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{firstCohort?.cohortName} - Customer Journey</CardTitle>
              <CardDescription>Track the first cohort over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={cohortTimelineData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="customers" stroke="#3b82f6" name="Customers" strokeWidth={2} />
                  <Line yAxisId="right" type="monotone" dataKey="retention" stroke="#10b981" name="Retention %" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Revenue Over Time</CardTitle>
              <CardDescription>Cohort revenue trajectory</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={cohortTimelineData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
                  <Line type="monotone" dataKey="revenue" stroke="#8b5cf6" name="Revenue" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Churn Analysis */}
        <TabsContent value="churn" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Churn Rate by Cohort</CardTitle>
              <CardDescription>Customer and revenue churn rates</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={churnData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis label={{ value: 'Churn %', angle: -90, position: 'insideLeft' }} />
                  <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                  <Legend />
                  <Bar dataKey="churnRate" fill="#ef4444" name="Customer Churn" />
                  <Bar dataKey="revenueChurn" fill="#f97316" name="Revenue Churn" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Churn Insights</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Average Customer Churn</span>
                    <span className="text-sm font-bold">{cohortAnalysis.summary.avgChurnRate.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-red-500 h-2 rounded-full"
                      style={{ width: `${Math.min(cohortAnalysis.summary.avgChurnRate.toNumber(), 100)}%` }}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    {cohortAnalysis.summary.avgChurnRate.lessThan(5)
                      ? 'Excellent - Your churn rate is very low!'
                      : cohortAnalysis.summary.avgChurnRate.lessThan(10)
                      ? 'Good - Churn rate is within acceptable range'
                      : 'Warning - Consider improving customer retention'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Retention Goal</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Current Retention</span>
                    <span className="text-sm font-bold">{cohortAnalysis.summary.avgRetentionRate.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full"
                      style={{ width: `${cohortAnalysis.summary.avgRetentionRate.toNumber()}%` }}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Target: 90% retention at 6 months
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Retention Heatmap */}
        <TabsContent value="heatmap" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Retention Heatmap</CardTitle>
              <CardDescription>Visual representation of retention rates across all cohorts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="border p-2 text-left font-medium">Cohort</th>
                      {Array.from({ length: heatmapData[0]?.length || 0 }, (_, i) => (
                        <th key={i} className="border p-2 text-center font-medium">Q{i + 1}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cohortAnalysis.cohorts.map((cohort, i) => (
                      <tr key={cohort.cohortName}>
                        <td className="border p-2 font-medium">{cohort.cohortName}</td>
                        {heatmapData[i]?.map((value, j) => {
                          const color = value === 0
                            ? 'bg-gray-100'
                            : value >= 90
                            ? 'bg-green-500 text-white'
                            : value >= 75
                            ? 'bg-green-400'
                            : value >= 60
                            ? 'bg-yellow-400'
                            : value >= 50
                            ? 'bg-orange-400'
                            : 'bg-red-400 text-white'

                          return (
                            <td key={j} className={`border p-2 text-center ${color}`}>
                              {value > 0 ? `${value.toFixed(0)}%` : '-'}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex items-center gap-4 text-sm">
                <span className="font-medium">Legend:</span>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-500 rounded"></div>
                  <span>90%+</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-400 rounded"></div>
                  <span>75-89%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-yellow-400 rounded"></div>
                  <span>60-74%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-orange-400 rounded"></div>
                  <span>50-59%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-red-400 rounded"></div>
                  <span>&lt;50%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Detailed Table */}
        <TabsContent value="table" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Cohort Details</CardTitle>
              <CardDescription>Detailed breakdown of each cohort</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {cohortAnalysis.cohorts.map((cohort) => (
                  <div key={cohort.cohortName} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold">{cohort.cohortName}</h3>
                      <div className="text-sm text-muted-foreground">
                        {cohort.initialCustomers} customers | ${cohort.initialRevenue.toFixed(0)}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left p-2">Period</th>
                            <th className="text-right p-2">Customers</th>
                            <th className="text-right p-2">Revenue</th>
                            <th className="text-right p-2">Retention %</th>
                            <th className="text-right p-2">Revenue Retention %</th>
                            <th className="text-right p-2">Churn %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cohort.periods.map((period) => (
                            <tr key={period.periodNumber} className="border-b">
                              <td className="p-2">Q{period.periodNumber + 1}</td>
                              <td className="text-right p-2">{period.customers}</td>
                              <td className="text-right p-2">${period.revenue.toFixed(0)}</td>
                              <td className="text-right p-2">{period.retentionRate.toFixed(1)}%</td>
                              <td className="text-right p-2">{period.revenueRetentionRate.toFixed(1)}%</td>
                              <td className="text-right p-2">{period.churnRate.toFixed(1)}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
