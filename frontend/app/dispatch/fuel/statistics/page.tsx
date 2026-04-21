'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getFuelStatistics, getVehicles, getFuelRecords } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

export default function FuelStatisticsPage() {
  const router = useRouter()
  const { toasts, removeToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [vehicles, setVehicles] = useState<any[]>([])
  const [statistics, setStatistics] = useState<any>(null)
  const [vehicleStats, setVehicleStats] = useState<any[]>([])
  const [recentRecords, setRecentRecords] = useState<any[]>([])
  const [filters, setFilters] = useState({
    vehicle_id: '',
    period: '30', // days
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadStatistics()
  }, [filters])

  const loadData = async () => {
    try {
      const vehiclesData = await getVehicles()
      setVehicles(vehiclesData)
    } catch (error) {
      console.error('Failed to load data:', error)
    }
  }

  const loadStatistics = async () => {
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - parseInt(filters.period))

      const params: any = {
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
      }

      if (filters.vehicle_id) {
        params.vehicle_id = filters.vehicle_id
      }

      const [statsData, recordsData] = await Promise.all([
        getFuelStatistics(params),
        getFuelRecords({ ...params, record_type: 'refuel' }),
      ])

      setStatistics(statsData)
      setRecentRecords(recordsData.slice(0, 5))

      // Calculate per-vehicle statistics
      if (!filters.vehicle_id) {
        const vehicleStatsPromises = vehicles.map(async (vehicle) => {
          const stats = await getFuelStatistics({
            vehicle_id: vehicle.id,
            start_date: startDate.toISOString(),
            end_date: endDate.toISOString(),
          })
          return {
            vehicle,
            stats,
          }
        })
        const vehicleStatsData = await Promise.all(vehicleStatsPromises)
        setVehicleStats(vehicleStatsData.filter(v => v.stats.refuel_count > 0))
      }
    } catch (error) {
      console.error('Failed to load statistics:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount)
  }

  const formatNumber = (num: number, decimals: number = 2) => {
    return num.toFixed(decimals)
  }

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

      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={() => router.back()}
              className="text-white dark:text-gray-300 hover:text-gray-200 dark:hover:text-white mb-2 flex items-center gap-2 transition-colors group"
            >
              <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Quay lại
            </button>
            <h1 className="text-3xl font-bold text-white">Thống kê nhiên liệu</h1>
            <p className="text-gray-300 mt-1">Phân tích chi phí và hiệu quả sử dụng nhiên liệu</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              <label className="block text-sm font-medium text-black dark:text-white mb-2">Khoảng thời gian</label>
              <select
                value={filters.period}
                onChange={(e) => setFilters({ ...filters, period: e.target.value })}
                className="w-full px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white"
              >
                <option value="7">7 ngày qua</option>
                <option value="30">30 ngày qua</option>
                <option value="90">90 ngày qua</option>
                <option value="365">1 năm qua</option>
              </select>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        {statistics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Cost */}
            <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium opacity-90">Tổng chi phí</h3>
                <svg className="w-8 h-8 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-3xl font-bold">{formatCurrency(statistics.total_cost)}</p>
              <p className="text-sm opacity-80 mt-1">{statistics.refuel_count} lần đổ xăng</p>
            </div>

            {/* Total Amount */}
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium opacity-90">Tổng nhiên liệu</h3>
                <svg className="w-8 h-8 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <p className="text-3xl font-bold">{formatNumber(statistics.total_amount)} L</p>
              <p className="text-sm opacity-80 mt-1">Nhiên liệu đã đổ</p>
            </div>

            {/* Average Price */}
            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium opacity-90">Giá trung bình</h3>
                <svg className="w-8 h-8 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                </svg>
              </div>
              <p className="text-3xl font-bold">{formatCurrency(statistics.average_price_per_liter)}</p>
              <p className="text-sm opacity-80 mt-1">VNĐ/lít</p>
            </div>

            {/* Average Efficiency */}
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium opacity-90">Hiệu suất TB</h3>
                <svg className="w-8 h-8 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <p className="text-3xl font-bold">
                {statistics.average_efficiency > 0 ? formatNumber(statistics.average_efficiency) : 'N/A'}
              </p>
              <p className="text-sm opacity-80 mt-1">km/lít</p>
            </div>
          </div>
        )}

        {/* Vehicle Comparison */}
        {!filters.vehicle_id && vehicleStats.length > 0 && (
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-bold text-black dark:text-white mb-4">So sánh theo xe</h2>
            <div className="space-y-4">
              {vehicleStats
                .sort((a, b) => b.stats.total_cost - a.stats.total_cost)
                .map(({ vehicle, stats }) => (
                  <div key={vehicle.id} className="border border-gray-200 dark:border-white/10 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-black dark:text-white">{vehicle.license_plate}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{vehicle.vehicle_type}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-black dark:text-white">
                          {formatCurrency(stats.total_cost)}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {stats.refuel_count} lần
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">Nhiên liệu</p>
                        <p className="font-medium text-black dark:text-white">{formatNumber(stats.total_amount)} L</p>
                      </div>
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">Giá TB</p>
                        <p className="font-medium text-black dark:text-white">
                          {formatCurrency(stats.average_price_per_liter)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">Hiệu suất</p>
                        <p className="font-medium text-black dark:text-white">
                          {stats.average_efficiency > 0 ? `${formatNumber(stats.average_efficiency)} km/L` : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Recent Records */}
        {recentRecords.length > 0 && (
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-bold text-black dark:text-white mb-4">Đổ xăng gần đây</h2>
            <div className="space-y-3">
              {recentRecords.map((record) => (
                <div key={record.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-black/50 rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-semibold text-black dark:text-white">{record.vehicle_license_plate}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(record.recorded_at).toLocaleDateString('vi-VN')} - {record.station_name || 'Không rõ'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-black dark:text-white">{formatCurrency(record.fuel_cost)}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{formatNumber(record.fuel_amount)} L</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Insights */}
        {statistics && statistics.refuel_count > 0 && (
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Insights
            </h2>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                <p className="text-sm opacity-90">
                  Chi phí trung bình mỗi lần đổ xăng: <span className="font-bold">{formatCurrency(statistics.total_cost / statistics.refuel_count)}</span>
                </p>
              </div>
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <p className="text-sm opacity-90">
                  Số lượng trung bình mỗi lần: <span className="font-bold">{formatNumber(statistics.total_amount / statistics.refuel_count)} lít</span>
                </p>
              </div>
              {!filters.vehicle_id && vehicleStats.length > 1 && (
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm opacity-90">
                    Xe tốn nhiên liệu nhất: <span className="font-bold">{vehicleStats[0].vehicle.license_plate}</span> ({formatCurrency(vehicleStats[0].stats.total_cost)})
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
