'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getWarehouse, updateWarehouse } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'
import dynamic from 'next/dynamic'

const MapPicker = dynamic(() => import('@/components/MapPicker'), { ssr: false })

export default function EditWarehousePage() {
  const params = useParams()
  const router = useRouter()
  const warehouseId = params.id as string
  const { toasts, removeToast, success, error } = useToast()

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    latitude: 10.8231, // Default: Ho Chi Minh City
    longitude: 106.6297,
    capacity: '',
    manager_name: '',
    manager_phone: '',
  })

  useEffect(() => {
    loadWarehouse()
  }, [warehouseId])

  const loadWarehouse = async () => {
    try {
      const data = await getWarehouse(warehouseId)
      setFormData({
        name: data.name,
        address: data.address,
        latitude: data.latitude || 10.8231, // Default: Ho Chi Minh City
        longitude: data.longitude || 106.6297,
        capacity: data.total_capacity?.toString() || '',
        manager_name: data.contact_person || '',
        manager_phone: data.contact_phone || '',
      })
    } catch (err) {
      error('Không thể tải thông tin kho')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name.trim()) {
      error('Vui lòng nhập tên kho')
      return
    }
    if (!formData.address.trim()) {
      error('Vui lòng nhập địa chỉ')
      return
    }
    if (!formData.latitude || !formData.longitude) {
      error('Vui lòng chọn vị trí trên bản đồ')
      return
    }

    setSubmitting(true)
    try {
      const updateData: any = {
        name: formData.name.trim(),
        address: formData.address.trim(),
        latitude: formData.latitude,
        longitude: formData.longitude,
      }

      // Add optional fields
      if (formData.manager_name.trim()) {
        updateData.contact_person = formData.manager_name.trim()
      }
      if (formData.manager_phone.trim()) {
        updateData.contact_phone = formData.manager_phone.trim()
      }
      if (formData.capacity && formData.capacity.trim() !== '') {
        updateData.total_capacity = parseFloat(formData.capacity)
      }

      await updateWarehouse(warehouseId, updateData)
      success('Cập nhật kho thành công!')
      setTimeout(() => {
        router.push(`/company/warehouses/${warehouseId}`)
      }, 1500)
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể cập nhật kho')
      setSubmitting(false)
    }
  }

  const handleLocationSelect = (lat: number, lng: number) => {
    setFormData(prev => ({
      ...prev,
      latitude: lat,
      longitude: lng
    }))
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
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-3xl font-bold text-black dark:text-white">Chỉnh sửa kho</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Cập nhật thông tin kho hàng</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Tên kho <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="VD: Kho TP.HCM"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Sức chứa (m³)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                placeholder="VD: 1000"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
            </div>
          </div>

          {/* Address */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Địa chỉ <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              required
              placeholder="VD: 123 Đường ABC, Quận 1, TP.HCM"
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            />
          </div>

          {/* Map */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Vị trí trên bản đồ <span className="text-red-500">*</span>
            </label>
            <div className="border border-gray-300 dark:border-white/10 rounded-lg overflow-hidden">
              <MapPicker
                latitude={formData.latitude}
                longitude={formData.longitude}
                onLocationChange={handleLocationSelect}
                onAddressChange={(address) => {
                  // Optionally update address if user wants
                  if (window.confirm('Cập nhật địa chỉ từ bản đồ?')) {
                    setFormData(prev => ({
                      ...prev,
                      address: address
                    }))
                  }
                }}
              />
            </div>
            {formData.latitude && formData.longitude && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Tọa độ: {formData.latitude.toFixed(6)}, {formData.longitude.toFixed(6)}
              </p>
            )}
          </div>

          {/* Manager Info */}
          <div className="border-t border-gray-200 dark:border-white/10 pt-6">
            <h3 className="text-lg font-semibold text-black dark:text-white mb-4">Thông tin quản lý</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                  Tên người quản lý
                </label>
                <input
                  type="text"
                  value={formData.manager_name}
                  onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
                  placeholder="VD: Nguyễn Văn A"
                  className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={formData.manager_phone}
                  onChange={(e) => setFormData({ ...formData, manager_phone: e.target.value })}
                  placeholder="VD: 0901234567"
                  className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4 pt-4 border-t border-gray-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={submitting}
              className="px-6 py-3 border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white hover:bg-gray-50 dark:hover:bg-white/5 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-6 py-3 bg-white dark:bg-white text-black dark:text-black rounded-lg hover:bg-gray-100 dark:hover:bg-gray-200 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-black"></div>
                  Đang lưu...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Lưu thay đổi
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
