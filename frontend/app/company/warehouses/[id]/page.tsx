'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getWarehouse } from '@/lib/api'
import Link from 'next/link'

export default function WarehouseDetailPage() {
  const params = useParams()
  const router = useRouter()
  const warehouseId = params.id as string
  
  const [warehouse, setWarehouse] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    loadWarehouse()
  }, [warehouseId])

  const loadWarehouse = async () => {
    try {
      const data = await getWarehouse(warehouseId)
      setWarehouse(data)
    } catch (err) {
      console.error('Failed to load warehouse:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  if (!warehouse) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-white text-xl">Không tìm thấy kho</p>
          <button
            onClick={() => router.push('/manager/warehouses')}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Quay lại
          </button>
        </div>
      </div>
    )
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      active: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      inactive: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-400',
      maintenance: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
    }
    const labels: Record<string, string> = {
      active: 'Hoạt động',
      inactive: 'Không hoạt động',
      maintenance: 'Bảo trì',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">{warehouse.name}</h1>
            <p className="text-gray-400 mt-1">{warehouse.code}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push(`/manager/warehouses/${warehouseId}/edit`)}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-white font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Chỉnh sửa
          </button>
          {getStatusBadge(warehouse.status)}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-700">
        <nav className="flex gap-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-4 px-1 border-b-2 font-medium transition-colors ${
              activeTab === 'overview'
                ? 'border-blue-500 text-blue-500'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Tổng quan
          </button>
          <Link
            href={`/manager/warehouses/${warehouseId}/zones`}
            className="pb-4 px-1 border-b-2 border-transparent text-gray-400 hover:text-white font-medium transition-colors"
          >
            Khu vực kho
          </Link>
          <Link
            href={`/manager/warehouses/${warehouseId}/inventory`}
            className="pb-4 px-1 border-b-2 border-transparent text-gray-400 hover:text-white font-medium transition-colors"
          >
            Tồn kho
          </Link>
          <Link
            href={`/manager/warehouses/${warehouseId}/movements`}
            className="pb-4 px-1 border-b-2 border-transparent text-gray-400 hover:text-white font-medium transition-colors"
          >
            Lịch sử xuất/nhập
          </Link>
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Info Card */}
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700/50 shadow-xl">
            <h2 className="text-lg font-bold text-white mb-6">Thông tin kho</h2>
            <div className="space-y-5">
              <div>
                <p className="text-xs text-gray-400 mb-1.5 uppercase tracking-wide">Mã kho</p>
                <p className="text-white font-semibold text-lg">{warehouse.code}</p>
              </div>
              
              <div className="border-t border-gray-700/50 pt-5">
                <p className="text-xs text-gray-400 mb-1.5 uppercase tracking-wide">Địa chỉ</p>
                <p className="text-white leading-relaxed">{warehouse.address}</p>
              </div>

              {warehouse.contact_person && (
                <div className="border-t border-gray-700/50 pt-5">
                  <p className="text-xs text-gray-400 mb-1.5 uppercase tracking-wide">Người liên hệ</p>
                  <p className="text-white font-semibold">{warehouse.contact_person}</p>
                  {warehouse.contact_phone && (
                    <p className="text-gray-400 text-sm mt-1.5 font-mono">{warehouse.contact_phone}</p>
                  )}
                </div>
              )}

              {warehouse.total_capacity && (
                <div className="border-t border-gray-700/50 pt-5">
                  <p className="text-xs text-gray-400 mb-1.5 uppercase tracking-wide">Dung lượng</p>
                  <p className="text-white font-semibold text-lg">
                    {warehouse.total_capacity.toFixed(0)} m³
                  </p>
                  {warehouse.capacity_unit && (
                    <p className="text-gray-400 text-xs mt-1">Đơn vị: {warehouse.capacity_unit}</p>
                  )}
                </div>
              )}

              {warehouse.latitude && warehouse.longitude && (
                <div className="border-t border-gray-700/50 pt-5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Tọa độ</p>
                    <a
                      href={`https://www.google.com/maps?q=${warehouse.latitude},${warehouse.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg font-medium transition-colors flex items-center gap-1.5"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      Xem trên Google Maps
                    </a>
                  </div>
                  <p className="text-white text-sm font-mono">
                    {warehouse.latitude.toFixed(6)}, {warehouse.longitude.toFixed(6)}
                  </p>
                </div>
              )}

              {warehouse.created_at && (
                <div className="border-t border-gray-700/50 pt-5">
                  <p className="text-xs text-gray-400 mb-1.5 uppercase tracking-wide">Ngày tạo</p>
                  <p className="text-white text-sm">
                    {new Date(warehouse.created_at).toLocaleDateString('vi-VN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700/50 shadow-xl">
            <h2 className="text-lg font-bold text-white mb-6">Thao tác nhanh</h2>
            <div className="space-y-3">
              <Link
                href={`/manager/warehouses/${warehouseId}/zones`}
                className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-white font-semibold">Quản lý khu vực kho</p>
                    <p className="text-xs text-gray-400 mt-0.5">Phân chia và quản lý các khu vực trong kho</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-white group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>

              <Link
                href={`/manager/warehouses/${warehouseId}/inventory`}
                className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-white font-semibold">Quản lý tồn kho</p>
                    <p className="text-xs text-gray-400 mt-0.5">Xem và quản lý hàng hóa trong kho</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-white group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>

              <Link
                href={`/manager/warehouses/${warehouseId}/inventory/add`}
                className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center shadow-lg">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-white font-semibold">Thêm sản phẩm</p>
                    <p className="text-xs text-gray-400 mt-0.5">Thêm sản phẩm mới vào kho</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-white group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>

              <Link
                href={`/manager/warehouses/${warehouseId}/inventory/adjust`}
                className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg flex items-center justify-center shadow-lg">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-white font-semibold">Điều chỉnh tồn kho</p>
                    <p className="text-xs text-gray-400 mt-0.5">Nhập/xuất kho thủ công</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-white group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>

              <Link
                href={`/manager/warehouses/${warehouseId}/movements`}
                className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-white font-semibold">Lịch sử xuất/nhập</p>
                    <p className="text-xs text-gray-400 mt-0.5">Xem các giao dịch kho</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-white group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
