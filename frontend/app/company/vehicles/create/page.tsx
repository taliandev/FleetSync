'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createVehicle } from '@/lib/api'
import { handleQuotaError, getErrorMessage } from '@/lib/quota-error-handler'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

export default function CreateVehiclePage() {
  const router = useRouter()
  const { toasts, removeToast, success, error } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    license_plate: '',
    vehicle_type: '',
    payload_capacity: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    // Prevent double submission
    if (loading) return
    
    if (!formData.license_plate.trim()) {
      error('Vui lòng nhập biển số xe')
      return
    }
    if (!formData.vehicle_type.trim()) {
      error('Vui lòng nhập loại xe')
      return
    }
    if (!formData.payload_capacity || parseFloat(formData.payload_capacity) <= 0) {
      error('Vui lòng nhập tải trọng hợp lệ')
      return
    }

    setLoading(true)
    try {
      await createVehicle({
        license_plate: formData.license_plate.trim(),
        vehicle_type: formData.vehicle_type.trim(),
        payload_capacity: parseFloat(formData.payload_capacity),
      })
      success('Tạo xe thành công!')
      setTimeout(() => router.push('/company/vehicles'), 1500)
    } catch (err: any) {
      // Handle quota exceeded error
      const isQuotaError = handleQuotaError(err, 'vehicles', {
        onError: error,
        router,
      })
      
      // If not quota error, show generic error
      if (!isQuotaError) {
        error(getErrorMessage(err, 'Không thể tạo xe'))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}

      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="text-white dark:text-gray-300 hover:text-gray-200 dark:hover:text-white mb-4 flex items-center gap-2 transition-colors group"
          >
            <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Quay lại
          </button>
          <h1 className="text-3xl font-bold text-white dark:text-white">Thêm xe mới</h1>
          <p className="text-gray-300 dark:text-gray-400 mt-2">Nhập thông tin xe vào hệ thống</p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* License Plate */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Biển số xe <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.license_plate}
                onChange={(e) => setFormData({ ...formData, license_plate: e.target.value })}
                placeholder="VD: 29A-12345"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
            </div>

            {/* Vehicle Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Loại xe <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.vehicle_type}
                onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                placeholder="VD: Xe tải, Xe container, Xe ben..."
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
            </div>

            {/* Payload Capacity */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Tải trọng (tấn) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={formData.payload_capacity}
                onChange={(e) => setFormData({ ...formData, payload_capacity: e.target.value })}
                placeholder="VD: 5.0"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 rounded-lg p-4">
              <div className="flex gap-3">
                <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="text-sm text-blue-800 dark:text-blue-300">
                  <p className="font-medium mb-1">Lưu ý:</p>
                  <ul className="list-disc list-inside space-y-1 text-blue-700 dark:text-blue-400">
                    <li>Xe mới sẽ có trạng thái "Khả dụng" mặc định</li>
                    <li>Biển số xe phải là duy nhất trong hệ thống</li>
                    <li>Tải trọng được tính bằng tấn (ton)</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="flex-1 px-6 py-3 border border-gray-300 dark:border-white/10 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Đang tạo...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Tạo xe
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
