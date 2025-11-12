'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AuthGuard from '@/components/AuthGuard'
import ManagerSidebarLayout from '@/components/ManagerSidebarLayout'
import { getVehicles, getWarehouses, getUsers, createTrip } from '@/lib/api'

export default function CreateTripPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [vehicles, setVehicles] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [formData, setFormData] = useState({
    vehicle_id: '',
    driver_id: '',
    origin_warehouse_id: '',
    destination_warehouse_id: '',
    scheduled_start_time: '',
    scheduled_end_time: '',
    notes: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [vehiclesData, warehousesData, usersData] = await Promise.all([
        getVehicles({ status: 'available' }),
        getWarehouses(),
        getUsers({ role: 'driver', status: 'active' }),
      ])
      setVehicles(vehiclesData)
      setWarehouses(warehousesData)
      setDrivers(usersData)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        vehicle_id: formData.vehicle_id,
        driver_id: formData.driver_id,
        origin_warehouse_id: formData.origin_warehouse_id,
        destination_warehouse_id: formData.destination_warehouse_id,
        scheduled_start_time: formData.scheduled_start_time
          ? new Date(formData.scheduled_start_time).toISOString()
          : undefined,
        scheduled_end_time: formData.scheduled_end_time
          ? new Date(formData.scheduled_end_time).toISOString()
          : undefined,
        notes: formData.notes || undefined,
      }

      await createTrip(payload)
      router.push('/manager/trips')
    } catch (error: any) {
      alert(error.response?.data?.error || 'Có lỗi xảy ra khi tạo chuyến')
    } finally {
      setSubmitting(false)
    }
  }

  return (
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Tạo chuyến mới</h1>

          {loading ? (
            <p>Đang tải...</p>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Xe vận tải <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.vehicle_id}
                    onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="">Chọn xe</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.license_plate} - {v.vehicle_type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tài xế <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.driver_id}
                    onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="">Chọn tài xế</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.full_name} ({d.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kho xuất phát <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.origin_warehouse_id}
                    onChange={(e) => setFormData({ ...formData, origin_warehouse_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="">Chọn kho</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kho đích <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.destination_warehouse_id}
                    onChange={(e) => setFormData({ ...formData, destination_warehouse_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="">Chọn kho</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Thời gian bắt đầu dự kiến</label>
                  <input
                    type="datetime-local"
                    value={formData.scheduled_start_time}
                    onChange={(e) => setFormData({ ...formData, scheduled_start_time: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Thời gian kết thúc dự kiến</label>
                  <input
                    type="datetime-local"
                    value={formData.scheduled_end_time}
                    onChange={(e) => setFormData({ ...formData, scheduled_end_time: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-md"
                  placeholder="Ghi chú về chuyến đi..."
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                >
                  {submitting ? 'Đang tạo...' : 'Tạo chuyến'}
                </button>
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                >
                  Hủy
                </button>
              </div>
            </form>
          )}
        </div>
     
  )
}

