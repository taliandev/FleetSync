'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getVehicles, getWarehouses, getDrivers, createTrip, getRoutes } from '@/lib/api'

export default function CreateTripPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [vehicles, setVehicles] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [routes, setRoutes] = useState<any[]>([])
  const [availableRoutes, setAvailableRoutes] = useState<any[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [formData, setFormData] = useState({
    vehicle_id: '',
    driver_id: '',
    origin_warehouse_id: '',
    destination_warehouse_id: '',
    route_id: '',
    scheduled_start_time: '',
    scheduled_end_time: '',
    notes: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    // Filter routes based on selected warehouses
    if (formData.origin_warehouse_id && formData.destination_warehouse_id) {
      const filtered = routes.filter(
        (route) =>
          route.origin_warehouse_id === formData.origin_warehouse_id &&
          route.destination_warehouse_id === formData.destination_warehouse_id &&
          route.status === 'active'
      )
      setAvailableRoutes(filtered)
      
      // Auto-select if only one route available
      if (filtered.length === 1) {
        setFormData((prev) => ({ ...prev, route_id: filtered[0].id }))
      } else if (filtered.length === 0) {
        setFormData((prev) => ({ ...prev, route_id: '' }))
      }
    } else {
      setAvailableRoutes([])
      setFormData((prev) => ({ ...prev, route_id: '' }))
    }
  }, [formData.origin_warehouse_id, formData.destination_warehouse_id, routes])

  const loadData = async () => {
    try {
      const [vehiclesData, warehousesData, driversData, routesData] = await Promise.all([
        getVehicles({ status: 'available' }),
        getWarehouses(),
        getDrivers({ status: 'available' }),
        getRoutes({ status: 'active' }),
      ])
      setVehicles(vehiclesData)
      setWarehouses(warehousesData)
      setDrivers(driversData)
      setRoutes(routesData)
    } catch (error) {
      console.error('Failed to load data:', error)
      alert('Không thể tải dữ liệu. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.vehicle_id) newErrors.vehicle_id = 'Vui lòng chọn xe'
    if (!formData.driver_id) newErrors.driver_id = 'Vui lòng chọn tài xế'
    if (!formData.origin_warehouse_id) newErrors.origin_warehouse_id = 'Vui lòng chọn điểm đi'
    if (!formData.destination_warehouse_id)
      newErrors.destination_warehouse_id = 'Vui lòng chọn điểm đến'

    if (formData.origin_warehouse_id === formData.destination_warehouse_id) {
      newErrors.destination_warehouse_id = 'Điểm đến phải khác điểm đi'
    }

    if (formData.scheduled_start_time && formData.scheduled_end_time) {
      const start = new Date(formData.scheduled_start_time)
      const end = new Date(formData.scheduled_end_time)
      if (end <= start) {
        newErrors.scheduled_end_time = 'Thời gian kết thúc phải sau thời gian bắt đầu'
      }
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
      const tripData: any = {
        vehicle_id: formData.vehicle_id,
        driver_id: formData.driver_id,
        origin_warehouse_id: formData.origin_warehouse_id,
        destination_warehouse_id: formData.destination_warehouse_id,
      }

      if (formData.route_id) tripData.route_id = formData.route_id
      if (formData.scheduled_start_time) {
        tripData.scheduled_start_time = new Date(formData.scheduled_start_time).toISOString()
      }
      if (formData.scheduled_end_time) {
        tripData.scheduled_end_time = new Date(formData.scheduled_end_time).toISOString()
      }
      if (formData.notes) tripData.notes = formData.notes

      await createTrip(tripData)
      router.push('/manager/trips')
    } catch (error: any) {
      alert(error.response?.data?.error || 'Có lỗi xảy ra khi tạo chuyến')
    } finally {
      setSubmitting(false)
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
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
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => router.back()}
          className="text-black dark:text-white hover:text-gray-200 dark:hover:text-white mb-4 flex items-center gap-2 transition-colors group"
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
        <h1 className="text-3xl font-bold text-black dark:text-white">Tạo chuyến mới</h1>
        <p className="text-gray-700 dark:text-gray-400 mt-1">
          Điền thông tin để tạo chuyến vận chuyển mới
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Vehicle & Driver Section */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6 0a1 1 0 001 1h4a1 1 0 001-1m-6 0h6"
              />
            </svg>
            Xe và Tài xế
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Vehicle */}
            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">
                Xe vận tải <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.vehicle_id}
                onChange={(e) => handleChange('vehicle_id', e.target.value)}
                className={`w-full px-4 py-3 bg-white dark:bg-black border ${
                  errors.vehicle_id
                    ? 'border-red-500'
                    : 'border-gray-300 dark:border-white/20'
                } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-white`}
              >
                <option value="">Chọn xe</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.license_plate} - {vehicle.vehicle_type}
                  </option>
                ))}
              </select>
              {errors.vehicle_id && (
                <p className="mt-1 text-sm text-red-500">{errors.vehicle_id}</p>
              )}
              {vehicles.length === 0 && (
                <p className="mt-1 text-sm text-yellow-600 dark:text-yellow-400">
                  Không có xe khả dụng
                </p>
              )}
            </div>

            {/* Driver */}
            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">
                Tài xế <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.driver_id}
                onChange={(e) => handleChange('driver_id', e.target.value)}
                className={`w-full px-4 py-3 bg-white dark:bg-black border ${
                  errors.driver_id ? 'border-red-500' : 'border-gray-300 dark:border-white/20'
                } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-white`}
              >
                <option value="">Chọn tài xế</option>
                {drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.full_name} - {driver.phone} - Bằng {driver.license_type}
                  </option>
                ))}
              </select>
              {errors.driver_id && <p className="mt-1 text-sm text-red-500">{errors.driver_id}</p>}
              {drivers.length === 0 && (
                <p className="mt-1 text-sm text-yellow-600 dark:text-yellow-400">
                  Không có tài xế khả dụng
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Route Section */}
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
            Tuyến đường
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
                } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-white`}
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
                } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-white`}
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

            {/* Route Selection */}
            {availableRoutes.length > 0 && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Tuyến đường đã tối ưu
                  <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">(Tùy chọn)</span>
                </label>
                <select
                  value={formData.route_id}
                  onChange={(e) => handleChange('route_id', e.target.value)}
                  className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-white"
                >
                  <option value="">Không sử dụng tuyến đường có sẵn</option>
                  {availableRoutes.map((route) => (
                    <option key={route.id} value={route.id}>
                      {route.name} 
                      {route.distance && ` - ${route.distance.toFixed(1)} km`}
                      {route.estimated_time && ` - ${Math.floor(route.estimated_time / 60)}h ${route.estimated_time % 60}m`}
                      {route.route_type === 'alternate' && ' (Dự phòng)'}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Tìm thấy {availableRoutes.length} tuyến đường đã được tối ưu cho lộ trình này
                </p>
              </div>
            )}

            {formData.origin_warehouse_id && formData.destination_warehouse_id && availableRoutes.length === 0 && (
              <div className="md:col-span-2">
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-500/30 rounded-lg">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                        Chưa có tuyến đường tối ưu
                      </p>
                      <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                        Chưa có tuyến đường nào được tạo cho lộ trình này. Bạn có thể{' '}
                        <button
                          type="button"
                          onClick={() => router.push('/manager/routes/create')}
                          className="underline hover:text-yellow-900 dark:hover:text-yellow-200"
                        >
                          tạo tuyến đường mới
                        </button>
                        {' '}để tối ưu hóa các chuyến đi sau.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Schedule Section */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Lịch trình
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Start Time */}
            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">
                Thời gian bắt đầu dự kiến
              </label>
              <input
                type="datetime-local"
                value={formData.scheduled_start_time}
                onChange={(e) => handleChange('scheduled_start_time', e.target.value)}
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-white"
              />
            </div>

            {/* End Time */}
            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">
                Thời gian kết thúc dự kiến
              </label>
              <input
                type="datetime-local"
                value={formData.scheduled_end_time}
                onChange={(e) => handleChange('scheduled_end_time', e.target.value)}
                className={`w-full px-4 py-3 bg-white dark:bg-black border ${
                  errors.scheduled_end_time
                    ? 'border-red-500'
                    : 'border-gray-300 dark:border-white/20'
                } rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-white`}
              />
              {errors.scheduled_end_time && (
                <p className="mt-1 text-sm text-red-500">{errors.scheduled_end_time}</p>
              )}
            </div>
          </div>
        </div>

        {/* Notes Section */}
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
            placeholder="Nhập ghi chú cho chuyến đi (tùy chọn)..."
            className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-white resize-none"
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
                Tạo chuyến
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
