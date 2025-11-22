'use client'

import { useEffect, useState } from 'react'
import { getTrips, getVehicles, getDrivers, getIncidents } from '@/lib/api'
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  Truck,
  Users,
  AlertTriangle,
  CheckCircle2,
  Activity,
  MapPin,
  Clock,
  Target,
  Zap,
  Award,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react'

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalTrips: 0,
    completedTrips: 0,
    activeTrips: 0,
    cancelledTrips: 0,
    totalVehicles: 0,
    activeVehicles: 0,
    totalDrivers: 0,
    activeDrivers: 0,
    totalIncidents: 0,
    resolvedIncidents: 0,
  })

  useEffect(() => {
    loadAnalytics()
  }, [])

  const loadAnalytics = async () => {
    try {
      const [trips, vehicles, drivers, incidents] = await Promise.all([
        getTrips(),
        getVehicles(),
        getDrivers(),
        getIncidents(),
      ])

      setStats({
        totalTrips: trips.length,
        completedTrips: trips.filter((t: any) => t.status === 'completed').length,
        activeTrips: trips.filter((t: any) => t.status === 'in_progress').length,
        cancelledTrips: trips.filter((t: any) => t.status === 'cancelled').length,
        totalVehicles: vehicles.length,
        activeVehicles: vehicles.filter((v: any) => v.status === 'in_use').length,
        totalDrivers: drivers.length,
        activeDrivers: drivers.filter((d: any) => d.status === 'on_trip').length,
        totalIncidents: incidents.length,
        resolvedIncidents: incidents.filter((i: any) => i.status === 'resolved').length,
      })
    } catch (error) {
      console.error('Failed to load analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const kpis = [
    {
      label: 'Trip Completion Rate',
      value:
        stats.totalTrips > 0
          ? `${Math.round((stats.completedTrips / stats.totalTrips) * 100)}%`
          : '0%',
      change: '+5.2%',
      trend: 'up',
      icon: Target,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-500/10',
      textColor: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Vehicle Utilization',
      value:
        stats.totalVehicles > 0
          ? `${Math.round((stats.activeVehicles / stats.totalVehicles) * 100)}%`
          : '0%',
      change: '+3.1%',
      trend: 'up',
      icon: Truck,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-500/10',
      textColor: 'text-green-600 dark:text-green-400',
    },
    {
      label: 'Driver Efficiency',
      value:
        stats.totalDrivers > 0
          ? `${Math.round((stats.activeDrivers / stats.totalDrivers) * 100)}%`
          : '0%',
      change: '+2.8%',
      trend: 'up',
      icon: Users,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-500/10',
      textColor: 'text-purple-600 dark:text-purple-400',
    },
    {
      label: 'Incident Resolution',
      value:
        stats.totalIncidents > 0
          ? `${Math.round((stats.resolvedIncidents / stats.totalIncidents) * 100)}%`
          : '100%',
      change: '-1.2%',
      trend: 'down',
      icon: AlertTriangle,
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-500/10',
      textColor: 'text-orange-600 dark:text-orange-400',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-3xl font-bold text-black dark:text-white">
              Analytics Dashboard
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            Phân tích hiệu suất và xu hướng hệ thống
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full">
          <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-pulse" />
          <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
            Live Data
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 dark:border-gray-800"></div>
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent absolute top-0 left-0"></div>
          </div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">
            Đang tải dữ liệu phân tích...
          </p>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {kpis.map((kpi, i) => {
              const Icon = kpi.icon
              const TrendIcon = kpi.trend === 'up' ? ArrowUpRight : ArrowDownRight
              return (
                <div
                  key={i}
                  className="group relative bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6 hover:shadow-xl dark:hover:border-white/20 transition-all overflow-hidden"
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${kpi.color} opacity-0 group-hover:opacity-5 transition-opacity`}
                  ></div>

                  <div className="relative">
                    <div className="flex items-start justify-between mb-4">
                      <div
                        className={`${kpi.bgColor} p-3 rounded-xl group-hover:scale-110 transition-transform`}
                      >
                        <Icon className={`w-6 h-6 ${kpi.textColor}`} />
                      </div>
                      <div
                        className={`flex items-center gap-1 px-2 py-1 rounded-lg ${
                          kpi.trend === 'up'
                            ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                            : 'bg-red-500/10 text-red-600 dark:text-red-400'
                        }`}
                      >
                        <TrendIcon className="w-3.5 h-3.5" />
                        <span className="text-xs font-semibold">{kpi.change}</span>
                      </div>
                    </div>

                    <div className="text-3xl font-bold text-black dark:text-white mb-2">
                      {kpi.value}
                    </div>

                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {kpi.label}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Trip Status Distribution */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="text-lg font-semibold text-black dark:text-white">
                  Trip Status Distribution
                </h3>
              </div>
              <div className="space-y-4">
                {[
                  {
                    label: 'Completed',
                    value: stats.completedTrips,
                    color: 'bg-green-500',
                    percentage:
                      stats.totalTrips > 0
                        ? (stats.completedTrips / stats.totalTrips) * 100
                        : 0,
                    icon: CheckCircle2,
                    iconColor: 'text-green-600 dark:text-green-400',
                  },
                  {
                    label: 'In Progress',
                    value: stats.activeTrips,
                    color: 'bg-blue-500',
                    percentage:
                      stats.totalTrips > 0
                        ? (stats.activeTrips / stats.totalTrips) * 100
                        : 0,
                    icon: Clock,
                    iconColor: 'text-blue-600 dark:text-blue-400',
                  },
                  {
                    label: 'Cancelled',
                    value: stats.cancelledTrips,
                    color: 'bg-red-500',
                    percentage:
                      stats.totalTrips > 0
                        ? (stats.cancelledTrips / stats.totalTrips) * 100
                        : 0,
                    icon: AlertTriangle,
                    iconColor: 'text-red-600 dark:text-red-400',
                  },
                ].map((item, i) => {
                  const Icon = item.icon
                  return (
                    <div key={i} className="group">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Icon className={`w-4 h-4 ${item.iconColor}`} />
                          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            {item.label}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-black dark:text-white">
                          {item.value}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`${item.color} h-2.5 rounded-full transition-all duration-500 group-hover:opacity-80`}
                          style={{ width: `${item.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Vehicle Status */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-green-500/10 rounded-lg">
                  <Truck className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-lg font-semibold text-black dark:text-white">
                  Vehicle Status
                </h3>
              </div>
              <div className="space-y-4">
                {[
                  {
                    label: 'In Use',
                    value: stats.activeVehicles,
                    color: 'bg-blue-500',
                    percentage:
                      stats.totalVehicles > 0
                        ? (stats.activeVehicles / stats.totalVehicles) * 100
                        : 0,
                    icon: Zap,
                    iconColor: 'text-blue-600 dark:text-blue-400',
                  },
                  {
                    label: 'Available',
                    value: stats.totalVehicles - stats.activeVehicles,
                    color: 'bg-green-500',
                    percentage:
                      stats.totalVehicles > 0
                        ? ((stats.totalVehicles - stats.activeVehicles) /
                            stats.totalVehicles) *
                          100
                        : 0,
                    icon: CheckCircle2,
                    iconColor: 'text-green-600 dark:text-green-400',
                  },
                ].map((item, i) => {
                  const Icon = item.icon
                  return (
                    <div key={i} className="group">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Icon className={`w-4 h-4 ${item.iconColor}`} />
                          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            {item.label}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-black dark:text-white">
                          {item.value}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`${item.color} h-2.5 rounded-full transition-all duration-500 group-hover:opacity-80`}
                          style={{ width: `${item.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <Award className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold text-black dark:text-white">
                Performance Metrics
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  value: stats.totalTrips,
                  label: 'Total Trips',
                  icon: MapPin,
                  color: 'from-blue-500 to-blue-600',
                  bgColor: 'bg-blue-500/10',
                  textColor: 'text-blue-600 dark:text-blue-400',
                },
                {
                  value: stats.totalVehicles,
                  label: 'Total Vehicles',
                  icon: Truck,
                  color: 'from-green-500 to-green-600',
                  bgColor: 'bg-green-500/10',
                  textColor: 'text-green-600 dark:text-green-400',
                },
                {
                  value: stats.totalDrivers,
                  label: 'Total Drivers',
                  icon: Users,
                  color: 'from-purple-500 to-purple-600',
                  bgColor: 'bg-purple-500/10',
                  textColor: 'text-purple-600 dark:text-purple-400',
                },
              ].map((metric, i) => {
                const Icon = metric.icon
                return (
                  <div
                    key={i}
                    className="group relative text-center p-6 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-2xl transition-all overflow-hidden"
                  >
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${metric.color} opacity-0 group-hover:opacity-5 transition-opacity`}
                    ></div>

                    <div className="relative">
                      <div
                        className={`${metric.bgColor} w-14 h-14 mx-auto mb-4 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}
                      >
                        <Icon className={`w-7 h-7 ${metric.textColor}`} />
                      </div>
                      <div className={`text-4xl font-bold ${metric.textColor} mb-2`}>
                        {metric.value}
                      </div>
                      <div className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        {metric.label}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Incident Analysis */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-red-500/10 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="text-lg font-semibold text-black dark:text-white">
                Incident Analysis
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="group relative p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl hover:shadow-lg transition-all overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-red-500 to-red-600 opacity-0 group-hover:opacity-5 transition-opacity"></div>

                <div className="relative flex items-center gap-4">
                  <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-xl group-hover:scale-110 transition-transform">
                    <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-red-900 dark:text-red-300 mb-1">
                      {stats.totalIncidents}
                    </div>
                    <div className="text-sm font-medium text-red-700 dark:text-red-400">
                      Total Incidents
                    </div>
                  </div>
                </div>
              </div>

              <div className="group relative p-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl hover:shadow-lg transition-all overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-green-500 to-green-600 opacity-0 group-hover:opacity-5 transition-opacity"></div>

                <div className="relative flex items-center gap-4">
                  <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl group-hover:scale-110 transition-transform">
                    <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-green-900 dark:text-green-300 mb-1">
                      {stats.resolvedIncidents}
                    </div>
                    <div className="text-sm font-medium text-green-700 dark:text-green-400">
                      Resolved
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
