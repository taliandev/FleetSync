'use client'

import { useEffect, useState } from 'react'
import { getTrips, getVehicles, getWarehouses, getUsers, cancelTrip } from '@/lib/api'
import { useRouter } from 'next/navigation'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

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
  const { toasts, removeToast, success, error } = useToast()
  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [vehicles, setVehicles] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])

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



  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
      pending_acceptance: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      pending_rejection: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400 animate-pulse',
      assigned: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      in_progress: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      completed: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400',
      rejected: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
      cancelled: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
    }
    const labels: Record<string, string> = {
      pending: 'Chờ xử lý',
      pending_acceptance: 'Chờ xác nhận',
      pending_rejection: '⚠️ Chờ duyệt từ chối',
      assigned: 'Đã nhận',
      in_progress: 'Đang chạy',
      completed: 'Hoàn thành',
      rejected: 'Đã từ chối',
      cancelled: 'Đã hủy',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  const getWarehouseName = (id: string) => {
    const warehouse = warehouses.find((w) => w.id === id)
    return warehouse?.name || '—'
  }

  const getVehiclePlate = (trip: any) => {
    // Try to get from populated data first
    if (trip.vehicle?.license_plate) {
      return trip.vehicle.license_plate
    }
    // Fallback to lookup by ID
    const vehicle = vehicles.find((v) => v.id === trip.vehicle_id)
    return vehicle?.license_plate || '—'
  }

  const getDriverName = (trip: any) => {
    // Try to get from populated data first
    if (trip.driver?.full_name) {
      return trip.driver.full_name
    }
    // Fallback to lookup by ID
    const driver = drivers.find((d) => d.id === trip.driver_id)
    return driver?.full_name || '—'
  }

  return (
    <>
      {/* Toast Notifications */}
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}

      <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white">Quản lý chuyến đi</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Tạo và theo dõi các chuyến vận chuyển</p>
        </div>
        <button
          onClick={() => router.push('/manager/trips/create')}
          className="px-6 py-3 bg-white shadow-md dark:bg-white text-black dark:text-black rounded-xl hover:bg-gray-100 dark:hover:bg-gray-200 font-medium transition-colors flex items-center gap-2 justify-center"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Tạo chuyến mới
        </button>
      </div>

      {/* Filter Section */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <label className="text-sm font-semibold text-black dark:text-white flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Lọc theo trạng thái:
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-white"
          >
            <option value="">Tất cả</option>
            <option value="pending">Chờ xử lý</option>
            <option value="assigned">Đã gán</option>
            <option value="in_progress">Đang thực hiện</option>
            <option value="completed">Hoàn thành</option>
            <option value="cancelled">Đã hủy</option>
          </select>
          {filterStatus && (
            <button
              onClick={() => setFilterStatus('')}
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Table Section */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white dark:border-white"></div>
        </div>
      ) : trips.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-12 text-center">
          <svg className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400 text-lg">Chưa có chuyến đi nào</p>
          <button
            onClick={() => router.push('/manager/trips/create')}
            className="mt-4 px-6 py-2 bg-white dark:bg-white text-black dark:text-black rounded-lg hover:bg-gray-100 dark:hover:bg-gray-200 font-medium transition-colors"
          >
            Tạo chuyến đầu tiên
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-white/10">
              <thead className="bg-gray-50 dark:bg-black">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Mã chuyến
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Xe
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Tài xế
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Tuyến đường
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Thời gian
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-zinc-900 divide-y divide-gray-200 dark:divide-white/10">
                {trips.map((trip) => (
                  <tr
                    key={trip.id}
                    className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    onClick={() => router.push(`/manager/trips/${trip.id}`)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-black dark:text-white">
                        {trip.trip_code}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700 dark:text-gray-300">
                        {getVehiclePlate(trip)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700 dark:text-gray-300">
                        {getDriverName(trip)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-2">
                        <span className="truncate max-w-[150px]">
                          {getWarehouseName(trip.origin_warehouse_id)}
                        </span>
                        <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                        <span className="truncate max-w-[150px]">
                          {getWarehouseName(trip.destination_warehouse_id)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(trip.status)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700 dark:text-gray-300">
                        {trip.scheduled_start_time
                          ? new Date(trip.scheduled_start_time).toLocaleString('vi-VN', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {/* View Details Button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            router.push(`/manager/trips/${trip.id}`)
                          }}
                          className="px-3 py-1.5 text-sm font-medium text-black dark:text-white hover:text-gray-700 dark:hover:text-gray-300 transition-colors flex items-center gap-1 border border-gray-300 dark:border-white/20 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5"
                          title="Xem chi tiết"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          Chi tiết
                        </button>

                        {/* Action Menu based on status */}
                        {(trip.status === 'pending' || trip.status === 'assigned') && (
                          <button
                            onClick={async (e) => {
                              e.stopPropagation()
                              if (confirm(`Bạn có chắc muốn hủy chuyến ${trip.trip_code}?`)) {
                                try {
                                  await cancelTrip(trip.id)
                                  success(`Đã hủy chuyến ${trip.trip_code}`)
                                  loadTrips()
                                } catch (err: any) {
                                  error(err.response?.data?.error || 'Không thể hủy chuyến')
                                }
                              }
                            }}
                            className="p-1.5 text-red-500 hover:text-red-400 transition-colors"
                            title="Hủy chuyến"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}

                        {trip.status === 'in_progress' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              router.push(`/manager/trips/${trip.id}`)
                            }}
                            className="p-1.5 text-green-500 hover:text-green-400 transition-colors"
                            title="Theo dõi realtime"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                          </button>
                        )}

                        {trip.status === 'completed' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              // Generate simple report
                              const reportData = {
                                trip_code: trip.trip_code,
                                vehicle: getVehiclePlate(trip),
                                driver: getDriverName(trip),
                                route: `${getWarehouseName(trip.origin_warehouse_id)} → ${getWarehouseName(trip.destination_warehouse_id)}`,
                                start_time: trip.actual_start_time || trip.scheduled_start_time,
                                end_time: trip.actual_end_time || trip.scheduled_end_time,
                                status: 'Hoàn thành'
                              }
                              console.log('Trip Report:', reportData)
                              alert(`Báo cáo chuyến ${trip.trip_code}\n\nXe: ${reportData.vehicle}\nTài xế: ${reportData.driver}\nTuyến: ${reportData.route}\n\n(Chức năng xuất PDF/Excel đang được phát triển)`)
                            }}
                            className="p-1.5 text-blue-500 hover:text-blue-400 transition-colors"
                            title="Xuất báo cáo"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>
    </>
  )
}

