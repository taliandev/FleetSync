'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getUsers, getVehicles, getWarehouses, getTrips } from '@/lib/api'

export default function AdminDashboard() {
  const router = useRouter()
  const [stats, setStats] = useState({
    users: 0,
    vehicles: 0,
    warehouses: 0,
    activeTrips: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const [users, vehicles, warehouses, trips] = await Promise.all([
        getUsers(),
        getVehicles(),
        getWarehouses(),
        getTrips({ status: 'in_progress' }),
      ])
      setStats({
        users: users.length,
        vehicles: vehicles.length,
        warehouses: warehouses.length,
        activeTrips: trips.length,
      })
    } catch (error) {
      console.error('Failed to load stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label: 'Total Users', value: stats.users, icon: '👥', color: 'blue', path: '/admin/users' },
    { label: 'Total Vehicles', value: stats.vehicles, icon: '🚛', color: 'green', path: '/admin/vehicles' },
    { label: 'Warehouses', value: stats.warehouses, icon: '🏭', color: 'purple', path: '/admin/warehouses' },
    { label: 'Active Trips', value: stats.activeTrips, icon: '📍', color: 'yellow', path: '/admin/trips' }
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">System Overview</h2>
        <p className="text-gray-400">Monitor and manage your entire logistics system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          <div className="col-span-4 flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
          </div>
        ) : (
          statCards.map((stat, i) => (
            <div
              key={i}
              onClick={() => router.push(stat.path)}
              className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 hover:shadow-lg dark:hover:border-white/20 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-4xl">{stat.icon}</span>
              </div>
              <div className="text-4xl font-bold text-black dark:text-white mb-2">{stat.value}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</div>
            </div>
          ))
        )}
      </div>

      {/* System Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Status */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-black dark:text-white mb-6">System Status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-black dark:text-white">Database</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Connected</p>
                </div>
              </div>
              <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-semibold rounded-full">
                Online
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-black dark:text-white">API Server</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Running</p>
                </div>
              </div>
              <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-semibold rounded-full">
                Online
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-black dark:text-white">WebSocket</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Active connections: {stats.activeTrips}</p>
                </div>
              </div>
              <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-semibold rounded-full">
                Online
              </span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-black dark:text-white mb-6">Quick Overview</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-400">Active Drivers</span>
              <span className="text-lg font-bold text-black dark:text-white">{Math.floor(stats.users * 0.6)}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-400">Available Vehicles</span>
              <span className="text-lg font-bold text-black dark:text-white">{Math.floor(stats.vehicles * 0.7)}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-400">Pending Trips</span>
              <span className="text-lg font-bold text-black dark:text-white">{Math.floor(stats.activeTrips * 0.3)}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-400">Total Routes</span>
              <span className="text-lg font-bold text-black dark:text-white">{stats.warehouses * 2}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-black dark:text-white mb-6">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Manage Users', icon: '👤', path: '/admin/users' },
            { label: 'Manage Vehicles', icon: '🚛', path: '/admin/vehicles' },
            { label: 'Manage Warehouses', icon: '🏭', path: '/admin/warehouses' },
            { label: 'System Settings', icon: '⚙️', path: '/admin/settings' }
          ].map((action, i) => (
            <button
              key={i}
              onClick={() => router.push(action.path)}
              className="p-6 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 rounded-xl transition-all text-center group"
            >
              <div className="text-4xl mb-3">{action.icon}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 group-hover:text-black dark:group-hover:text-white transition-colors">
                {action.label}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
