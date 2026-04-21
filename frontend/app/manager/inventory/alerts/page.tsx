'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getLowStockItems } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'
import Link from 'next/link'

interface LowStockItem {
  id: string
  warehouse_id: string
  product_id: string
  quantity: number
  reserved_quantity: number
  available_quantity: number
  min_stock_level: number
  max_stock_level?: number
  location?: string
  product: {
    id: string
    name: string
    code: string
    unit: string
    category?: string
  }
  warehouse: {
    id: string
    name: string
    code: string
  }
}

export default function LowStockAlertsPage() {
  const router = useRouter()
  const { toasts, removeToast, error } = useToast()
  
  const [items, setItems] = useState<LowStockItem[]>([])
  const [loading, setLoading] = useState(true)
  const [groupBy, setGroupBy] = useState<'warehouse' | 'product'>('warehouse')

  useEffect(() => {
    loadData()
    // Auto refresh every 30 seconds
    const interval = setInterval(loadData, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadData = async () => {
    try {
      const data = await getLowStockItems()
      setItems(data)
    } catch (err) {
      error('Không thể tải dữ liệu cảnh báo')
    } finally {
      setLoading(false)
    }
  }

  const getStockLevel = (item: LowStockItem) => {
    const percentage = (item.available_quantity / item.min_stock_level) * 100
    if (percentage === 0) return 'out'
    if (percentage < 50) return 'critical'
    if (percentage < 100) return 'low'
    return 'normal'
  }

  const getStockLevelColor = (level: string) => {
    switch (level) {
      case 'out':
        return 'bg-red-500'
      case 'critical':
        return 'bg-orange-500'
      case 'low':
        return 'bg-yellow-500'
      default:
        return 'bg-green-500'
    }
  }

  const getStockLevelLabel = (level: string) => {
    switch (level) {
      case 'out':
        return 'Hết hàng'
      case 'critical':
        return 'Rất thấp'
      case 'low':
        return 'Thấp'
      default:
        return 'Bình thường'
    }
  }

  const groupedItems = groupBy === 'warehouse'
    ? items.reduce((acc, item) => {
        const key = item.warehouse.id
        if (!acc[key]) {
          acc[key] = {
            warehouse: item.warehouse,
            items: []
          }
        }
        acc[key].items.push(item)
        return acc
      }, {} as Record<string, { warehouse: any, items: LowStockItem[] }>)
    : items.reduce((acc, item) => {
        const key = item.product.id
        if (!acc[key]) {
          acc[key] = {
            product: item.product,
            items: []
          }
        }
        acc[key].items.push(item)
        return acc
      }, {} as Record<string, { product: any, items: LowStockItem[] }>)

  const criticalCount = items.filter(item => getStockLevel(item) === 'critical' || getStockLevel(item) === 'out').length
  const lowCount = items.filter(item => getStockLevel(item) === 'low').length

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Toast Notifications */}
      <div className="fixed top-4 right-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">
            Cảnh báo tồn kho thấp
          </h1>
          <p className="text-gray-400">Theo dõi sản phẩm cần nhập hàng</p>
        </div>
        <button
          onClick={() => router.back()}
          className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
        >
          Quay lại
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Tổng cảnh báo</p>
              <p className="text-2xl font-bold text-white mt-1">{items.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-4 border border-red-500/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Cần xử lý gấp</p>
              <p className="text-2xl font-bold text-red-400 mt-1">{criticalCount}</p>
            </div>
            <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-4 border border-yellow-500/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Cần theo dõi</p>
              <p className="text-2xl font-bold text-yellow-400 mt-1">{lowCount}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Group By Toggle */}
      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 mb-6">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-gray-300">Nhóm theo:</span>
          <div className="flex gap-2">
            <button
              onClick={() => setGroupBy('warehouse')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                groupBy === 'warehouse'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Kho
            </button>
            <button
              onClick={() => setGroupBy('product')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                groupBy === 'product'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Sản phẩm
            </button>
          </div>
        </div>
      </div>

      {/* Alerts List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
            <p className="mt-4 text-gray-400">Đang tải...</p>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-12 text-center border border-gray-700">
          <svg className="w-16 h-16 mx-auto text-green-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-400 text-lg">Tất cả sản phẩm đều đủ tồn kho</p>
          <p className="text-gray-500 text-sm mt-2">Không có cảnh báo nào</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedItems).map(([key, group]) => (
            <div key={key} className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
              {/* Group Header */}
              <div className="bg-gray-700/50 px-6 py-4 border-b border-gray-700">
                <h3 className="text-lg font-semibold text-white">
                  {groupBy === 'warehouse' 
                    ? `🏢 ${(group as any).warehouse.name} (${(group as any).warehouse.code})`
                    : `📦 ${(group as any).product.name} (${(group as any).product.code})`
                  }
                </h3>
                <p className="text-sm text-gray-400 mt-1">
                  {(group as any).items.length} cảnh báo
                </p>
              </div>

              {/* Items */}
              <div className="divide-y divide-gray-700">
                {(group as any).items.map((item: LowStockItem) => {
                  const level = getStockLevel(item)
                  return (
                    <div key={item.id} className="p-6 hover:bg-gray-700/30 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <div className={`w-3 h-3 rounded-full ${getStockLevelColor(level)} animate-pulse`}></div>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              level === 'out' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                              level === 'critical' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                              'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                            }`}>
                              {getStockLevelLabel(level)}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                            {groupBy === 'warehouse' ? (
                              <div>
                                <p className="text-sm text-gray-400">Sản phẩm</p>
                                <p className="text-white font-medium">
                                  {item.product.name}
                                  <span className="text-gray-400 text-sm ml-2">({item.product.code})</span>
                                </p>
                              </div>
                            ) : (
                              <div>
                                <p className="text-sm text-gray-400">Kho</p>
                                <p className="text-white font-medium">
                                  {item.warehouse.name}
                                  <span className="text-gray-400 text-sm ml-2">({item.warehouse.code})</span>
                                </p>
                              </div>
                            )}

                            <div>
                              <p className="text-sm text-gray-400">Tồn kho khả dụng</p>
                              <p className="text-2xl font-bold text-white">
                                {item.available_quantity} <span className="text-sm text-gray-400">{item.product.unit}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-6 text-sm">
                            <div>
                              <span className="text-gray-400">Tồn tối thiểu:</span>
                              <span className="text-white ml-2 font-medium">{item.min_stock_level} {item.product.unit}</span>
                            </div>
                            <div>
                              <span className="text-gray-400">Đã đặt trước:</span>
                              <span className="text-yellow-400 ml-2 font-medium">{item.reserved_quantity} {item.product.unit}</span>
                            </div>
                            {item.location && (
                              <div>
                                <span className="text-gray-400">Vị trí:</span>
                                <span className="text-white ml-2">{item.location}</span>
                              </div>
                            )}
                          </div>

                          {/* Progress Bar */}
                          <div className="mt-4">
                            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                              <span>Mức tồn kho</span>
                              <span>{((item.available_quantity / item.min_stock_level) * 100).toFixed(0)}%</span>
                            </div>
                            <div className="w-full bg-gray-700 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full transition-all ${getStockLevelColor(level)}`}
                                style={{ width: `${Math.min((item.available_quantity / item.min_stock_level) * 100, 100)}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="ml-6 flex flex-col gap-2">
                          <Link
                            href={`/manager/warehouses/${item.warehouse_id}/inventory`}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium text-center"
                          >
                            Xem kho
                          </Link>
                          <Link
                            href={`/manager/warehouses/${item.warehouse_id}/inventory/adjust`}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium text-center"
                          >
                            Nhập hàng
                          </Link>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
