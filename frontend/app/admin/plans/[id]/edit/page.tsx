'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { getSubscriptionPlan, updateSubscriptionPlan } from '@/lib/api'
import { ArrowLeft, Save, Loader2, Plus, X } from 'lucide-react'
import Link from 'next/link'

export default function EditPlanPage() {
  const router = useRouter()
  const params = useParams()
  const planId = params.id as string

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [features, setFeatures] = useState<string[]>([])
  const [newFeature, setNewFeature] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price_monthly: '',
    price_yearly: '',
    max_trips_per_month: '',
    max_drivers: '',
    max_vehicles: '',
    max_warehouses: '',
    max_users: '',
    storage_gb: '',
    is_active: true,
    is_public: true,
    sort_order: '0',
  })

  useEffect(() => {
    loadPlan()
  }, [planId])

  const loadPlan = async () => {
    try {
      const plan = await getSubscriptionPlan(planId)
      setFormData({
        name: plan.name,
        description: plan.description || '',
        price_monthly: plan.price_monthly.toString(),
        price_yearly: plan.price_yearly.toString(),
        max_trips_per_month: plan.max_trips_per_month.toString(),
        max_drivers: plan.max_drivers.toString(),
        max_vehicles: plan.max_vehicles.toString(),
        max_warehouses: plan.max_warehouses.toString(),
        max_users: plan.max_users.toString(),
        storage_gb: plan.storage_gb.toString(),
        is_active: plan.is_active,
        is_public: plan.is_public,
        sort_order: plan.sort_order.toString(),
      })

      // Parse features
      if (plan.features) {
        try {
          const parsedFeatures = JSON.parse(plan.features)
          setFeatures(Array.isArray(parsedFeatures) ? parsedFeatures : [])
        } catch {
          setFeatures([])
        }
      }
    } catch (error) {
      alert('Failed to load plan')
      router.push('/admin/plans')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const payload = {
        name: formData.name,
        description: formData.description || null,
        price_monthly: parseFloat(formData.price_monthly),
        price_yearly: parseFloat(formData.price_yearly),
        max_trips_per_month: parseInt(formData.max_trips_per_month),
        max_drivers: parseInt(formData.max_drivers),
        max_vehicles: parseInt(formData.max_vehicles),
        max_warehouses: parseInt(formData.max_warehouses),
        max_users: parseInt(formData.max_users),
        storage_gb: parseInt(formData.storage_gb),
        features: features.length > 0 ? JSON.stringify(features) : null,
        is_active: formData.is_active,
        is_public: formData.is_public,
        sort_order: parseInt(formData.sort_order),
      }

      await updateSubscriptionPlan(planId, payload)
      router.push('/admin/plans')
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update plan')
    } finally {
      setSaving(false)
    }
  }

  const addFeature = () => {
    if (newFeature.trim()) {
      setFeatures([...features, newFeature.trim()])
      setNewFeature('')
    }
  }

  const removeFeature = (index: number) => {
    setFeatures(features.filter((_, i) => i !== index))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/admin/plans"
          className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white">Chỉnh sửa Plan</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Cập nhật thông tin gói dịch vụ
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">Thông tin cơ bản</h2>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Tên Plan <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Status
              </label>
              <select
                value={formData.is_active ? 'active' : 'inactive'}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Mô tả
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg resize-none"
            />
          </div>
        </div>

        {/* Pricing */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">Giá cả</h2>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Giá tháng (VND) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.price_monthly}
                onChange={(e) => setFormData({ ...formData, price_monthly: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                min="0"
                step="1000"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Giá năm (VND) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.price_yearly}
                onChange={(e) => setFormData({ ...formData, price_yearly: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                min="0"
                step="1000"
                required
              />
            </div>
          </div>
        </div>

        {/* Quotas */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">Giới hạn sử dụng</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Nhập -1 để không giới hạn (unlimited)
          </p>
          
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Trips/tháng <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.max_trips_per_month}
                onChange={(e) => setFormData({ ...formData, max_trips_per_month: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Drivers <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.max_drivers}
                onChange={(e) => setFormData({ ...formData, max_drivers: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Vehicles <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.max_vehicles}
                onChange={(e) => setFormData({ ...formData, max_vehicles: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Warehouses <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.max_warehouses}
                onChange={(e) => setFormData({ ...formData, max_warehouses: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Users <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.max_users}
                onChange={(e) => setFormData({ ...formData, max_users: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Storage (GB) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.storage_gb}
                onChange={(e) => setFormData({ ...formData, storage_gb: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                min="0"
                required
              />
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">Tính năng</h2>
          
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newFeature}
              onChange={(e) => setNewFeature(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
              className="flex-1 px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
              placeholder="Nhập tính năng và nhấn Enter..."
            />
            <button
              type="button"
              onClick={addFeature}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Thêm
            </button>
          </div>

          {features.length > 0 && (
            <div className="space-y-2">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black rounded-lg"
                >
                  <span className="text-sm text-black dark:text-white">{feature}</span>
                  <button
                    type="button"
                    onClick={() => removeFeature(index)}
                    className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Settings */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">Cài đặt</h2>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_public}
                  onChange={(e) => setFormData({ ...formData, is_public: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-300"
                />
                <div>
                  <div className="text-sm font-semibold text-black dark:text-white">Public Plan</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Hiển thị trên landing page
                  </div>
                </div>
              </label>
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Sort Order
              </label>
              <input
                type="number"
                value={formData.sort_order}
                onChange={(e) => setFormData({ ...formData, sort_order: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg"
                min="0"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Đang lưu...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Lưu thay đổi
              </>
            )}
          </button>
          <Link
            href="/admin/plans"
            className="px-6 py-3 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 text-black dark:text-white rounded-lg font-medium"
          >
            Hủy
          </Link>
        </div>
      </form>
    </div>
  )
}
