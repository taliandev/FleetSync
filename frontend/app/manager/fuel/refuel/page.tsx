'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getVehicles, getDrivers, getVehicle, createRefuel } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

export default function RefuelPage() {
  const router = useRouter()
  const { toasts, removeToast, success, error } = useToast()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [vehicles, setVehicles] = useState<any[]>([])
  const [allDrivers, setAllDrivers] = useState<any[]>([])
  const [vehicleDrivers, setVehicleDrivers] = useState<any[]>([])
  const [formData, setFormData] = useState({
    vehicle_id: '',
    driver_id: '',
    fuel_amount: '',
    fuel_cost: '',
    station_name: '',
    odometer_reading: '',
    notes: '',
    recorded_at: new Date().toISOString().slice(0, 16),
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (formData.vehicle_id) {
      loadVehicleDrivers(formData.vehicle_id)
    } else {
      setVehicleDrivers([])
      setFormData(prev => ({ ...prev, driver_id: '' }))
    }
  }, [formData.vehicle_id])

  const loadData = async () => {
    try {
      const [vehiclesData, driversData] = await Promise.all([
        getVehicles(),
        getDrivers(),
      ])
      setVehicles(vehiclesData)
      setAllDrivers(driversData)
    } catch (err) {
      error('Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  const loadVehicleDrivers = async (vehicleId: string) => {
    try {
      const vehicle = await getVehicle(vehicleId)
      if (vehicle.drivers && vehicle.drivers.length > 0) {
        setVehicleDrivers(vehicle.drivers)
      } else {
        setVehicleDrivers([])
      }
    } catch (err) {
      console.error('Failed to load vehicle drivers:', err)
      setVehicleDrivers([])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.vehicle_id) {
      error('Vui lòng chọn xe')
      return
    }
    if (!formData.fuel_amount || parseFloat(formData.fuel_amount) <= 0) {
      error('Vui lòng nhập số lượng xăng hợp lệ')
      return
    }
    if (!formData.fuel_cost || parseFloat(formData.fuel_cost) <= 0) {
      error('Vui lòng nhập chi phí hợp lệ')
      return
    }
    if (!formData.odometer_reading || parseFloat(formData.odometer_reading) <= 0) {
      error('Vui lòng nhập số km hợp lệ')
      return
    }

    setSubmitting(true)
    try {
      await createRefuel({
        vehicle_id: formData.vehicle_id,
        driver_id: formData.driver_id || undefined,
        fuel_amount: parseFloat(formData.fuel_amount),
        fuel_cost: parseFloat(formData.fuel_cost),
        station_name: formData.station_name || undefined,
        odometer_reading: parseFloat(formData.odometer_reading),
        notes: formData.notes || undefined,
        recorded_at: new Date(formData.recorded_at).toISOString(),
      })
      success('Ghi nhận đổ xăng thành công!')
      setTimeout(() => router.push('/manager/fuel'), 1500)
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể ghi nhận đổ xăng')
      setSubmitting(false)
    }
  }

  const pricePerLiter = formData.fuel_amount && formData.fuel_cost
    ? (parseFloat(formData.fuel_cost) / parseFloat(formData.fuel_amount)).toFixed(0)
    : '0'

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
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
          <h1 className="text-3xl font-bold text-white dark:text-white">Ghi nhận đổ xăng</h1>
          <p className="text-gray-300 dark:text-gray-400 mt-2">Nhập thông tin đổ xăng cho xe</p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Vehicle */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Xe <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.vehicle_id}
                onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Chọn xe</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.license_plate} - {vehicle.vehicle_type}
                  </option>
                ))}
              </select>
            </div>

            {/* Driver */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Tài xế {formData.vehicle_id && vehicleDrivers.length > 0 && '(được phân công cho xe này)'}
              </label>
              <select
                value={formData.driver_id}
                onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })}
                disabled={!formData.vehicle_id}
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">Không chọn</option>
                {formData.vehicle_id && vehicleDrivers.length > 0 ? (
                  vehicleDrivers.map((driver: any) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.full_name} ({driver.role === 'primary' ? 'Chính' : 'Phụ'})
                    </option>
                  ))
                ) : formData.vehicle_id ? (
                  <option disabled>Xe chưa có tài xế được phân công</option>
                ) : (
                  <option disabled>Vui lòng chọn xe trước</option>
                )}
              </select>
              {formData.vehicle_id && vehicleDrivers.length === 0 && (
                <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
                  Xe này chưa có tài xế được phân công
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Fuel Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Số lượng (lít) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.fuel_amount}
                  onChange={(e) => setFormData({ ...formData, fuel_amount: e.target.value })}
                  placeholder="VD: 50.5"
                  className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Fuel Cost */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Chi phí (VNĐ) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="1000"
                  min="0"
                  value={formData.fuel_cost}
                  onChange={(e) => setFormData({ ...formData, fuel_cost: e.target.value })}
                  placeholder="VD: 1000000"
                  className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Price per liter display */}
            {formData.fuel_amount && formData.fuel_cost && (
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  <span className="font-medium">Đơn giá:</span> {new Intl.NumberFormat('vi-VN').format(parseInt(pricePerLiter))} VNĐ/lít
                </p>
              </div>
            )}

            {/* Odometer Reading */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Số km hiện tại <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={formData.odometer_reading}
                onChange={(e) => setFormData({ ...formData, odometer_reading: e.target.value })}
                placeholder="VD: 15000"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Station Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Trạm xăng
              </label>
              <input
                type="text"
                value={formData.station_name}
                onChange={(e) => setFormData({ ...formData, station_name: e.target.value })}
                placeholder="VD: Petrolimex Hà Nội"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Recorded At */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Thời gian đổ xăng
              </label>
              <input
                type="datetime-local"
                value={formData.recorded_at}
                onChange={(e) => setFormData({ ...formData, recorded_at: e.target.value })}
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Ghi chú
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Ghi chú thêm..."
                rows={3}
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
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
                disabled={submitting}
                className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Ghi nhận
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
