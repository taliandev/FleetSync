'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createWarehouse } from '@/lib/api'
import { handleQuotaError, getErrorMessage } from '@/lib/quota-error-handler'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'
import dynamic from 'next/dynamic'

const MapPicker = dynamic(() => import('@/components/MapPicker'), { 
  ssr: false,
  loading: () => (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-white/10">
      <div className="flex items-center justify-center gap-3">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        <span className="text-gray-600 dark:text-gray-400">Đang tải bản đồ...</span>
      </div>
    </div>
  )
})

// Region coordinates for auto-pan
const REGION_COORDS = {
  north: { lat: 21.0285, lng: 105.8542, name: 'Hà Nội' }, // Hanoi
  central: { lat: 16.0544, lng: 108.2022, name: 'Đà Nẵng' }, // Da Nang
  south: { lat: 10.8231, lng: 106.6297, name: 'TP.HCM' }, // Ho Chi Minh City
}

export default function CreateWarehousePage() {
  const router = useRouter()
  const { toasts, removeToast, success, error } = useToast()
  
  const [submitting, setSubmitting] = useState(false)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    latitude: 10.8231, // Default: Ho Chi Minh City
    longitude: 106.6297,
    contact_person: '',
    contact_phone: '',
    region: 'south', // Default region
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.name.trim()) {
      error('Vui lòng nhập tên kho')
      return
    }
    if (!formData.code.trim()) {
      error('Vui lòng nhập mã kho')
      return
    }
    if (!formData.address.trim()) {
      error('Vui lòng nhập địa chỉ')
      return
    }

    setSubmitting(true)
    try {
      await createWarehouse(formData)
      success('Tạo kho thành công')
      setTimeout(() => {
        router.push('/company/warehouses')
      }, 1500)
    } catch (err: any) {
      console.error('Create warehouse error:', err)
      
      // Handle quota exceeded error
      const isQuotaError = handleQuotaError(err, 'warehouses', {
        onError: error,
        router,
      })
      
      // If not quota error, show generic error
      if (!isQuotaError) {
        error(getErrorMessage(err, 'Không thể tạo kho'))
      }
      
      setSubmitting(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    
    // Handle region change - auto-pan map to region
    if (name === 'region') {
      const coords = REGION_COORDS[value as keyof typeof REGION_COORDS]
      setFormData(prev => ({
        ...prev,
        region: value,
        latitude: coords.lat,
        longitude: coords.lng,
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }))
    }
  }

  useEffect(() => {
    console.log('CreateWarehousePage mounted')
    setMapLoaded(true)
  }, [])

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
            <h1 className="text-3xl font-bold text-black dark:text-white">Thêm kho mới</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Điền thông tin kho hàng</p>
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
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="VD: Kho Miền Nam"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Mã kho <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="code"
                value={formData.code}
                onChange={handleChange}
                required
                placeholder="VD: WH-HCM-01"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Khu vực <span className="text-red-500">*</span>
              </label>
              <select
                name="region"
                value={formData.region}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              >
                <option value="north">Miền Bắc (Hà Nội, Hải Phòng...)</option>
                <option value="central">Miền Trung (Đà Nẵng, Huế...)</option>
                <option value="south">Miền Nam (TP.HCM, Cần Thơ...)</option>
              </select>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Khu vực giúp phân loại và quản lý kho theo vùng địa lý
              </p>
            </div>
          </div>

          {/* Address */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Địa chỉ <span className="text-red-500">*</span>
            </label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              required
              rows={3}
              placeholder="Nhập địa chỉ đầy đủ..."
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white resize-none"
            />
          </div>

          {/* Map Picker */}
          <div className="border-2 border-dashed border-blue-300 dark:border-blue-700 rounded-lg p-4">
            {mapLoaded && (
              <MapPicker
                latitude={formData.latitude}
                longitude={formData.longitude}
                onLocationChange={(lat, lng) => {
                  console.log('Location changed:', lat, lng)
                  setFormData(prev => ({
                    ...prev,
                    latitude: lat,
                    longitude: lng
                  }))
                }}
                onAddressChange={(address) => {
                  console.log('Address changed:', address)
                  // Update address field with the selected location
                  setFormData(prev => ({
                    ...prev,
                    address: address
                  }))
                }}
              />
            )}
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="text-xs text-blue-800 dark:text-blue-200">
                  <strong>Lưu ý:</strong> Sau khi tạo kho, bạn có thể assign Warehouse Manager trong trang chi tiết kho.
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                  Người liên hệ
                </label>
                <input
                  type="text"
                  name="contact_person"
                  value={formData.contact_person}
                  onChange={handleChange}
                  placeholder="VD: Nguyễn Văn A"
                  className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Có thể là số hotline hoặc người liên hệ tạm thời
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  name="contact_phone"
                  value={formData.contact_phone}
                  onChange={handleChange}
                  placeholder="VD: 0901234567"
                  className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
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
                  Đang tạo...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Tạo kho
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
