'use client'

import { useState, useEffect } from 'react'
import { TransferRequest } from '@/types/transfer-request'
import { tripService } from '@/services/tripService'
import { vehicleService, Vehicle } from '@/services/vehicleService'
import { driverService, Driver } from '@/services/driverService'

interface CreateTripFromTRModalProps {
  request: TransferRequest
  onClose: () => void
  onSuccess: (tripId: string, tripCode: string) => void
}

export default function CreateTripFromTRModal({ request, onClose, onSuccess }: CreateTripFromTRModalProps) {
  const [loading, setLoading] = useState(false)
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loadingData, setLoadingData] = useState(true)
  
  const [formData, setFormData] = useState({
    vehicle_id: '',
    driver_id: '',
    origin_warehouse_id: request.from_warehouse_id || '',
    destination_warehouse_id: request.to_warehouse_id || '',
    scheduled_departure: '',
    scheduled_arrival: '',
    notes: `Tạo từ TR: ${request.request_number}`,
    cargo: request.items?.map(item => ({
      product_id: item.product_id,
      product_name: item.product?.name || '',
      sku: item.product?.sku || '',
      quantity: item.approved_quantity || item.requested_quantity,
      unit: item.unit,
    })) || []
  })

  useEffect(() => {
    loadVehiclesAndDrivers()
  }, [])

  const loadVehiclesAndDrivers = async () => {
    try {
      setLoadingData(true)
      const [vehiclesData, driversData] = await Promise.all([
        vehicleService.getAvailableVehicles(),
        driverService.getAvailableDrivers()
      ])
      setVehicles(vehiclesData)
      setDrivers(driversData)
    } catch (error) {
      console.error('Failed to load vehicles/drivers:', error)
      alert('Không thể tải danh sách xe và tài xế')
    } finally {
      setLoadingData(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.vehicle_id) {
      alert('Vui lòng chọn xe')
      return
    }
    
    if (!formData.driver_id) {
      alert('Vui lòng chọn tài xế')
      return
    }

    try {
      setLoading(true)
      
      // Create trip with autofilled data
      const result = await tripService.createTrip({
        ...formData,
        transfer_request_id: request.id,
      })
      
      onSuccess(result.trip_id, result.trip_code)
    } catch (error: any) {
      alert(`Lỗi: ${error.response?.data?.error || 'Không thể tạo chuyến xe'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-white/10 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold text-black dark:text-white">Tạo chuyến xe từ TR</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {request.request_number} • {request.from_warehouse?.name} → {request.to_warehouse?.name}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6 text-black dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {loadingData ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Đang tải dữ liệu...</p>
              </div>
            </div>
          ) : (
            <>
          {/* Route Info (Read-only, autofilled) */}
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <h4 className="text-sm font-medium text-blue-900 dark:text-blue-300 mb-3">Thông tin tuyến đường (tự động)</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-blue-700 dark:text-blue-400">Kho nguồn</label>
                <p className="text-sm font-medium text-black dark:text-white mt-1">
                  {request.from_warehouse?.name || 'Chưa xác định'}
                </p>
              </div>
              <div>
                <label className="text-xs text-blue-700 dark:text-blue-400">Kho đích</label>
                <p className="text-sm font-medium text-black dark:text-white mt-1">
                  {request.to_warehouse?.name}
                </p>
              </div>
            </div>
          </div>

          {/* Vehicle & Driver Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">
                Xe <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.vehicle_id}
                onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                className="w-full px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-green-500"
                required
              >
                <option value="">Chọn xe</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.license_plate} - {vehicle.vehicle_type}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Chỉ hiển thị xe đang rảnh
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">
                Tài xế <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.driver_id}
                onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })}
                className="w-full px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-green-500"
                required
              >
                <option value="">Chọn tài xế</option>
                {drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.full_name} - {driver.phone}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Chỉ hiển thị tài xế đang rảnh
              </p>
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">
                Thời gian khởi hành dự kiến
              </label>
              <input
                type="datetime-local"
                value={formData.scheduled_departure}
                onChange={(e) => setFormData({ ...formData, scheduled_departure: e.target.value })}
                className="w-full px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">
                Thời gian đến dự kiến
              </label>
              <input
                type="datetime-local"
                value={formData.scheduled_arrival}
                onChange={(e) => setFormData({ ...formData, scheduled_arrival: e.target.value })}
                className="w-full px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-green-500"
              />
              {request.requested_delivery_date && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Giao hàng mong muốn: {new Date(request.requested_delivery_date).toLocaleDateString('vi-VN')}
                </p>
              )}
            </div>
          </div>

          {/* Cargo (Read-only, autofilled) */}
          <div>
            <label className="block text-sm font-medium text-black dark:text-white mb-3">
              Hàng hóa (tự động từ TR)
            </label>
            <div className="bg-gray-50 dark:bg-black/50 rounded-lg border border-gray-200 dark:border-white/10 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-100 dark:bg-black/70">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 dark:text-gray-400">Sản phẩm</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 dark:text-gray-400">SKU</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-600 dark:text-gray-400">Số lượng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-white/10">
                  {formData.cargo.map((item, index) => (
                    <tr key={index}>
                      <td className="px-4 py-2 text-sm text-black dark:text-white">{item.product_name}</td>
                      <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">{item.sku}</td>
                      <td className="px-4 py-2 text-sm text-right text-black dark:text-white">
                        {item.quantity} {item.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Sử dụng số lượng đã duyệt từ Transfer Request
            </p>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-black dark:text-white mb-2">
              Ghi chú
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-green-500"
              placeholder="Thêm ghi chú cho chuyến xe..."
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-6 py-3 border border-gray-300 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 text-black dark:text-white font-medium disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading || !formData.vehicle_id || !formData.driver_id || loadingData}
              className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {loading ? 'Đang tạo...' : 'Tạo chuyến xe'}
            </button>
          </div>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
