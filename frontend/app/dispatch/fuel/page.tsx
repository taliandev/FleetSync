'use client'

import { useEffect, useState } from 'react'
import { getFuelRecords, getVehicles, getDrivers } from '@/lib/api'
import { useRouter } from 'next/navigation'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

export default function FuelManagementPage() {
  const router = useRouter()
  const { toasts, removeToast } = useToast()
  const [records, setRecords] = useState<any[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const recordsPerPage = 20
  const [filters, setFilters] = useState({
    vehicle_id: '',
    driver_id: '',
    record_type: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    setCurrentPage(1) // Reset to page 1 when filters change
    loadRecords()
  }, [filters])

  useEffect(() => {
    loadRecords()
  }, [currentPage])

  const loadData = async () => {
    try {
      const [vehiclesData, driversData] = await Promise.all([
        getVehicles(),
        getDrivers(),
      ])
      setVehicles(vehiclesData)
      setDrivers(driversData)
    } catch (error) {
      console.error('Failed to load data:', error)
    }
  }

  const loadRecords = async () => {
    try {
      setLoading(true)
      const params: any = {}
      if (filters.vehicle_id) params.vehicle_id = filters.vehicle_id
      if (filters.driver_id) params.driver_id = filters.driver_id
      if (filters.record_type) params.record_type = filters.record_type
      
      const data = await getFuelRecords(params)
      setTotalRecords(data.length)
      
      // Client-side pagination
      const startIndex = (currentPage - 1) * recordsPerPage
      const endIndex = startIndex + recordsPerPage
      setRecords(data.slice(startIndex, endIndex))
    } catch (error) {
      console.error('Failed to load records:', error)
    } finally {
      setLoading(false)
    }
  }

  const totalPages = Math.ceil(totalRecords / recordsPerPage)
  const startRecord = (currentPage - 1) * recordsPerPage + 1
  const endRecord = Math.min(currentPage * recordsPerPage, totalRecords)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('vi-VN')
  }

  return (
    <>
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">Quản lý nhiên liệu</h1>
            <p className="text-gray-300 mt-1">Theo dõi đổ xăng và tiêu thụ nhiên liệu</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => router.push('/manager/fuel/statistics')}
              className="px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Thống kê
            </button>
            <button
              onClick={() => router.push('/manager/fuel/refuel')}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Ghi nhận đổ xăng
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">Xe</label>
              <select
                value={filters.vehicle_id}
                onChange={(e) => setFilters({ ...filters, vehicle_id: e.target.value })}
                className="w-full px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white"
              >
                <option value="">Tất cả xe</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.license_plate}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">Tài xế</label>
              <select
                value={filters.driver_id}
                onChange={(e) => setFilters({ ...filters, driver_id: e.target.value })}
                className="w-full px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white"
              >
                <option value="">Tất cả tài xế</option>
                {drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-black dark:text-white mb-2">Loại</label>
              <select
                value={filters.record_type}
                onChange={(e) => setFilters({ ...filters, record_type: e.target.value })}
                className="w-full px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white"
              >
                <option value="">Tất cả</option>
                <option value="refuel">Đổ xăng</option>
                <option value="consumption">Tiêu thụ</option>
              </select>
            </div>
          </div>
        </div>

        {/* Records Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
          </div>
        ) : records.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-12 text-center">
            <svg className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <p className="text-gray-500 dark:text-gray-400 text-lg">Chưa có bản ghi nào</p>
          </div>
        ) : (
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-black/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Thời gian
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Xe
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Tài xế
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Loại
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Số lượng (L)
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Chi phí
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Đơn giá
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Trạm xăng
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-white/10">
                  {records.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50 dark:hover:bg-white/5">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-black dark:text-white">
                        {formatDate(record.recorded_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-black dark:text-white">
                          {record.vehicle_license_plate}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-black dark:text-white">
                        {record.driver_name || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          record.record_type === 'refuel'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                            : 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400'
                        }`}>
                          {record.record_type === 'refuel' ? 'Đổ xăng' : 'Tiêu thụ'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-black dark:text-white">
                        {record.fuel_amount?.toFixed(2) || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-black dark:text-white">
                        {record.fuel_cost ? formatCurrency(record.fuel_cost) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-black dark:text-white">
                        {record.price_per_liter ? formatCurrency(record.price_per_liter) : '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-black dark:text-white">
                        {record.station_name || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-200 dark:border-white/10 flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Hiển thị <span className="font-semibold text-black dark:text-white">{startRecord}</span> đến{' '}
                  <span className="font-semibold text-black dark:text-white">{endRecord}</span> trong tổng số{' '}
                  <span className="font-semibold text-black dark:text-white">{totalRecords}</span> bản ghi
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-2 border border-gray-300 dark:border-white/20 rounded-lg text-sm font-medium text-black dark:text-white hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Trước
                  </button>
                  
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum
                      if (totalPages <= 5) {
                        pageNum = i + 1
                      } else if (currentPage <= 3) {
                        pageNum = i + 1
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i
                      } else {
                        pageNum = currentPage - 2 + i
                      }
                      
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                            currentPage === pageNum
                              ? 'bg-blue-500 text-white'
                              : 'border border-gray-300 dark:border-white/20 text-black dark:text-white hover:bg-gray-50 dark:hover:bg-white/5'
                          }`}
                        >
                          {pageNum}
                        </button>
                      )
                    })}
                  </div>

                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-2 border border-gray-300 dark:border-white/20 rounded-lg text-sm font-medium text-black dark:text-white hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}
