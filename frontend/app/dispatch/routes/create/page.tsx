'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getWarehouses, createRoute } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

export default function CreateRoutePage() {
  const router = useRouter()
  const { toasts, removeToast, success, error } = useToast()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [formData, setFormData] = useState({
    name: '',
    origin_warehouse_id: '',
    destination_warehouse_id: '',
    distance: '',
    estimated_time: '',
    route_type: 'base',
    notes: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const warehousesData = await getWarehouses()
      setWarehouses(warehousesData)
    } catch (err) {
      error('Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) newErrors.name = 'Vui lòng nhập tên tuyến đường'
    if (!formData.origin_warehouse_id) newErrors.origin_warehouse_id = 'Vui lòng chọn điểm đi'
    if (!formData.destination_warehouse_id)
      newErrors.destination_warehouse_id = 'Vui lòng chọn điểm đến'

    if (formData.origin_warehouse_id === formData.destination_warehouse_id) {
      newErrors.destination_warehouse_id = 'Điểm đến phải khác điểm đi'
    }

    if (formData.distance && parseFloat(formData.distance) <= 0) {
      newErrors.distance = 'Khoảng cách phải lớn hơn 0'
    }

    if (formData.estimated_time && parseInt(formData.estimated_time) <= 0) {
      newErrors.estimated_time = 'Thời gian phải lớn hơn 0'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setSubmitting(true)
    try {
      const data: any = {
        name: formData.name.trim(),
        origin_warehouse_id: formData.origin_warehouse_id,
        destination_warehouse_id: formData.destination_warehouse_id,
        route_type: formData.route_type,
      }

      if (formData.distance) data.distance = parseFloat(formData.distance)
      if (formData.estimated_time) data.estimated_time = parseInt(formData.estimated_time)
      if (formData.notes.trim()) data.notes = formData.notes.trim()

      await createRoute(data)
      success('Tạo tuyến đường thành công!')
      setTimeout(() => router.push('/dispatch/routes'), 1500)
    } catch (err: any) {
      error(err.response?.data?.error || 'Có lỗi xảy ra khi tạo tuyến đường')
    } finally {
      setSubmitting(false)
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  return (
    <>
      {/* Toast Notifications */}
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <button
            onClick={() => router.back()}
            className="text-white dark:text-gray-300 hover:text-gray-200 dark:hover:text-white mb-4 flex items-center gap-2 transition-colors group"
          >
            <svg
              className="w-5 h-5 group-hover:-translate-x-1 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Quay lại
          </button>
          <h1 className="text-3xl font-bold text-white dark:text-white">Tạo tuyến đường mới</h1>
          <p className="text-gray-300 dark:text-gray-400 mt-1">
            Điền thông tin để tạo tuyến đường vận chuyển
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Thông tin cơ bản
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Tên tuyến đường <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="VD: Tuyến HCM - Hà Nội"
                  className={`w-full px-4 py-3 bg-white dark:bg-black border ${
                    errors.name ? 'border-red-500' : 'border-gray-300 dark:border-white/20'
                  } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white`}
                />
                {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name}</p>}
              </div>

              {/* Route Type */}
              <div>
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Loại tuyến đường <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.route_type}
                  onChange={(e) => handleChange('route_type', e.target.value)}
                  className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
                >
                  <option value="base">Tuyến chính</option>
                  <option value="alternate">Tuyến dự phòng</option>
                </select>
              </div>
            </div>
          </div>

          {/* Route Details */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              Điểm đi và điểm đến
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Origin */}
              <div>
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Điểm đi <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.origin_warehouse_id}
                  onChange={(e) => handleChange('origin_warehouse_id', e.target.value)}
                  className={`w-full px-4 py-3 bg-white dark:bg-black border ${
                    errors.origin_warehouse_id
                      ? 'border-red-500'
                      : 'border-gray-300 dark:border-white/20'
                  } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white`}
                >
                  <option value="">Chọn điểm đi</option>
                  {warehouses.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name} - {warehouse.address}
                    </option>
                  ))}
                </select>
                {errors.origin_warehouse_id && (
                  <p className="mt-1 text-sm text-red-500">{errors.origin_warehouse_id}</p>
                )}
              </div>

              {/* Destination */}
              <div>
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Điểm đến <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.destination_warehouse_id}
                  onChange={(e) => handleChange('destination_warehouse_id', e.target.value)}
                  className={`w-full px-4 py-3 bg-white dark:bg-black border ${
                    errors.destination_warehouse_id
                      ? 'border-red-500'
                      : 'border-gray-300 dark:border-white/20'
                  } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white`}
                >
                  <option value="">Chọn điểm đến</option>
                  {warehouses.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name} - {warehouse.address}
                    </option>
                  ))}
                </select>
                {errors.destination_warehouse_id && (
                  <p className="mt-1 text-sm text-red-500">{errors.destination_warehouse_id}</p>
                )}
              </div>
            </div>
          </div>

          {/* Distance & Time */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              Khoảng cách và thời gian
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Distance */}
              <div>
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Khoảng cách (km)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.distance}
                  onChange={(e) => handleChange('distance', e.target.value)}
                  placeholder="VD: 1500"
                  className={`w-full px-4 py-3 bg-white dark:bg-black border ${
                    errors.distance ? 'border-red-500' : 'border-gray-300 dark:border-white/20'
                  } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white`}
                />
                {errors.distance && <p className="mt-1 text-sm text-red-500">{errors.distance}</p>}
              </div>

              {/* Estimated Time */}
              <div>
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Thời gian ước tính (phút)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.estimated_time}
                  onChange={(e) => handleChange('estimated_time', e.target.value)}
                  placeholder="VD: 1200"
                  className={`w-full px-4 py-3 bg-white dark:bg-black border ${
                    errors.estimated_time
                      ? 'border-red-500'
                      : 'border-gray-300 dark:border-white/20'
                  } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white`}
                />
                {errors.estimated_time && (
                  <p className="mt-1 text-sm text-red-500">{errors.estimated_time}</p>
                )}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
                />
              </svg>
              Ghi chú
            </h2>
            <textarea
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              rows={4}
              placeholder="Nhập ghi chú cho tuyến đường (tùy chọn)..."
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 border border-gray-300 dark:border-white/20 text-black dark:text-white rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 font-medium transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-white dark:bg-white text-black dark:text-black rounded-xl hover:bg-gray-100 dark:hover:bg-gray-200 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-black"></div>
                  Đang tạo...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  Tạo tuyến đường
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
