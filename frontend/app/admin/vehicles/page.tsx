'use client'

import { useEffect, useState } from 'react'
import AuthGuard from '@/components/AuthGuard'
import SidebarLayout from '@/components/SidebarLayout'
import { getVehicles, createVehicle, updateVehicle, deleteVehicle } from '@/lib/api'

interface Vehicle {
  id: string
  license_plate: string
  vehicle_type: string
  payload_capacity: number
  status: string
  created_at: string
}

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [formData, setFormData] = useState({
    license_plate: '',
    vehicle_type: '',
    payload_capacity: 0,
    status: 'available',
  })

  useEffect(() => {
    loadVehicles()
  }, [])

  const loadVehicles = async () => {
    try {
      const data = await getVehicles()
      setVehicles(data)
    } catch (error) {
      console.error('Failed to load vehicles:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingVehicle(null)
    setFormData({ license_plate: '', vehicle_type: '', payload_capacity: 0, status: 'available' })
    setShowModal(true)
  }

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle)
    setFormData({
      license_plate: vehicle.license_plate,
      vehicle_type: vehicle.vehicle_type,
      payload_capacity: vehicle.payload_capacity,
      status: vehicle.status,
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingVehicle) {
        await updateVehicle(editingVehicle.id, {
          vehicle_type: formData.vehicle_type,
          payload_capacity: formData.payload_capacity,
          status: formData.status,
        })
      } else {
        await createVehicle({
          license_plate: formData.license_plate,
          vehicle_type: formData.vehicle_type,
          payload_capacity: formData.payload_capacity,
        })
      }
      setShowModal(false)
      loadVehicles()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Có lỗi xảy ra')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa xe này?')) return
    try {
      await deleteVehicle(id)
      loadVehicles()
    } catch (error) {
      alert('Có lỗi xảy ra')
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      available: 'bg-green-100 text-green-800',
      in_use: 'bg-blue-100 text-blue-800',
      maintenance: 'bg-yellow-100 text-yellow-800',
      inactive: 'bg-gray-100 text-gray-800',
    }
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colors[status] || ''}`}>
        {status}
      </span>
    )
  }

  return (
    <AuthGuard requiredRole="admin">
      <SidebarLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Quản lý xe vận tải</h1>
          <button
            onClick={handleCreate}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
          >
            + Thêm xe mới
          </button>
        </div>

        {loading ? (
          <p>Đang tải...</p>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Biển số</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Loại xe</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trọng tải (tấn)</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thao tác</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {v.license_plate}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{v.vehicle_type}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{v.payload_capacity}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(v.status)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <button
                        onClick={() => handleEdit(v)}
                        className="text-primary-600 hover:text-primary-900"
                      >
                        Sửa
                      </button>
                      <button
                        onClick={() => handleDelete(v.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h2 className="text-xl font-bold mb-4">
                {editingVehicle ? 'Chỉnh sửa xe' : 'Thêm xe mới'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Biển số</label>
                  <input
                    type="text"
                    value={formData.license_plate}
                    onChange={(e) => setFormData({ ...formData, license_plate: e.target.value })}
                    required
                    disabled={!!editingVehicle}
                    className="w-full px-3 py-2 border rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Loại xe</label>
                  <input
                    type="text"
                    value={formData.vehicle_type}
                    onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                    required
                    className="w-full px-3 py-2 border rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trọng tải (tấn)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.payload_capacity}
                    onChange={(e) => setFormData({ ...formData, payload_capacity: parseFloat(e.target.value) })}
                    required
                    className="w-full px-3 py-2 border rounded-md"
                  />
                </div>
                {editingVehicle && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      <option value="available">Available</option>
                      <option value="in_use">In Use</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                )}
                <div className="flex space-x-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                  >
                    {editingVehicle ? 'Cập nhật' : 'Tạo mới'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
      </SidebarLayout>
    </AuthGuard>
  )
}

