'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getUsageWithQuota, getCurrentSubscription, getCompany } from '@/lib/api'
import UsageCard from '@/components/UsageCard'
import {
  Truck,
  Users,
  Car,
  Warehouse,
  UserCircle,
  HardDrive,
  Loader2,
  ArrowLeft
} from 'lucide-react'
import Link from 'next/link'

interface UsageData {
  usage: {
    trips_this_month: number
    total_drivers: number
    total_vehicles: number
    total_warehouses: number
    total_users: number
    storage_used_gb: number
  }
  quota: {
    max_trips_per_month: number
    max_drivers: number
    max_vehicles: number
    max_warehouses: number
    max_users: number
    storage_gb: number
  }
  percentage: {
    trips: number
    drivers: number
    vehicles: number
    warehouses: number
    users: number
    storage: number
  }
}

export default function AdminCompanyUsagePage() {
  const params = useParams()
  const router = useRouter()
  const companyId = params.id as string

  const [loading, setLoading] = useState(true)
  const [usageData, setUsageData] = useState<UsageData | null>(null)
  const [subscription, setSubscription] = useState<any>(null)
  const [company, setCompany] = useState<any>(null)

  useEffect(() => {
    loadData()
  }, [companyId])

  const loadData = async () => {
    if (!companyId) return

    try {
      setLoading(true)
      const [usageResponse, subResponse, companyResponse] = await Promise.all([
        getUsageWithQuota(companyId),
        getCurrentSubscription(companyId),
        getCompany(companyId)
      ])
      setUsageData(usageResponse)
      setSubscription(subResponse)
      setCompany(companyResponse)
    } catch (error) {
      console.error('Failed to load usage data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    )
  }

  if (!usageData) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 dark:text-gray-400">
          Không thể tải dữ liệu sử dụng
        </p>
      </div>
    )
  }

  const { usage, quota, percentage } = usageData

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white">
            Usage & Quota - {company?.name}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Company ID: {companyId.substring(0, 8)}...
          </p>
        </div>
      </div>

      {/* Current Plan Info */}
      {subscription && (
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">Current Plan</p>
              <h2 className="text-3xl font-bold mb-2">
                {subscription.plan?.name || 'N/A'}
              </h2>
              <div className="flex items-center gap-4 text-sm">
                <span>Status: {subscription.status}</span>
                <span>
                  Expires: {new Date(subscription.end_date).toLocaleDateString('vi-VN')}
                </span>
              </div>
            </div>
            <Link
              href={`/admin/companies/${companyId}`}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
            >
              View Company
            </Link>
          </div>
        </div>
      )}

      {/* Usage Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <UsageCard
          title="Trips this month"
          current={usage.trips_this_month}
          max={quota.max_trips_per_month}
          icon={Truck}
          color="blue"
        />
        <UsageCard
          title="Drivers"
          current={usage.total_drivers}
          max={quota.max_drivers}
          icon={Users}
          color="green"
        />
        <UsageCard
          title="Vehicles"
          current={usage.total_vehicles}
          max={quota.max_vehicles}
          icon={Car}
          color="purple"
        />
        <UsageCard
          title="Warehouses"
          current={usage.total_warehouses}
          max={quota.max_warehouses}
          icon={Warehouse}
          color="orange"
        />
        <UsageCard
          title="Users"
          current={usage.total_users}
          max={quota.max_users}
          icon={UserCircle}
          color="blue"
        />
        <UsageCard
          title="Storage"
          current={usage.storage_used_gb}
          max={quota.storage_gb}
          icon={HardDrive}
          color="green"
          unit="GB"
        />
      </div>

      {/* Quota Status Table */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-white/10">
          <h3 className="text-xl font-bold text-black dark:text-white">
            Quota Details
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-white/10">
            <thead className="bg-gray-50 dark:bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Resource
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Current
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Limit
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Usage %
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-white/10">
              <tr>
                <td className="px-6 py-4 text-sm font-medium text-black dark:text-white">
                  Trips (Monthly)
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {usage.trips_this_month}
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {quota.max_trips_per_month === -1 ? '∞' : quota.max_trips_per_month}
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className={`font-semibold ${
                    percentage.trips >= 100 ? 'text-red-600 dark:text-red-400' :
                    percentage.trips >= 80 ? 'text-orange-600 dark:text-orange-400' :
                    'text-green-600 dark:text-green-400'
                  }`}>
                    {percentage.trips.toFixed(1)}%
                  </span>
                </td>
                <td className="px-6 py-4">
                  {percentage.trips >= 100 ? (
                    <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 text-xs rounded">
                      Exceeded
                    </span>
                  ) : percentage.trips >= 80 ? (
                    <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400 text-xs rounded">
                      Warning
                    </span>
                  ) : (
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 text-xs rounded">
                      OK
                    </span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="px-6 py-4 text-sm font-medium text-black dark:text-white">
                  Drivers
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {usage.total_drivers}
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {quota.max_drivers === -1 ? '∞' : quota.max_drivers}
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className={`font-semibold ${
                    percentage.drivers >= 100 ? 'text-red-600 dark:text-red-400' :
                    percentage.drivers >= 80 ? 'text-orange-600 dark:text-orange-400' :
                    'text-green-600 dark:text-green-400'
                  }`}>
                    {percentage.drivers.toFixed(1)}%
                  </span>
                </td>
                <td className="px-6 py-4">
                  {percentage.drivers >= 100 ? (
                    <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 text-xs rounded">
                      Exceeded
                    </span>
                  ) : percentage.drivers >= 80 ? (
                    <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400 text-xs rounded">
                      Warning
                    </span>
                  ) : (
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 text-xs rounded">
                      OK
                    </span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="px-6 py-4 text-sm font-medium text-black dark:text-white">
                  Vehicles
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {usage.total_vehicles}
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {quota.max_vehicles === -1 ? '∞' : quota.max_vehicles}
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className={`font-semibold ${
                    percentage.vehicles >= 100 ? 'text-red-600 dark:text-red-400' :
                    percentage.vehicles >= 80 ? 'text-orange-600 dark:text-orange-400' :
                    'text-green-600 dark:text-green-400'
                  }`}>
                    {percentage.vehicles.toFixed(1)}%
                  </span>
                </td>
                <td className="px-6 py-4">
                  {percentage.vehicles >= 100 ? (
                    <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 text-xs rounded">
                      Exceeded
                    </span>
                  ) : percentage.vehicles >= 80 ? (
                    <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400 text-xs rounded">
                      Warning
                    </span>
                  ) : (
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 text-xs rounded">
                      OK
                    </span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="px-6 py-4 text-sm font-medium text-black dark:text-white">
                  Storage
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {usage.storage_used_gb.toFixed(2)} GB
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {quota.storage_gb} GB
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className={`font-semibold ${
                    percentage.storage >= 100 ? 'text-red-600 dark:text-red-400' :
                    percentage.storage >= 80 ? 'text-orange-600 dark:text-orange-400' :
                    'text-green-600 dark:text-green-400'
                  }`}>
                    {percentage.storage.toFixed(1)}%
                  </span>
                </td>
                <td className="px-6 py-4">
                  {percentage.storage >= 100 ? (
                    <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 text-xs rounded">
                      Exceeded
                    </span>
                  ) : percentage.storage >= 80 ? (
                    <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400 text-xs rounded">
                      Warning
                    </span>
                  ) : (
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 text-xs rounded">
                      OK
                    </span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
