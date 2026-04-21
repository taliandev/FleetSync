'use client'

import { useState, useEffect } from 'react'
import { getSubscriptionPlans, deleteSubscriptionPlan, type SubscriptionPlan } from '@/lib/api'
import { Plus, Edit, Trash2, Check, X, Loader2 } from 'lucide-react'
import Link from 'next/link'

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadPlans()
  }, [])

  const loadPlans = async () => {
    try {
      setLoading(true)
      const data = await getSubscriptionPlans()
      setPlans(data)
    } catch (error) {
      console.error('Failed to load plans:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc muốn xóa plan "${name}"?`)) return

    try {
      await deleteSubscriptionPlan(id)
      loadPlans()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete plan')
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const formatFeatures = (features?: string) => {
    if (!features) return []
    try {
      return JSON.parse(features)
    } catch {
      return []
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white">Subscription Plans</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Quản lý các gói dịch vụ và pricing
          </p>
        </div>
        <Link
          href="/admin/plans/create"
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Tạo Plan Mới
        </Link>
      </div>

      {/* Plans Grid */}
      <div className="grid md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const features = formatFeatures(plan.features)
          const isUnlimited = plan.max_trips_per_month === -1

          return (
            <div
              key={plan.id}
              className={`bg-white dark:bg-zinc-900 border-2 rounded-xl p-6 relative ${
                plan.code === 'professional'
                  ? 'border-purple-500 shadow-lg'
                  : 'border-gray-200 dark:border-white/10'
              }`}
            >
              {plan.code === 'professional' && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-purple-600 text-white text-xs font-semibold rounded-full">
                  POPULAR
                </div>
              )}

              {/* Plan Header */}
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-black dark:text-white mb-2">
                  {plan.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  {plan.description}
                </p>
                <div className="space-y-1">
                  <div className="text-3xl font-bold text-purple-600">
                    {formatPrice(plan.price_monthly)}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    /tháng
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    hoặc {formatPrice(plan.price_yearly)}/năm
                  </div>
                </div>
              </div>

              {/* Quotas */}
              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Trips/tháng</span>
                  <span className="font-semibold text-black dark:text-white">
                    {isUnlimited ? 'Unlimited' : plan.max_trips_per_month}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Drivers</span>
                  <span className="font-semibold text-black dark:text-white">
                    {plan.max_drivers === -1 ? 'Unlimited' : plan.max_drivers}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Vehicles</span>
                  <span className="font-semibold text-black dark:text-white">
                    {plan.max_vehicles === -1 ? 'Unlimited' : plan.max_vehicles}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Warehouses</span>
                  <span className="font-semibold text-black dark:text-white">
                    {plan.max_warehouses === -1 ? 'Unlimited' : plan.max_warehouses}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Users</span>
                  <span className="font-semibold text-black dark:text-white">
                    {plan.max_users === -1 ? 'Unlimited' : plan.max_users}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Storage</span>
                  <span className="font-semibold text-black dark:text-white">
                    {plan.storage_gb} GB
                  </span>
                </div>
              </div>

              {/* Features */}
              {features.length > 0 && (
                <div className="space-y-2 mb-6 pt-6 border-t border-gray-200 dark:border-white/10">
                  {features.map((feature: string, index: number) => (
                    <div key={index} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-700 dark:text-gray-300">{feature}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Status */}
              <div className="flex items-center gap-2 mb-4">
                {plan.is_active ? (
                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 text-xs rounded">
                    Active
                  </span>
                ) : (
                  <span className="px-2 py-1 bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-400 text-xs rounded">
                    Inactive
                  </span>
                )}
                {plan.is_public && (
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 text-xs rounded">
                    Public
                  </span>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Link
                  href={`/admin/plans/${plan.id}/edit`}
                  className="flex-1 px-4 py-2 bg-gray-100 dark:bg-white/5 text-black dark:text-white rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 flex items-center justify-center gap-2"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(plan.id, plan.name)}
                  className="px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {plans.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">Chưa có plan nào</p>
        </div>
      )}
    </div>
  )
}
