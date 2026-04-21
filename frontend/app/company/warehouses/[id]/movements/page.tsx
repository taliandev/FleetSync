'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getWarehouse, getStockMovements } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'
import Link from 'next/link'

interface StockMovement {
  id: string
  warehouse_id: string
  product_id: string
  movement_type: 'in' | 'out' | 'adjustment' | 'count'
  quantity: number
  from_warehouse_id?: string
  to_warehouse_id?: string
  trip_id?: string
  reference_number?: string
  reason?: string
  notes?: string
  unit_cost?: number
  total_cost?: number
  created_by?: string
  created_at: string
  product_name?: string
  product_code?: string
  product_unit?: string
  warehouse_name?: string
  created_by_name?: string
}

export default function StockMovementsPage() {
  const params = useParams()
  const router = useRouter()
  const warehouseId = params.id as string
  const { toasts, removeToast, error } = useToast()
  
  const [warehouse, setWarehouse] = useState<any>(null)
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filters
  const [filterType, setFilterType] = useState('')
  const [filterProduct, setFilterProduct] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    loadData()
  }, [warehouseId, filterType, filterProduct, startDate, endDate])

  const loadData = async () => {
    try {
      setLoading(true)
      const [warehouseData, movementsData] = await Promise.all([
        getWarehouse(warehouseId),
        getStockMovements({
          warehouse_id: warehouseId,
          movement_type: filterType || undefined,
          product_id: filterProduct || undefined,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
        })
      ])
      setWarehouse(warehouseData)
      setMovements(movementsData)
    } catch (err) {
      error('Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  const getMovementTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      in: 'Nhập kho',
      out: 'Xuất kho',
      adjustment: 'Điều chỉnh',
      count: 'Kiểm kê',
    }
    return labels[type] || type
  }

  const getMovementTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      in: 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/30',
      out: 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/30',
      adjustment: 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/30',
      count: 'text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/30',
    }
    return colors[type] || 'text-gray-600 bg-gray-100'
  }

  const getMovementIcon = (type: string) => {
    switch (type) {
      case 'in':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
          </svg>
        )
      case 'out':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
          </svg>
        )
      case 'adjustment':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        )
      default:
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        )
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const exportToCSV = () => {
    const headers = ['Thời gian', 'Loại', 'Sản phẩm', 'Số lượng', 'Lý do', 'Người thực hiện']
    const rows = movements.map(m => [
      formatDate(m.created_at),
      getMovementTypeLabel(m.movement_type),
      `${m.product_name} (${m.product_code})`,
      `${m.movement_type === 'out' ? '-' : '+'}${m.quantity} ${m.product_unit}`,
      m.reason || '-',
      m.created_by_name || '-',
    ])
    
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `stock-movements-${warehouseId}-${Date.now()}.csv`
    link.click()
  }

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

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
        <Link href="/manager/warehouses" className="hover:text-white">
          Kho
        </Link>
        <span>/</span>
        <Link href={`/manager/warehouses/${warehouseId}`} className="hover:text-white">
          {warehouse?.name || 'Chi tiết'}
        </Link>
        <span>/</span>
        <span className="text-white">Lịch sử xuất/nhập</span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">
            Lịch sử xuất/nhập kho
          </h1>
          <p className="text-gray-400">{warehouse?.name}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
          >
            Quay lại
          </button>
          <button
            onClick={exportToCSV}
            disabled={movements.length === 0}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Xuất CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Loại giao dịch
            </label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tất cả</option>
              <option value="in">Nhập kho</option>
              <option value="out">Xuất kho</option>
              <option value="adjustment">Điều chỉnh</option>
              <option value="count">Kiểm kê</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Từ ngày
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Đến ngày
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setFilterType('')
                setFilterProduct('')
                setStartDate('')
                setEndDate('')
              }}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Xóa bộ lọc
            </button>
          </div>
        </div>
      </div>

      {/* Movements List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
            <p className="mt-4 text-gray-400">Đang tải...</p>
          </div>
        </div>
      ) : movements.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-12 text-center border border-gray-700">
          <svg className="w-16 h-16 mx-auto text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-gray-400 text-lg">Chưa có giao dịch nào</p>
        </div>
      ) : (
        <div className="space-y-3">
          {movements.map((movement) => (
            <div
              key={movement.id}
              className="bg-gray-800 rounded-lg p-4 border border-gray-700 hover:border-gray-600 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4 flex-1">
                  {/* Icon & Type */}
                  <div className={`p-3 rounded-lg ${getMovementTypeColor(movement.movement_type)}`}>
                    {getMovementIcon(movement.movement_type)}
                  </div>

                  {/* Details */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getMovementTypeColor(movement.movement_type)}`}>
                        {getMovementTypeLabel(movement.movement_type)}
                      </span>
                      <span className="text-sm text-gray-400">
                        {formatDate(movement.created_at)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-2">
                      <div>
                        <p className="text-sm text-gray-400">Sản phẩm</p>
                        <p className="text-white font-medium">
                          {movement.product_name}
                          <span className="text-gray-400 text-sm ml-2">({movement.product_code})</span>
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-gray-400">Số lượng</p>
                        <p className={`font-bold text-lg ${movement.movement_type === 'out' ? 'text-red-400' : 'text-green-400'}`}>
                          {movement.movement_type === 'out' ? '-' : '+'}
                          {movement.quantity} {movement.product_unit}
                        </p>
                      </div>
                    </div>

                    {movement.reason && (
                      <div className="mb-2">
                        <p className="text-sm text-gray-400">Lý do</p>
                        <p className="text-white">{movement.reason}</p>
                      </div>
                    )}

                    {movement.notes && (
                      <div className="mb-2">
                        <p className="text-sm text-gray-400">Ghi chú</p>
                        <p className="text-gray-300 text-sm">{movement.notes}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      {movement.created_by_name && (
                        <span>👤 {movement.created_by_name}</span>
                      )}
                      {movement.reference_number && (
                        <span>📋 {movement.reference_number}</span>
                      )}
                      {movement.trip_id && (
                        <Link
                          href={`/manager/trips/${movement.trip_id}`}
                          className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                          Xem chuyến đi
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {/* Cost (if available) */}
                {movement.total_cost && (
                  <div className="text-right">
                    <p className="text-sm text-gray-400">Giá trị</p>
                    <p className="text-white font-semibold">
                      {movement.total_cost.toLocaleString('vi-VN')} ₫
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {movements.length > 0 && (
        <div className="mt-6 text-center text-sm text-gray-400">
          Hiển thị {movements.length} giao dịch
        </div>
      )}
    </div>
  )
}
