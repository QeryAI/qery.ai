"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"

interface UsageData {
  summary: {
    totalCost: number
    totalRequests: number
    totalTokens: number
  }
  dailyUsage: Record<string, number>
  month: string
}

export default function UsageDashboard() {
  const [usageData, setUsageData] = useState<UsageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState<string>("")

  // Generate last 12 months for dropdown
  const generateMonths = () => {
    const months = []
    const now = new Date()
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const value = date.toISOString().slice(0, 7) // YYYY-MM
      const label = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
      months.push({ value, label })
    }
    return months
  }

  const months = generateMonths()

  useEffect(() => {
    if (!selectedMonth) {
      setSelectedMonth(months[0].value)
    }
  }, [months])

  useEffect(() => {
    if (selectedMonth) {
      fetchUsageData(selectedMonth)
    }
  }, [selectedMonth])

  const fetchUsageData = async (month: string) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/usage?month=${month}`)
      if (response.ok) {
        const data = await response.json()
        setUsageData(data)
      }
    } catch (error) {
      console.error("Failed to fetch usage data:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Usage Dashboard</h1>
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-40" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!usageData) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4">Usage Dashboard</h1>
          <p className="text-muted-foreground">Failed to load usage data</p>
        </div>
      </div>
    )
  }

  // Prepare chart data
  const chartData = Object.entries(usageData.dailyUsage)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, cost]) => ({
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      cost,
      fullDate: date
    }))

  const maxCost = Math.max(...chartData.map(d => d.cost), 0)

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Usage Dashboard</h1>
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select month" />
          </SelectTrigger>
          <SelectContent>
            {months.map((month) => (
              <SelectItem key={month.value} value={month.value}>
                {month.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(usageData.summary.totalCost)}</div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(usageData.summary.totalRequests)}</div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tokens</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(usageData.summary.totalTokens)}</div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Daily Usage Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Usage - {new Date(usageData.month + '-01').toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No usage data for this month
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-end space-x-2 h-64">
                {chartData.map((day, index) => (
                  <div key={day.fullDate} className="flex-1 flex flex-col items-center space-y-2">
                    <div
                      className="w-full bg-blue-500 rounded-t transition-all duration-300 hover:bg-blue-600"
                      style={{
                        height: maxCost > 0 ? `${(day.cost / maxCost) * 200}px` : '0px',
                        minHeight: day.cost > 0 ? '4px' : '0px'
                      }}
                      title={`${day.date}: ${formatCurrency(day.cost)}`}
                    />
                    <div className="text-xs text-muted-foreground transform -rotate-45 origin-top">
                      {day.date}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-center text-sm text-muted-foreground">
                Cost per day (USD)
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}