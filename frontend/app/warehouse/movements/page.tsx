'use client'

import { useEffect, useState } from 'react'
import api from '@/lib/api'

interface StockMovement {
  id: string
  product_id: string
  product_name: string
  product_sku: string
  warehouse_id: string
  warehouse_name: string
  movement_type: string
  quantity: number
  reason: string
  reference_type: string
  reference_id: string
  created_by: string
  created_at: string
}

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    warehouse_id: '',
    product_id: '',
    movement_type: '',
    start_date: '',
    end_date: '',
  })

  useEffect(() => {
    loadMovements()
  }, [filters])

  const loadMovements = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      
      if (filters.warehouse_id) params.append('warehouse_id', filters.warehouse_id)
      if (filters.product_id) params.append('product_id', filters.product_id)
      if (filters.movement_type) params.append('movement_type', filters.movement_type)
      if (filters.start_date) params.append('start_date', filters.start_date)
      if (filters.end_date) params.append('end_date', filters.end_date)
      
      const response = await api.get(`/inventory/movements?${params.toString()}`)
      setMovements(response.data || [])
    } catch (error) {
      console.error('Failed to load stock movements:', error)
      setMovements([])
    } finally {
      setLoading(false)
    }
  }

  const getMovementTypeColor = (type: string) => {
    switch (type) {
      case 'in':
      case 'inbound':
        return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
      case 'out':
      case 'outbound':
        return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
      case 'adjustment':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
      case 'transfer':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
      default:
        return 'bg-gray-100 dark:bg-gray-900/30 text-gray-700 dark:text-gray-400'
    }
  }

  const getMovementTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      in: 'Nhập kho',
      inbound: 'Nhập kho',
      out: 'Xuất kho',
      outbound: 'Xuất kho',
      adjustment: 'Điều chỉnh',
      transfer: 'Chuyển kho',
    }
    return labels[type] || type
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-black dark:text-white">Stock Movements</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Lịch sử xuất nhập kho và di chuyển hàng hóa
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Bộ lọc</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Loại di chuyển
            </label>
            <select
              value={filters.movement_type}
              onChange={(e) => setFilters({ ...filters, movement_type: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            >
              <option value="">Tất cả</option>
              <option value="in">Nhập kho</option>
              <option value="out">Xuất kho</option>
              <option value="adjustment">Điều chỉnh</option>
              <option value="transfer">Chuyển kho</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Từ ngày
            </label>
            <input
              type="date"
              value={filters.start_date}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Đến ngày
            </label>
            <input
              type="date"
              value={filters.end_date}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 flex gap-3">
          <button
            onClick={loadMovements}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Áp dụng
          </button>
          <button
            onClick={() => {
              setFilters({
                warehouse_id: '',
                product_id: '',
                movement_type: '',
                start_date: '',
                end_date: '',
              })
            }}
            className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors text-black dark:text-white"
          >
            Xóa bộ lọc
          </button>
        </div>
      </div>

      {/* Movements Table */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black dark:border-white"></div>
          </div>
        ) : movements.length === 0 ? (
          <div className="text-center py-12">
            <svg className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            <p className="text-gray-500 dark:text-gray-400">Không có di chuyển nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-white/5">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 dark:text-gray-400">Thời gian</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 dark:text-gray-400">Sản phẩm</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 dark:text-gray-400">SKU</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 dark:text-gray-400">Kho</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 dark:text-gray-400">Loại</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-600 dark:text-gray-400">Số lượng</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 dark:text-gray-400">Lý do</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 dark:text-gray-400">Người thực hiện</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id} className="border-b border-gray-100 dark:border-white/5 hover:bg-gray-50 dark:hover:bg-white/5">
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                      {new Date(movement.created_at).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-black dark:text-white">{movement.product_name}</p>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{movement.product_sku}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{movement.warehouse_name}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getMovementTypeColor(movement.movement_type)}`}>
                        {getMovementTypeLabel(movement.movement_type)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={`font-semibold ${
                        movement.movement_type === 'out' || movement.movement_type === 'outbound'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-green-600 dark:text-green-400'
                      }`}>
                        {movement.movement_type === 'out' || movement.movement_type === 'outbound' ? '-' : '+'}{movement.quantity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{movement.reason || '-'}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{movement.created_by || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Summary Stats */}
      {movements.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-green-800 dark:text-green-200">Tổng nhập kho</p>
                <p className="text-2xl font-bold text-green-900 dark:text-green-100">
                  {movements.filter(m => m.movement_type === 'in' || m.movement_type === 'inbound').reduce((sum, m) => sum + m.quantity, 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-red-800 dark:text-red-200">Tổng xuất kho</p>
                <p className="text-2xl font-bold text-red-900 dark:text-red-100">
                  {movements.filter(m => m.movement_type === 'out' || m.movement_type === 'outbound').reduce((sum, m) => sum + m.quantity, 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-blue-800 dark:text-blue-200">Tổng di chuyển</p>
                <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{movements.length}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
