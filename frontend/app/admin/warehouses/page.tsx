'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getWarehouses } from '@/lib/api'

export default function AdminWarehousesPage() {
  const router = useRouter()
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadWarehouses()
  }, [])

  const loadWarehouses = async () => {
    try {
      const data = await getWarehouses()
      setWarehouses(data)
    } catch (error) {
      console.error('Failed to load warehouses:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      active: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      inactive: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-400',
    }
    const labels: Record<string, string> = {
      active: 'Hoạt động',
      inactive: 'Ngừng hoạt động',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white">Quản lý Kho</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Xem và quản lý thông tin kho hàng - Sử dụng trang Manager để thêm/sửa/xóa
          </p>
        </div>
        <button
          onClick={() => router.push('/manager/warehouses')}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
          Đi tới Manager Warehouses
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Tổng số kho</div>
          <div className="text-2xl font-bold text-black dark:text-white">{warehouses.length}</div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Đang hoạt động</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
            {warehouses.filter(w => w.status === 'active').length}
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Ngừng hoạt động</div>
          <div className="text-2xl font-bold text-gray-600 dark:text-gray-400">
            {warehouses.filter(w => w.status === 'inactive').length}
          </div>
        </div>
      </div>

      {/* Warehouses Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      ) : warehouses.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-12 text-center">
          <svg className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400 text-lg">Chưa có kho nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {warehouses.map((warehouse) => (
            <div
              key={warehouse.id}
              onClick={() => router.push(`/manager/warehouses/${warehouse.id}`)}
              className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 hover:shadow-lg dark:hover:border-white/20 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-black dark:text-white mb-1">
                    {warehouse.name}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {warehouse.warehouse_code}
                  </p>
                </div>
                {getStatusBadge(warehouse.status)}
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {warehouse.address}
                  </span>
                </div>

                {warehouse.manager_name && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {warehouse.manager_name}
                    </span>
                  </div>
                )}

                {warehouse.phone && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {warehouse.phone}
                    </span>
                  </div>
                )}

                {warehouse.warehouse_type && (
                  <div className="pt-3 border-t border-gray-200 dark:border-white/10">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      Loại: {warehouse.warehouse_type}
                    </span>
                    {warehouse.capacity && (
                      <span className="text-xs text-gray-500 dark:text-gray-400 ml-3">
                        Sức chứa: {warehouse.capacity} m³
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
