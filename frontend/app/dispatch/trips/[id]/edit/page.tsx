'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { getTrip, getVehicles, getUsers, getWarehouses, getRoutes, updateTrip } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'
import DateTimePicker from '@/components/DateTimePicker'

interface Trip {
  id: string
  trip_code: string
  vehicle_id: string
  driver_id: string
  origin_warehouse_id: string
  destination_warehouse_id: string
  route_id?: string
  status: string
  scheduled_start_time?: string
  scheduled_end_time?: string
  notes?: string
}

export default function EditTripPage() {
  const router = useRouter()
  const params = useParams()
  const tripId = params.id as string
  const { toasts, removeToast, success, error } = useToast()
  
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  
  const [trip, setTrip] = useState<Trip | null>(null)
  const [vehicles, setVehicles] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [routes, setRoutes] = useState<any[]>([])
  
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
  }, [tripId])

  // Load drivers for selected vehicle
  useEffect(() => {
    if (formData.vehicle_id) {
      loadVehicleDrivers(formData.vehicle_id)
    }
  }, [formData.vehicle_id])

  const loadVehicleDrivers = async (vehicleId: string) => {
    try {
      const { getVehicleDrivers } = await import('@/lib/api')
      const vehicleDrivers = await getVehicleDrivers(vehicleId)
      
      // Map vehicle drivers to user format
      const driverUsers = vehicleDrivers.map((vd: any) => ({
        id: vd.user_id,
        full_name: vd.full_name,
        phone: vd.phone,
        status: vd.status,
        role: vd.role,
      }))
      
      setDrivers(driverUsers)
    } catch (err) {
      console.error('Failed to load vehicle drivers:', err)
    }
  }

  const loadData = async () => {
    try {
      const [tripData, vehiclesData, driversData, warehousesData, routesData] = await Promise.all([
        getTrip(tripId),
        getVehicles(),
        getUsers({ role: 'driver' }),
        getWarehouses(),
        getRoutes(),
      ])
      
      setTrip(tripData)
      setVehicles(vehiclesData)
      setDrivers(driversData)
      setWarehouses(warehousesData)
      setRoutes(routesData)
      
      // Populate form with existing data
      setFormData({
        vehicle_id: tripData.vehicle_id || '',
        driver_id: tripData.driver_id || '',
        origin_warehouse_id: tripData.origin_warehouse_id || '',
        destination_warehouse_id: tripData.destination_warehouse_id || '',
        route_id: tripData.route_id || '',
        scheduled_start_time: tripData.scheduled_start_time 
          ? new Date(tripData.scheduled_start_time).toISOString().slice(0, 16)
          : '',
        scheduled_end_time: tripData.scheduled_end_time
          ? new Date(tripData.scheduled_end_time).toISOString().slice(0, 16)
          : '',
        notes: tripData.notes || '',
      })
    } catch (err) {
      error('Không thể tải dữ liệu')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!trip) return

    // Check if trip can be edited
    if (trip.status !== 'assigned' && trip.status !== 'pending') {
      error('Chỉ có thể chỉnh sửa chuyến ở trạng thái "Chờ xử lý" hoặc "Đã gán"')
      return
    }

    // Validation
    if (formData.origin_warehouse_id === formData.destination_warehouse_id) {
      error('Kho xuất phát và kho đích phải khác nhau')
      return
    }

    if (formData.scheduled_start_time && formData.scheduled_end_time) {
      const startTime = new Date(formData.scheduled_start_time)
      const endTime = new Date(formData.scheduled_end_time)
      
      if (endTime <= startTime) {
        error('Thời gian kết thúc phải sau thời gian bắt đầu')
        return
      }
    }

    setSubmitting(true)
    try {
      const payload: any = {}
      
      // Only send changed fields
      if (formData.vehicle_id !== trip.vehicle_id) {
        payload.vehicle_id = formData.vehicle_id
      }
      if (formData.driver_id !== trip.driver_id) {
        payload.driver_id = formData.driver_id
      }
      if (formData.origin_warehouse_id !== trip.origin_warehouse_id) {
        payload.origin_warehouse_id = formData.origin_warehouse_id
      }
      if (formData.destination_warehouse_id !== trip.destination_warehouse_id) {
        payload.destination_warehouse_id = formData.destination_warehouse_id
      }
      if (formData.route_id !== (trip.route_id || '')) {
        payload.route_id = formData.route_id || null
      }
      if (formData.scheduled_start_time) {
        payload.scheduled_start_time = new Date(formData.scheduled_start_time).toISOString()
      }
      if (formData.scheduled_end_time) {
        payload.scheduled_end_time = new Date(formData.scheduled_end_time).toISOString()
      }
      if (formData.notes !== (trip.notes || '')) {
        payload.notes = formData.notes
      }
      
      await updateTrip(tripId, payload)
      success('Cập nhật chuyến đi thành công')
      
      setTimeout(() => {
        router.push(`/dispatch/trips/${tripId}`)
      }, 1500)
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể cập nhật chuyến đi')
      setSubmitting(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  if (!trip) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 dark:text-gray-400">Không tìm thấy chuyến đi</p>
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
            <h1 className="text-3xl font-bold text-black dark:text-white">Chỉnh sửa chuyến đi</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
              Mã chuyến: <span className="font-semibold">{trip.trip_code}</span>
            </p>
          </div>
        </div>

        {/* Status Warning */}
        {trip.status !== 'assigned' && trip.status !== 'pending' && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-yellow-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="text-sm font-semibold text-yellow-900 dark:text-yellow-300">
                  Không thể chỉnh sửa
                </p>
                <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                  Chuyến đi đang ở trạng thái "{trip.status}". Chỉ có thể chỉnh sửa chuyến ở trạng thái "Chờ xử lý" hoặc "Đã gán".
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm space-y-6">
          {/* Vehicle Selection */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Xe <span className="text-red-500">*</span>
            </label>
            <select
              name="vehicle_id"
              value={formData.vehicle_id}
              onChange={handleChange}
              required
              disabled={trip.status !== 'assigned' && trip.status !== 'pending'}
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">-- Chọn xe --</option>
              {vehicles.map(vehicle => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.license_plate} ({vehicle.vehicle_type})
                </option>
              ))}
            </select>
          </div>

          {/* Driver Selection */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Tài xế <span className="text-red-500">*</span>
            </label>
            <select
              name="driver_id"
              value={formData.driver_id}
              onChange={handleChange}
              required
              disabled={trip.status !== 'assigned' && trip.status !== 'pending'}
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">-- Chọn tài xế --</option>
              {drivers.map((driver: any) => (
                <option key={driver.id} value={driver.id}>
                  {driver.full_name} - {driver.phone} {driver.role && `(${driver.role === 'primary' ? 'Chính' : 'Phụ'})`}
                </option>
              ))}
            </select>
          </div>

          {/* Warehouses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Kho xuất phát <span className="text-red-500">*</span>
              </label>
              <select
                name="origin_warehouse_id"
                value={formData.origin_warehouse_id}
                onChange={handleChange}
                required
                disabled={trip.status !== 'assigned' && trip.status !== 'pending'}
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">-- Chọn kho --</option>
                {warehouses.map(warehouse => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Kho đích <span className="text-red-500">*</span>
              </label>
              <select
                name="destination_warehouse_id"
                value={formData.destination_warehouse_id}
                onChange={handleChange}
                required
                disabled={trip.status !== 'assigned' && trip.status !== 'pending'}
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">-- Chọn kho --</option>
                {warehouses.map(warehouse => (
                  <option 
                    key={warehouse.id} 
                    value={warehouse.id}
                    disabled={warehouse.id === formData.origin_warehouse_id}
                  >
                    {warehouse.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <DateTimePicker
              label="Thời gian bắt đầu"
              value={formData.scheduled_start_time}
              onChange={(value) => setFormData(prev => ({ ...prev, scheduled_start_time: value }))}
              required
              disabled={trip.status !== 'assigned' && trip.status !== 'pending'}
            />

            <DateTimePicker
              label="Thời gian kết thúc dự kiến"
              value={formData.scheduled_end_time}
              onChange={(value) => setFormData(prev => ({ ...prev, scheduled_end_time: value }))}
              required
              disabled={trip.status !== 'assigned' && trip.status !== 'pending'}
              minDate={formData.scheduled_start_time}
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Ghi chú
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={4}
              disabled={trip.status !== 'assigned' && trip.status !== 'pending'}
              placeholder="Thông tin bổ sung về chuyến đi..."
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white resize-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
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
              disabled={submitting || (trip.status !== 'assigned' && trip.status !== 'pending')}
              className="flex-1 px-6 py-3 bg-white dark:bg-white text-black dark:text-black rounded-lg hover:bg-gray-100 dark:hover:bg-gray-200 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-black"></div>
                  Đang cập nhật...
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
