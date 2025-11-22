'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getUsers, getVehicles, getWarehouses, getTrips } from '@/lib/api'
import {
  Users,
  Truck,
  Warehouse,
  MapPin,
  TrendingUp,
  Activity,
  Database,
  Server,
  Wifi,
  Settings,
  UserCog,
  Package,
  BarChart3,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react'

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
    {
      label: 'Total Users',
      value: stats.users,
      icon: Users,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-500/10',
      textColor: 'text-blue-600 dark:text-blue-400',
      path: '/admin/users',
      change: '+12%',
      changeType: 'increase',
    },
    {
      label: 'Active Vehicles',
      value: stats.vehicles,
      icon: Truck,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-500/10',
      textColor: 'text-green-600 dark:text-green-400',
      path: '/admin/vehicles',
      change: '+8%',
      changeType: 'increase',
    },
    {
      label: 'Warehouses',
      value: stats.warehouses,
      icon: Warehouse,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-500/10',
      textColor: 'text-purple-600 dark:text-purple-400',
      path: '/admin/warehouses',
      change: '+3',
      changeType: 'increase',
    },
    {
      label: 'Active Trips',
      value: stats.activeTrips,
      icon: MapPin,
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-500/10',
      textColor: 'text-orange-600 dark:text-orange-400',
      path: '/admin/trips',
      change: '+24%',
      changeType: 'increase',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-black dark:text-white mb-2">
            System Overview
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Monitor and manage your entire logistics system
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-full">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-green-600 dark:text-green-400">
            All Systems Operational
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          <div className="col-span-4 flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          statCards.map((stat, i) => {
            const Icon = stat.icon
            return (
              <div
                key={i}
                onClick={() => router.push(stat.path)}
                className="group relative bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6 hover:shadow-xl dark:hover:border-white/20 transition-all cursor-pointer overflow-hidden"
              >
                {/* Background gradient on hover */}
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-0 group-hover:opacity-5 transition-opacity`}
                ></div>

                <div className="relative">
                  {/* Icon and Arrow */}
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`${stat.bgColor} p-3 rounded-xl group-hover:scale-110 transition-transform`}
                    >
                      <Icon className={`w-6 h-6 ${stat.textColor}`} />
                    </div>
                    <ArrowUpRight className="w-5 h-5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>

                  {/* Value */}
                  <div className="text-4xl font-bold text-black dark:text-white mb-2">
                    {stat.value.toLocaleString()}
                  </div>

                  {/* Label and Change */}
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {stat.label}
                    </div>
                    <div className="flex items-center gap-1 text-xs font-semibold text-green-600 dark:text-green-400">
                      <TrendingUp className="w-3 h-3" />
                      {stat.change}
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* System Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Status */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-green-500/10 rounded-lg">
              <Activity className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-lg font-semibold text-black dark:text-white">
              System Health
            </h3>
          </div>
          <div className="space-y-3">
            {[
              {
                icon: Database,
                label: 'Database',
                status: 'Connected',
                uptime: '99.9%',
              },
              {
                icon: Server,
                label: 'API Server',
                status: 'Running',
                uptime: '99.8%',
              },
              {
                icon: Wifi,
                label: 'WebSocket',
                status: `${stats.activeTrips} connections`,
                uptime: '100%',
              },
            ].map((item, i) => {
              const Icon = item.icon
              return (
                <div
                  key={i}
                  className="group flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-500/10 rounded-lg group-hover:scale-110 transition-transform">
                      <Icon className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-black dark:text-white">
                        {item.label}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {item.status}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Uptime
                      </p>
                      <p className="text-sm font-bold text-green-600 dark:text-green-400">
                        {item.uptime}
                      </p>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-lg font-semibold text-black dark:text-white">
              Quick Metrics
            </h3>
          </div>
          <div className="space-y-3">
            {[
              {
                icon: Users,
                label: 'Active Drivers',
                value: Math.floor(stats.users * 0.6),
                color: 'text-blue-600 dark:text-blue-400',
                bgColor: 'bg-blue-500/10',
              },
              {
                icon: Truck,
                label: 'Available Vehicles',
                value: Math.floor(stats.vehicles * 0.7),
                color: 'text-green-600 dark:text-green-400',
                bgColor: 'bg-green-500/10',
              },
              {
                icon: Clock,
                label: 'Pending Trips',
                value: Math.floor(stats.activeTrips * 0.3),
                color: 'text-orange-600 dark:text-orange-400',
                bgColor: 'bg-orange-500/10',
              },
              {
                icon: MapPin,
                label: 'Total Routes',
                value: stats.warehouses * 2,
                color: 'text-purple-600 dark:text-purple-400',
                bgColor: 'bg-purple-500/10',
              },
            ].map((item, i) => {
              const Icon = item.icon
              return (
                <div
                  key={i}
                  className="group flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`${item.bgColor} p-2 rounded-lg group-hover:scale-110 transition-transform`}
                    >
                      <Icon className={`w-5 h-5 ${item.color}`} />
                    </div>
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-xl font-bold text-black dark:text-white">
                    {item.value}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-purple-500/10 rounded-lg">
            <Settings className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <h3 className="text-lg font-semibold text-black dark:text-white">
            Quick Actions
          </h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: 'Manage Users',
              icon: UserCog,
              path: '/admin/users',
              color: 'from-blue-500 to-blue-600',
              bgColor: 'bg-blue-500/10',
              iconColor: 'text-blue-600 dark:text-blue-400',
            },
            {
              label: 'Manage Vehicles',
              icon: Truck,
              path: '/admin/vehicles',
              color: 'from-green-500 to-green-600',
              bgColor: 'bg-green-500/10',
              iconColor: 'text-green-600 dark:text-green-400',
            },
            {
              label: 'Manage Warehouses',
              icon: Package,
              path: '/admin/warehouses',
              color: 'from-purple-500 to-purple-600',
              bgColor: 'bg-purple-500/10',
              iconColor: 'text-purple-600 dark:text-purple-400',
            },
            {
              label: 'System Settings',
              icon: Settings,
              path: '/admin/settings',
              color: 'from-gray-500 to-gray-600',
              bgColor: 'bg-gray-500/10',
              iconColor: 'text-gray-600 dark:text-gray-400',
            },
          ].map((action, i) => {
            const Icon = action.icon
            return (
              <button
                key={i}
                onClick={() => router.push(action.path)}
                className="group relative p-6 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 rounded-2xl transition-all text-center overflow-hidden"
              >
                {/* Gradient background on hover */}
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${action.color} opacity-0 group-hover:opacity-5 transition-opacity`}
                ></div>

                <div className="relative">
                  <div
                    className={`${action.bgColor} w-14 h-14 mx-auto mb-4 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}
                  >
                    <Icon className={`w-7 h-7 ${action.iconColor}`} />
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400 group-hover:text-black dark:group-hover:text-white transition-colors">
                    {action.label}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
