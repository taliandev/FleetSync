'use client'

import { useEffect, useState } from 'react'
import AuthGuard from '@/components/AuthGuard'
import ManagerSidebarLayout from '@/components/ManagerSidebarLayout'
import { getTrips, getVehicles, getWarehouses, getUsers, createTrip } from '@/lib/api'
import { useRouter } from 'next/navigation'

interface Trip {
  id: string
  trip_code: string
  vehicle_id: string
  driver_id: string
  origin_warehouse_id: string
  destination_warehouse_id: string
  status: string
  scheduled_start_time?: string
  actual_start_time?: string
  scheduled_end_time?: string
  actual_end_time?: string
  estimated_distance?: number
  actual_distance?: number
  created_at: string
}

export default function ManagerTripsPage() {
  const router = useRouter()
  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [showCreateModal, setShowCreateModal] = useState(false)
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

  useEffect(() => {
    loadTrips()
  }, [filterStatus])

  const loadData = async () => {
    try {
      const [tripsData, vehiclesData, warehousesData, usersData] = await Promise.all([
        getTrips(),
        getVehicles({ status: 'available' }),
        getWarehouses(),
        getUsers({ role: 'driver', status: 'active' }),
      ])
      setTrips(tripsData)
      setVehicles(vehiclesData)
      setWarehouses(warehousesData)
      setDrivers(usersData)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadTrips = async () => {
    try {
      const params = filterStatus ? { status: filterStatus } : undefined
      const data = await getTrips(params)
      setTrips(data)
    } catch (error) {
      console.error('Failed to load trips:', error)
    }
  }

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createTrip({
        vehicle_id: formData.vehicle_id,
        driver_id: formData.driver_id,
        origin_warehouse_id: formData.origin_warehouse_id,
        destination_warehouse_id: formData.destination_warehouse_id,
        scheduled_start_time: formData.scheduled_start_time || undefined,
        scheduled_end_time: formData.scheduled_end_time || undefined,
        notes: formData.notes || undefined,
      })
      setShowCreateModal(false)
      setFormData({
        vehicle_id: '',
        driver_id: '',
        origin_warehouse_id: '',
        destination_warehouse_id: '',
        scheduled_start_time: '',
        scheduled_end_time: '',
        notes: '',
      })
      loadTrips()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Có lỗi xảy ra')
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-gray-100 text-gray-800',
      assigned: 'bg-yellow-100 text-yellow-800',
      in_progress: 'bg-green-100 text-green-800',
      completed: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-red-100 text-red-800',
    }
    const labels: Record<string, string> = {
      pending: 'Chờ xử lý',
      assigned: 'Đã gán',
      in_progress: 'Đang thực hiện',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
    }
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  const getWarehouseName = (id: string) => {
    const warehouse = warehouses.find((w) => w.id === id)
    return warehouse?.name || id
  }

  const getVehiclePlate = (id: string) => {
    const vehicle = vehicles.find((v) => v.id === id)
    return vehicle?.license_plate || id
  }

  const getDriverName = (id: string) => {
    const driver = drivers.find((d) => d.id === id)
    return driver?.full_name || id
  }

  return (
   
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">Quản lý chuyến đi</h1>
            <button
              onClick={() => router.push('/manager/trips/create')}
              className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
            >
              + Tạo chuyến mới
            </button>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center space-x-4">
              <label className="text-sm font-medium text-gray-700">Lọc theo trạng thái:</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border rounded-md"
              >
                <option value="">Tất cả</option>
                <option value="pending">Chờ xử lý</option>
                <option value="assigned">Đã gán</option>
                <option value="in_progress">Đang thực hiện</option>
                <option value="completed">Hoàn thành</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p>Đang tải...</p>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mã chuyến</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Xe</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tài xế</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tuyến đường</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thời gian</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {trips.map((trip) => (
                    <tr key={trip.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {trip.trip_code}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {getVehiclePlate(trip.vehicle_id)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {getDriverName(trip.driver_id)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {getWarehouseName(trip.origin_warehouse_id)} → {getWarehouseName(trip.destination_warehouse_id)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(trip.status)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {trip.scheduled_start_time
                          ? new Date(trip.scheduled_start_time).toLocaleString('vi-VN')
                          : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => router.push(`/manager/trips/${trip.id}`)}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          Xem chi tiết
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
  )
}

