'use client'

import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { getUsageWithQuota, getCurrentSubscription } from '@/lib/api'
import UsageCard from '@/components/UsageCard'
import QuotaWarning from '@/components/QuotaWarning'
import {
  Truck,
  Users,
  Car,
  Warehouse,
  UserCircle,
  HardDrive,
  Loader2,
  TrendingUp,
  Calendar,
  CreditCard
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

export default function CompanyUsagePage() {
  const { user } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [usageData, setUsageData] = useState<UsageData | null>(null)
  const [subscription, setSubscription] = useState<any>(null)

  useEffect(() => {
    loadData()
  }, [user])

  const loadData = async () => {
    if (!user?.company_id) return

    try {
      setLoading(true)
      const [usageResponse, subResponse] = await Promise.all([
        getUsageWithQuota(user.company_id),
        getCurrentSubscription(user.company_id)
      ])
      setUsageData(usageResponse)
      setSubscription(subResponse)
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

  // Check for warnings
  const hasWarnings = Object.values(percentage).some((p) => p >= 80)
  const hasExceeded = Object.values(percentage).some((p) => p >= 100)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white">
            Sử dụng & Quota
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Theo dõi mức sử dụng tài nguyên của công ty
          </p>
        </div>
        <Link
          href="/company/subscription"
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-2"
        >
          <CreditCard className="w-5 h-5" />
          Quản lý gói
        </Link>
      </div>

      {/* Current Plan Info */}
      {subscription && (
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">Gói hiện tại</p>
              <h2 className="text-3xl font-bold mb-2">
                {subscription.plan?.name || 'N/A'}
              </h2>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>
                    Hết hạn:{' '}
                    {new Date(subscription.end_date).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  <span className="capitalize">{subscription.status}</span>
                </div>
              </div>
            </div>
            {hasExceeded && (
              <div className="bg-red-500 px-4 py-2 rounded-lg">
                <p className="font-semibold">⚠️ Vượt quota</p>
              </div>
            )}
            {!hasExceeded && hasWarnings && (
              <div className="bg-yellow-500 px-4 py-2 rounded-lg">
                <p className="font-semibold">⚠️ Gần đạt giới hạn</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Warnings */}
      <div className="space-y-3">
        {percentage.trips >= 80 && (
          <QuotaWarning
            resourceType="trips"
            resourceLabel="chuyến xe"
            current={usage.trips_this_month}
            max={quota.max_trips_per_month}
          />
        )}
        {percentage.drivers >= 80 && (
          <QuotaWarning
            resourceType="drivers"
            resourceLabel="tài xế"
            current={usage.total_drivers}
            max={quota.max_drivers}
          />
        )}
        {percentage.vehicles >= 80 && (
          <QuotaWarning
            resourceType="vehicles"
            resourceLabel="xe"
            current={usage.total_vehicles}
            max={quota.max_vehicles}
          />
        )}
        {percentage.warehouses >= 80 && (
          <QuotaWarning
            resourceType="warehouses"
            resourceLabel="kho"
            current={usage.total_warehouses}
            max={quota.max_warehouses}
          />
        )}
        {percentage.users >= 80 && (
          <QuotaWarning
            resourceType="users"
            resourceLabel="người dùng"
            current={usage.total_users}
            max={quota.max_users}
          />
        )}
        {percentage.storage >= 80 && (
          <QuotaWarning
            resourceType="storage"
            resourceLabel="GB lưu trữ"
            current={usage.storage_used_gb}
            max={quota.storage_gb}
          />
        )}
      </div>

      {/* Usage Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <UsageCard
          title="Chuyến xe tháng này"
          current={usage.trips_this_month}
          max={quota.max_trips_per_month}
          icon={Truck}
          color="blue"
        />
        <UsageCard
          title="Tài xế"
          current={usage.total_drivers}
          max={quota.max_drivers}
          icon={Users}
          color="green"
        />
        <UsageCard
          title="Xe"
          current={usage.total_vehicles}
          max={quota.max_vehicles}
          icon={Car}
          color="purple"
        />
        <UsageCard
          title="Kho hàng"
          current={usage.total_warehouses}
          max={quota.max_warehouses}
          icon={Warehouse}
          color="orange"
        />
        <UsageCard
          title="Người dùng"
          current={usage.total_users}
          max={quota.max_users}
          icon={UserCircle}
          color="blue"
        />
        <UsageCard
          title="Lưu trữ"
          current={usage.storage_used_gb}
          max={quota.storage_gb}
          icon={HardDrive}
          color="green"
          unit="GB"
        />
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-500/30 rounded-xl p-6">
        <h3 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
          💡 Lưu ý
        </h3>
        <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-300">
          <li>
            • <strong>Chuyến xe</strong> được reset vào đầu mỗi tháng
          </li>
          <li>
            • <strong>Tài xế, Xe, Kho, Người dùng</strong> là giới hạn tổng số
          </li>
          <li>
            • <strong>Lưu trữ</strong> bao gồm ảnh, tài liệu, GPS logs
          </li>
          <li>
            • Khi đạt 80% quota, bạn sẽ nhận được cảnh báo
          </li>
          <li>
            • Khi đạt 100% quota, bạn cần nâng cấp gói để tiếp tục sử dụng
          </li>
        </ul>
      </div>
    </div>
  )
}
