'use client'

import { useEffect, useState } from 'react'
import AuthGuard from '@/components/AuthGuard'
import ManagerSidebarLayout from '@/components/ManagerSidebarLayout'
import { getTrips } from '@/lib/api'

export default function ManagerReportsPage() {
  const [trips, setTrips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTrips()
  }, [])

  const loadTrips = async () => {
    try {
      const data = await getTrips()
      setTrips(data)
    } catch (error) {
      console.error('Failed to load trips:', error)
    } finally {
      setLoading(false)
    }
  }

  // Calculate statistics
  const stats = {
    total: trips.length,
    completed: trips.filter((t) => t.status === 'completed').length,
    inProgress: trips.filter((t) => t.status === 'in_progress').length,
    cancelled: trips.filter((t) => t.status === 'cancelled').length,
    completionRate: trips.length > 0
      ? ((trips.filter((t) => t.status === 'completed').length / trips.length) * 100).toFixed(1)
      : '0',
  }

  if (loading) {
    return (
      <AuthGuard requiredRole="manager">
        <ManagerSidebarLayout>
          <p>Đang tải...</p>
        </ManagerSidebarLayout>
      </AuthGuard>
    )
  }

  return (
        <div className="space-y-6">
          <h1 className="text-3xl font-bold text-gray-900">Báo cáo tổng hợp</h1>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Tổng số chuyến</p>
                  <p className="text-2xl font-bold mt-2">{stats.total}</p>
                </div>
                <div className="text-3xl">🚚</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Đã hoàn thành</p>
                  <p className="text-2xl font-bold mt-2">{stats.completed}</p>
                </div>
                <div className="text-3xl">✅</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Đang thực hiện</p>
                  <p className="text-2xl font-bold mt-2">{stats.inProgress}</p>
                </div>
                <div className="text-3xl">🔄</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Tỷ lệ hoàn thành</p>
                  <p className="text-2xl font-bold mt-2">{stats.completionRate}%</p>
                </div>
                <div className="text-3xl">📊</div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-bold mb-4">Thống kê theo trạng thái</h2>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span>Hoàn thành</span>
                <span className="font-semibold">{stats.completed}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Đang thực hiện</span>
                <span className="font-semibold">{stats.inProgress}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Đã hủy</span>
                <span className="font-semibold">{stats.cancelled}</span>
              </div>
            </div>
          </div>
        </div>
  )
}

