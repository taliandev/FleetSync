'use client'

import { useEffect, useState } from 'react'
import { getTrips, getVehicles, getDrivers, getIncidents } from '@/lib/api'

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
      value: stats.totalTrips > 0 ? `${Math.round((stats.completedTrips / stats.totalTrips) * 100)}%` : '0%',
      change: '+5.2%',
      trend: 'up',
      icon: '📊',
      color: 'blue',
    },
    {
      label: 'Vehicle Utilization',
      value: stats.totalVehicles > 0 ? `${Math.round((stats.activeVehicles / stats.totalVehicles) * 100)}%` : '0%',
      change: '+3.1%',
      trend: 'up',
      icon: '🚛',
      color: 'green',
    },
    {
      label: 'Driver Efficiency',
      value: stats.totalDrivers > 0 ? `${Math.round((stats.activeDrivers / stats.totalDrivers) * 100)}%` : '0%',
      change: '+2.8%',
      trend: 'up',
      icon: '👨‍✈️',
      color: 'purple',
    },
    {
      label: 'Incident Resolution Rate',
      value: stats.totalIncidents > 0 ? `${Math.round((stats.resolvedIncidents / stats.totalIncidents) * 100)}%` : '0%',
      change: '-1.2%',
      trend: 'down',
      icon: '⚠️',
      color: 'yellow',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-black dark:text-white">Analytics Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Phân tích hiệu suất và xu hướng</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {kpis.map((kpi, i) => (
              <div key={i} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl">{kpi.icon}</span>
                  <span className={`text-sm font-semibold ${
                    kpi.trend === 'up' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    {kpi.change}
                  </span>
                </div>
                <div className="text-3xl font-bold text-black dark:text-white mb-2">{kpi.value}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">{kpi.label}</div>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Trip Status Distribution */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-black dark:text-white mb-6">Trip Status Distribution</h3>
              <div className="space-y-4">
                {[
                  { label: 'Completed', value: stats.completedTrips, color: 'bg-green-500', percentage: stats.totalTrips > 0 ? (stats.completedTrips / stats.totalTrips) * 100 : 0 },
                  { label: 'In Progress', value: stats.activeTrips, color: 'bg-blue-500', percentage: stats.totalTrips > 0 ? (stats.activeTrips / stats.totalTrips) * 100 : 0 },
                  { label: 'Cancelled', value: stats.cancelledTrips, color: 'bg-red-500', percentage: stats.totalTrips > 0 ? (stats.cancelledTrips / stats.totalTrips) * 100 : 0 },
                ].map((item, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{item.label}</span>
                      <span className="text-sm font-semibold text-black dark:text-white">{item.value}</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2">
                      <div
                        className={`${item.color} h-2 rounded-full transition-all duration-500`}
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Vehicle Status */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-black dark:text-white mb-6">Vehicle Status</h3>
              <div className="space-y-4">
                {[
                  { label: 'In Use', value: stats.activeVehicles, color: 'bg-blue-500', percentage: stats.totalVehicles > 0 ? (stats.activeVehicles / stats.totalVehicles) * 100 : 0 },
                  { label: 'Available', value: stats.totalVehicles - stats.activeVehicles, color: 'bg-green-500', percentage: stats.totalVehicles > 0 ? ((stats.totalVehicles - stats.activeVehicles) / stats.totalVehicles) * 100 : 0 },
                ].map((item, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{item.label}</span>
                      <span className="text-sm font-semibold text-black dark:text-white">{item.value}</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2">
                      <div
                        className={`${item.color} h-2 rounded-full transition-all duration-500`}
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-black dark:text-white mb-6">Performance Metrics</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-6 bg-gray-50 dark:bg-white/5 rounded-lg">
                <div className="text-4xl font-bold text-blue-600 dark:text-blue-400 mb-2">
                  {stats.totalTrips}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Total Trips</div>
              </div>
              <div className="text-center p-6 bg-gray-50 dark:bg-white/5 rounded-lg">
                <div className="text-4xl font-bold text-green-600 dark:text-green-400 mb-2">
                  {stats.totalVehicles}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Total Vehicles</div>
              </div>
              <div className="text-center p-6 bg-gray-50 dark:bg-white/5 rounded-lg">
                <div className="text-4xl font-bold text-purple-600 dark:text-purple-400 mb-2">
                  {stats.totalDrivers}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Total Drivers</div>
              </div>
            </div>
          </div>

          {/* Incident Analysis */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-black dark:text-white mb-6">Incident Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-red-900 dark:text-red-300">{stats.totalIncidents}</div>
                    <div className="text-sm text-red-700 dark:text-red-400">Total Incidents</div>
                  </div>
                </div>
              </div>
              <div className="p-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-900 dark:text-green-300">{stats.resolvedIncidents}</div>
                    <div className="text-sm text-green-700 dark:text-green-400">Resolved</div>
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
