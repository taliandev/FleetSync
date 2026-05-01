'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getVehicles, getUsers, getWarehouses, getRoutes, createTripWithCargo, type CargoItem } from '@/lib/api'
import { handleQuotaError, getErrorMessage } from '@/lib/quota-error-handler'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'
import DateTimePicker from '@/components/DateTimePicker'
import TripCargoSelector from '@/components/TripCargoSelector'

interface Vehicle {
  id: string
  license_plate: string
  vehicle_type: string
  status: string
  payload_capacity?: number
}

interface Driver {
  id: string
  full_name: string
  phone: string
  status: string
}

interface Warehouse {
  id: string
  name: string
  address: string
  latitude?: number
  longitude?: number
}

interface Route {
  id: string
  name: string
  origin_warehouse_id: string
  destination_warehouse_id: string
  distance_km?: number
  estimated_duration_minutes?: number
}

export default function CreateTripPage() {
  const router = useRouter()
  const { toasts, removeToast, success, error } = useToast()
  
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [routes, setRoutes] = useState<Route[]>([])
  const [filteredDrivers, setFilteredDrivers] = useState<Driver[]>([])
  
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
  
  const [cargoItems, setCargoItems] = useState<CargoItem[]>([])
  const [selectedVehicleCapacity, setSelectedVehicleCapacity] = useState(0)

  useEffect(() => {
    loadData()
  }, [])

  // Filter drivers based on selected vehicle
  useEffect(() => {
    if (formData.vehicle_id) {
      loadVehicleDrivers(formData.vehicle_id)
    } else {
      setFilteredDrivers([])
    }
  }, [formData.vehicle_id])

  const loadVehicleDrivers = async (vehicleId: string) => {
    try {
      const { getVehicleDrivers } = await import('@/lib/api')
      const vehicleDrivers = await getVehicleDrivers(vehicleId)
      
      console.log('Vehicle drivers response:', vehicleDrivers)
      
      // Map vehicle drivers to user format for the select
      // Don't filter by status here - show all assigned drivers
      const driverUsers = vehicleDrivers.map((vd: any) => {
        console.log('Mapping driver:', vd)
        return {
          id: vd.user_id || vd.id, // Fallback to vd.id if user_id doesn't exist
          full_name: vd.full_name,
          phone: vd.phone,
          status: vd.status,
          role: vd.role, // primary or secondary
        }
      })
      
      console.log('Mapped driver users:', driverUsers)
      setFilteredDrivers(driverUsers)
    } catch (err) {
      console.error('Failed to load vehicle drivers:', err)
      setFilteredDrivers([])
    }
  }

  // Auto-fill route when warehouses are selected
  useEffect(() => {
    if (formData.origin_warehouse_id && formData.destination_warehouse_id) {
      const matchingRoute = routes.find(
        r => r.origin_warehouse_id === formData.origin_warehouse_id && 
             r.destination_warehouse_id === formData.destination_warehouse_id
      )
      if (matchingRoute) {
        setFormData(prev => ({ ...prev, route_id: matchingRoute.id }))
      }
    }
  }, [formData.origin_warehouse_id, formData.destination_warehouse_id, routes])

  const loadData = async () => {
    try {
      const [vehiclesData, driversData, warehousesData, routesData] = await Promise.all([
        getVehicles({ status: 'available' }),
        getUsers({ role: 'driver' }),
        getWarehouses(),
        getRoutes(),
      ])
      
      setVehicles(vehiclesData)
      setDrivers(driversData.filter((d: Driver) => d.status === 'available'))
      setFilteredDrivers(driversData.filter((d: Driver) => d.status === 'available'))
      setWarehouses(warehousesData)
      setRoutes(routesData)
    } catch (err) {
      error('Không thể tải dữ liệu')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // UUID validation regex
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    
    // Validation
    if (!formData.vehicle_id) {
      error('Vui lòng chọn xe')
      return
    }
    if (!uuidRegex.test(formData.vehicle_id)) {
      error('Vehicle ID không hợp lệ. Vui lòng chọn lại xe.')
      console.error('Invalid vehicle_id:', formData.vehicle_id)
      return
    }
    
    if (!formData.driver_id) {
      error('Vui lòng chọn tài xế')
      return
    }
    if (!uuidRegex.test(formData.driver_id)) {
      error('Driver ID không hợp lệ. Vui lòng chọn lại tài xế.')
      console.error('Invalid driver_id:', formData.driver_id)
      return
    }
    
    if (!formData.origin_warehouse_id) {
      error('Vui lòng chọn kho xuất phát')
      return
    }
    if (!uuidRegex.test(formData.origin_warehouse_id)) {
      error('Origin warehouse ID không hợp lệ. Vui lòng chọn lại kho.')
      console.error('Invalid origin_warehouse_id:', formData.origin_warehouse_id)
      return
    }
    
    if (!formData.destination_warehouse_id) {
      error('Vui lòng chọn kho đích')
      return
    }
    if (!uuidRegex.test(formData.destination_warehouse_id)) {
      error('Destination warehouse ID không hợp lệ. Vui lòng chọn lại kho.')
      console.error('Invalid destination_warehouse_id:', formData.destination_warehouse_id)
      return
    }
    
    if (formData.origin_warehouse_id === formData.destination_warehouse_id) {
      error('Kho xuất phát và kho đích phải khác nhau')
      return
    }
    if (!formData.scheduled_start_time) {
      error('Vui lòng chọn thời gian bắt đầu')
      return
    }
    if (!formData.scheduled_end_time) {
      error('Vui lòng chọn thời gian kết thúc')
      return
    }

    const startTime = new Date(formData.scheduled_start_time)
    const endTime = new Date(formData.scheduled_end_time)
    
    if (endTime <= startTime) {
      error('Thời gian kết thúc phải sau thời gian bắt đầu')
      return
    }
    
    if (startTime < new Date()) {
      error('Thời gian bắt đầu phải trong tương lai')
      return
    }

    // Validate cargo items
    if (cargoItems.length === 0) {
      error('Vui lòng chọn ít nhất 1 mặt hàng để vận chuyển')
      return
    }

    // Check for duplicate products
    const productIds = cargoItems.map(item => item.product_id)
    const uniqueProductIds = new Set(productIds)
    if (productIds.length !== uniqueProductIds.size) {
      error('Không được chọn trùng sản phẩm')
      return
    }

    setSubmitting(true)
    try {
      // Clean up the payload - ensure route_id is null if empty
      const payload = {
        vehicle_id: formData.vehicle_id,
        driver_id: formData.driver_id,
        origin_warehouse_id: formData.origin_warehouse_id,
        destination_warehouse_id: formData.destination_warehouse_id,
        scheduled_start_time: new Date(formData.scheduled_start_time).toISOString(),
        scheduled_end_time: new Date(formData.scheduled_end_time).toISOString(),
        notes: formData.notes || undefined,
        route_id: formData.route_id || undefined,
        cargo_items: cargoItems,
      }
      
      // Debug log to check UUID lengths
      console.log('Payload UUIDs:', {
        vehicle_id: payload.vehicle_id,
        vehicle_id_length: payload.vehicle_id?.length,
        driver_id: payload.driver_id,
        driver_id_length: payload.driver_id?.length,
        origin_warehouse_id: payload.origin_warehouse_id,
        origin_warehouse_id_length: payload.origin_warehouse_id?.length,
        destination_warehouse_id: payload.destination_warehouse_id,
        destination_warehouse_id_length: payload.destination_warehouse_id?.length,
        route_id: payload.route_id,
        route_id_length: payload.route_id?.length,
      })
      
      const result = await createTripWithCargo(payload)
      
      const successMsg = result.cargo_count 
        ? `Tạo chuyến ${result.trip_code} thành công với ${result.cargo_count} mặt hàng${result.total_weight ? ` (${result.total_weight.toFixed(1)} kg)` : ''}`
        : `Tạo chuyến ${result.trip_code} thành công`
      
      success(successMsg)
      
      setTimeout(() => {
        router.push('/dispatch/trips')
      }, 1500)
    } catch (err: any) {
      // Handle quota exceeded error
      const isQuotaError = handleQuotaError(err, 'trips', {
        onError: error,
        router,
      })
      
      // If not quota error, show generic error
      if (!isQuotaError) {
        error(getErrorMessage(err, 'Không thể tạo chuyến đi'))
      }
      
      setSubmitting(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    // Update vehicle capacity when vehicle changes
    if (name === 'vehicle_id' && value) {
      const vehicle = vehicles.find(v => v.id === value)
      setSelectedVehicleCapacity(vehicle?.payload_capacity || 0)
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
            <h1 className="text-3xl font-bold text-black dark:text-white">Tạo chuyến đi mới</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Điền thông tin để tạo chuyến vận chuyển</p>
          </div>
        </div>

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
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
            >
              <option value="">-- Chọn xe --</option>
              {vehicles.map(vehicle => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.license_plate} ({vehicle.vehicle_type})
                </option>
              ))}
            </select>
            {vehicles.length === 0 && (
              <p className="text-sm text-yellow-500 mt-1">Không có xe khả dụng</p>
            )}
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
              disabled={!formData.vehicle_id}
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">-- Chọn tài xế --</option>
              {filteredDrivers.map((driver: any) => (
                <option key={driver.id} value={driver.id}>
                  {driver.full_name} - {driver.phone} ({driver.role === 'primary' ? 'Chính' : 'Phụ'})
                </option>
              ))}
            </select>
            {!formData.vehicle_id && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Vui lòng chọn xe trước</p>
            )}
            {formData.vehicle_id && filteredDrivers.length === 0 && (
              <p className="text-sm text-yellow-500 mt-1">Không có tài xế khả dụng cho xe này</p>
            )}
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
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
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
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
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

          {/* Route (Optional) */}
          {formData.route_id && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-blue-900 dark:text-blue-300">Tuyến đường được tìm thấy</p>
                  <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
                    {routes.find(r => r.id === formData.route_id)?.name}
                  </p>
                  {routes.find(r => r.id === formData.route_id)?.distance_km && (
                    <p className="text-xs text-blue-600 dark:text-blue-500 mt-1">
                      Khoảng cách: {routes.find(r => r.id === formData.route_id)?.distance_km} km
                      {routes.find(r => r.id === formData.route_id)?.estimated_duration_minutes && 
                        ` • Thời gian ước tính: ${routes.find(r => r.id === formData.route_id)?.estimated_duration_minutes} phút`
                      }
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Schedule */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <DateTimePicker
              label="Thời gian bắt đầu"
              value={formData.scheduled_start_time}
              onChange={(value) => setFormData(prev => ({ ...prev, scheduled_start_time: value }))}
              required
              minDate={new Date().toISOString().slice(0, 16)}
            />

            <DateTimePicker
              label="Thời gian kết thúc dự kiến"
              value={formData.scheduled_end_time}
              onChange={(value) => setFormData(prev => ({ ...prev, scheduled_end_time: value }))}
              required
              minDate={formData.scheduled_start_time || new Date().toISOString().slice(0, 16)}
            />
          </div>

          {/* Cargo Selection */}
          {formData.origin_warehouse_id && (
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 border-2 border-blue-200 dark:border-blue-800">
              <div className="flex items-start gap-3 mb-4">
                <svg className="w-6 h-6 text-blue-600 dark:text-blue-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-300 mb-1">
                    Hàng hóa vận chuyển <span className="text-red-500">*</span>
                  </h3>
                  <p className="text-sm text-blue-700 dark:text-blue-400">
                    Chọn sản phẩm từ kho xuất phát để vận chuyển. Hệ thống sẽ tự động đặt trước hàng hóa.
                  </p>
                </div>
              </div>
              <TripCargoSelector
                warehouseId={formData.origin_warehouse_id}
                vehicleCapacity={selectedVehicleCapacity}
                onCargoChange={setCargoItems}
              />
              {cargoItems.length === 0 && (
                <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <p className="text-sm text-yellow-800 dark:text-yellow-400 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    Vui lòng chọn ít nhất 1 mặt hàng để tạo chuyến
                  </p>
                </div>
              )}
            </div>
          )}
          {!formData.origin_warehouse_id && (
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <p className="text-sm">Chọn kho xuất phát để xem danh sách hàng hóa</p>
              </div>
            </div>
          )}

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
              placeholder="Thông tin bổ sung về chuyến đi..."
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white resize-none"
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
                  Tạo chuyến đi
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
