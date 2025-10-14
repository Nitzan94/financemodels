'use client'

import { AppLayout } from '@/components/layout/app-layout'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Plus, TrendingUp, DollarSign, Users, Calendar } from 'lucide-react'
import Link from 'next/link'
import { useModelStore, useModelStats } from '@/lib/store/model-store'

export default function DashboardPage() {
  const { model } = useModelStore()
  const stats = useModelStats()

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Hero Section */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-2 text-gray-600">
            Financial modeling and projections for your business
          </p>
        </div>

        {/* Quick Stats */}
        {model ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Revenue Sources</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalRevenues}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Expenses</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalExpenses}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Users className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Employees</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalEmployees}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Projection Years</p>
                  <p className="text-2xl font-bold text-gray-900">{model.years}</p>
                </div>
              </div>
            </Card>
          </div>
        ) : null}

        {/* Main Content */}
        {model ? (
          <div className="space-y-6">
            {/* Current Model Info */}
            <Card className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">{model.name}</h2>
                  {model.description && (
                    <p className="mt-1 text-gray-600">{model.description}</p>
                  )}
                  <div className="mt-4 flex gap-4 text-sm text-gray-500">
                    <span>Start Date: {new Date(model.startDate).toLocaleDateString()}</span>
                    <span>Duration: {model.years} years</span>
                    <span>Currency: {model.currency}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link href="/models/edit">
                    <Button variant="outline">Edit Model</Button>
                  </Link>
                  <Link href="/projections">
                    <Button>View Projections</Button>
                  </Link>
                </div>
              </div>
            </Card>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link href="/models/edit?tab=revenues">
                <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer">
                  <h3 className="font-semibold text-gray-900">Manage Revenues</h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Add or edit revenue sources for your model
                  </p>
                  <p className="mt-4 text-2xl font-bold text-blue-600">
                    {stats.totalRevenues} sources
                  </p>
                </Card>
              </Link>

              <Link href="/models/edit?tab=expenses">
                <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer">
                  <h3 className="font-semibold text-gray-900">Manage Expenses</h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Track and categorize your business expenses
                  </p>
                  <p className="mt-4 text-2xl font-bold text-red-600">
                    {stats.totalExpenses} expenses
                  </p>
                </Card>
              </Link>

              <Link href="/models/edit?tab=scenarios">
                <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer">
                  <h3 className="font-semibold text-gray-900">Scenarios</h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Compare different business scenarios
                  </p>
                  <p className="mt-4 text-2xl font-bold text-purple-600">
                    {stats.totalScenarios} scenarios
                  </p>
                </Card>
              </Link>

              <Link href="/cohorts">
                <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer">
                  <h3 className="font-semibold text-gray-900">Cohort Analysis</h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Track customer retention and revenue patterns
                  </p>
                  <p className="mt-4 text-2xl font-bold text-green-600">
                    View Analysis
                  </p>
                </Card>
              </Link>
            </div>
          </div>
        ) : (
          // Empty State
          <Card className="p-12 text-center">
            <div className="max-w-md mx-auto">
              <div className="h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                <Plus className="h-8 w-8 text-blue-600" />
              </div>
              <h2 className="mt-6 text-2xl font-semibold text-gray-900">
                Create Your First Financial Model
              </h2>
              <p className="mt-2 text-gray-600">
                Get started by creating a financial model for your business. Add revenue sources,
                expenses, employees, and see projections.
              </p>
              <Link href="/models/new">
                <Button size="lg" className="mt-6 gap-2">
                  <Plus className="h-5 w-5" />
                  Create New Model
                </Button>
              </Link>
            </div>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
