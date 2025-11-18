'use client'

import { useEffect, useState } from 'react'
import { getDrivers } from '@/lib/api'
import { useRouter } from 'next/navigation'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

interface Driver {
  id: string
  full_name: string
  phone: string
  license_number: string
  license_type: string
  status: string
  vehicle_id?: string
  vehicle_role?: string
  license_plate?: string
  vehicle_type?: string
  created_at: string
}

export default function DriversPage() {
  const router = useRouter()
  const { toasts, removeToast } = useToast()
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')

  useEffect(() => {
    loadDrivers()
  }, [filterStatus])

  const loadDrivers = async () => {
    try {
      const params: any = {}
      if (filterStatus) params.status = filterStatus
      const data = await getDrivers(params)
      setDrivers(data)
    } catch (error) {
      console.error('Failed to load drivers:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      available: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      assigned: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      on_leave: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      inactive: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
    }
    const labels: Record<string, string> = {
      available: 'Sẵn sàng',
      assigned: 'Đã phân công',
      on_leave: 'Nghỉ phép',
      inactive: 'Không hoạt động',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  return (
    <>
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">Quản lý tài xế</h1>
            <p className="text-gray-300 mt-1">Danh sách tài xế và phân công xe</p>
          </div>
          <button
            onClick={() => router.push('/manager/drivers/create')}
            className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Thêm tài xế
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <label className="text-sm font-semibold text-black dark:text-white">Lọc:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white"
            >
              <option value="">Tất cả</option>
              <option value="available">Sẵn sàng</option>
              <option value="assigned">Đã phân công</option>
              <option value="on_leave">Nghỉ phép</option>
              <option value="inactive">Không hoạt động</option>
            </select>
          </div>
        </div>

        {/* Drivers Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
          </div>
        ) : drivers.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-12 text-center">
            <svg className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <p className="text-gray-500 dark:text-gray-400 text-lg">Không có tài xế nào</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {drivers.map((driver) => (
              <div
                key={driver.id}
                className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => router.push(`/manager/drivers/${driver.id}`)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-black dark:text-white">{driver.full_name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{driver.phone}</p>
                    </div>
                  </div>
                  {getStatusBadge(driver.status)}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/50 rounded-lg">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Bằng lái</span>
                    <span className="text-sm font-semibold text-black dark:text-white">
                      {driver.license_type} - {driver.license_number}
                    </span>
                  </div>

                  {driver.vehicle_id && (
                    <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Xe phân công</span>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-black dark:text-white">{driver.license_plate}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{driver.vehicle_role}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
