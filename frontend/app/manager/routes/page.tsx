'use client'

import { useEffect, useState } from 'react'
import { getRoutes, deleteRoute } from '@/lib/api'
import { useRouter } from 'next/navigation'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

interface Route {
  id: string
  route_code: string
  name: string
  origin_warehouse_id: string
  destination_warehouse_id: string
  distance?: number
  estimated_time?: number
  status: string
  route_type: string
  origin_warehouse?: { name: string; address: string }
  destination_warehouse?: { name: string; address: string }
  created_at: string
}

export default function RoutesPage() {
  const router = useRouter()
  const { toasts, removeToast, success, error } = useToast()
  const [routes, setRoutes] = useState<Route[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [filterType, setFilterType] = useState<string>('')

  useEffect(() => {
    loadRoutes()
  }, [filterStatus, filterType])

  const loadRoutes = async () => {
    try {
      const params: any = {}
      if (filterStatus) params.status = filterStatus
      if (filterType) params.route_type = filterType
      const data = await getRoutes(params)
      setRoutes(data)
    } catch (err) {
      console.error('Failed to load routes:', err)
      error('Không thể tải danh sách tuyến đường')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (route: Route) => {
    if (!confirm(`Bạn có chắc muốn xóa tuyến đường ${route.name}?`)) return

    try {
      await deleteRoute(route.id)
      success(`Đã xóa tuyến đường ${route.name}`)
      loadRoutes()
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể xóa tuyến đường')
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      active: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      inactive: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
      archived: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
    }
    const labels: Record<string, string> = {
      active: 'Hoạt động',
      inactive: 'Tạm dừng',
      archived: 'Lưu trữ',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      base: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      alternate: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400',
    }
    const labels: Record<string, string> = {
      base: 'Chính',
      alternate: 'Dự phòng',
    }
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colors[type] || ''}`}>
        {labels[type] || type}
      </span>
    )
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
            <h1 className="text-3xl font-bold text-white dark:text-white">Quản lý tuyến đường</h1>
            <p className="text-gray-300 dark:text-gray-400 mt-1">
              Tạo và quản lý các tuyến đường vận chuyển
            </p>
          </div>
          <button
            onClick={() => router.push('/manager/routes/create')}
            className="px-6 py-3 bg-white dark:bg-white text-black dark:text-black rounded-xl hover:bg-gray-100 dark:hover:bg-gray-200 font-medium transition-colors flex items-center gap-2 justify-center"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Tạo tuyến đường mới
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-4 flex-1">
              <label className="text-sm font-semibold text-black dark:text-white flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                  />
                </svg>
                Bộ lọc:
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="active">Hoạt động</option>
                <option value="inactive">Tạm dừng</option>
                <option value="archived">Lưu trữ</option>
              </select>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              >
                <option value="">Tất cả loại</option>
                <option value="base">Tuyến chính</option>
                <option value="alternate">Tuyến dự phòng</option>
              </select>
            </div>
            {(filterStatus || filterType) && (
              <button
                onClick={() => {
                  setFilterStatus('')
                  setFilterType('')
                }}
                className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {/* Routes List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
          </div>
        ) : routes.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-12 text-center">
            <svg
              className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-700 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
              />
            </svg>
            <p className="text-gray-500 dark:text-gray-400 text-lg">Chưa có tuyến đường nào</p>
            <button
              onClick={() => router.push('/manager/routes/create')}
              className="mt-4 px-6 py-2 bg-white dark:bg-white text-black dark:text-black rounded-lg hover:bg-gray-100 dark:hover:bg-gray-200 font-medium transition-colors"
            >
              Tạo tuyến đường đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {routes.map((route) => (
              <div
                key={route.id}
                className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => router.push(`/manager/routes/${route.id}`)}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-black dark:text-white mb-1">
                      {route.name}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{route.route_code}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {getTypeBadge(route.route_type)}
                    {getStatusBadge(route.status)}
                  </div>
                </div>

                {/* Route Info */}
                <div className="space-y-3 mb-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <svg
                        className="w-4 h-4 text-green-600 dark:text-green-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 10l7-7m0 0l7 7m-7-7v18"
                        />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Điểm đi</p>
                      <p className="text-sm font-medium text-black dark:text-white truncate">
                        {route.origin_warehouse?.name || '—'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <svg
                        className="w-4 h-4 text-red-600 dark:text-red-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 14l-7 7m0 0l-7-7m7 7V3"
                        />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Điểm đến</p>
                      <p className="text-sm font-medium text-black dark:text-white truncate">
                        {route.destination_warehouse?.name || '—'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 pt-4 border-t border-gray-200 dark:border-white/10">
                  {route.distance && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                        />
                      </svg>
                      {route.distance.toFixed(1)} km
                    </div>
                  )}
                  {route.estimated_time && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      {route.estimated_time} phút
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-white/10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      router.push(`/manager/routes/${route.id}`)
                    }}
                    className="flex-1 px-4 py-2 text-sm font-medium text-black dark:text-white border border-gray-300 dark:border-white/20 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                  >
                    Xem chi tiết
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(route)
                    }}
                    className="px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 border border-red-300 dark:border-red-500/30 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
