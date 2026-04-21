'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getWarehouse, getWarehouseInventory } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

interface InventoryItem {
  id: string
  product_id: string
  quantity: number
  reserved_quantity: number
  available_quantity: number
  location?: string
  product?: {
    name: string
    code: string
    unit: string
    min_stock_level: number
    max_stock_level?: number
    category?: string
  }
}

export default function WarehouseInventoryPage() {
  const params = useParams()
  const router = useRouter()
  const warehouseId = params.id as string
  const { toasts, removeToast, error } = useToast()
  
  const [warehouse, setWarehouse] = useState<any>(null)
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterStatus, setFilterStatus] = useState('all') // all, low, normal, high

  useEffect(() => {
    loadData()
  }, [warehouseId])

  const loadData = async () => {
    try {
      setLoading(true)
      const [warehouseData, inventoryData] = await Promise.all([
        getWarehouse(warehouseId),
        getWarehouseInventory(warehouseId)
      ])
      setWarehouse(warehouseData)
      setInventory(inventoryData)
    } catch (err) {
      error('Không thể tải dữ liệu kho')
    } finally {
      setLoading(false)
    }
  }

  const getStockStatus = (item: InventoryItem) => {
    if (!item.product) return 'normal'
    const { available_quantity } = item
    const { min_stock_level, max_stock_level } = item.product
    
    if (available_quantity < min_stock_level) return 'low'
    if (max_stock_level && available_quantity > max_stock_level) return 'high'
    return 'normal'
  }

  const getStockStatusColor = (status: string) => {
    switch (status) {
      case 'low': return 'text-red-400'
      case 'high': return 'text-yellow-400'
      default: return 'text-green-400'
    }
  }

  const getStockStatusBg = (status: string) => {
    switch (status) {
      case 'low': return 'bg-red-500/10 border-red-500/20'
      case 'high': return 'bg-yellow-500/10 border-yellow-500/20'
      default: return 'bg-green-500/10 border-green-500/20'
    }
  }

  const getStockStatusLabel = (status: string) => {
    switch (status) {
      case 'low': return 'Thấp'
      case 'high': return 'Cao'
      default: return 'Bình thường'
    }
  }

  const filteredInventory = inventory.filter(item => {
    const matchesSearch = !searchTerm || 
      item.product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.product?.code.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesCategory = !filterCategory || item.product?.category === filterCategory
    
    const status = getStockStatus(item)
    const matchesStatus = filterStatus === 'all' || status === filterStatus
    
    return matchesSearch && matchesCategory && matchesStatus
  })

  const categories = Array.from(new Set(inventory.map(item => item.product?.category).filter(Boolean)))

  const totalItems = inventory.length
  const lowStockItems = inventory.filter(item => getStockStatus(item) === 'low').length
  const totalValue = inventory.reduce((sum, item) => sum + item.quantity, 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-400">Đang tải...</p>
        </div>
      </div>
    )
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

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
          <button onClick={() => router.push('/manager/warehouses')} className="hover:text-white">
            Kho
          </button>
          <span>/</span>
          <span className="text-white">{warehouse?.name || 'Chi tiết'}</span>
          <span>/</span>
          <span className="text-white">Tồn kho</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">
              Tồn kho - {warehouse?.name}
            </h1>
            <p className="text-gray-400">{warehouse?.address}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => router.push(`/manager/warehouses/${warehouseId}/inventory/add`)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Thêm sản phẩm
            </button>
            <button
              onClick={() => router.push(`/manager/warehouses/${warehouseId}/inventory/adjust`)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Điều chỉnh
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Tổng mặt hàng</p>
              <p className="text-2xl font-bold text-white mt-1">{totalItems}</p>
            </div>
            <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Cảnh báo tồn thấp</p>
              <p className="text-2xl font-bold text-red-400 mt-1">{lowStockItems}</p>
            </div>
            <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Tổng số lượng</p>
              <p className="text-2xl font-bold text-white mt-1">{totalValue.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Tìm kiếm
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tên hoặc mã sản phẩm..."
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Danh mục
            </label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Trạng thái tồn kho
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tất cả</option>
              <option value="low">Tồn thấp</option>
              <option value="normal">Bình thường</option>
              <option value="high">Tồn cao</option>
            </select>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Sản phẩm
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Mã SP
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Danh mục
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Tồn kho
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Đã đặt
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Khả dụng
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Trạng thái
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Vị trí
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                    Không tìm thấy sản phẩm nào
                  </td>
                </tr>
              ) : (
                filteredInventory.map((item) => {
                  const status = getStockStatus(item)
                  return (
                    <tr key={item.id} className="hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3 text-sm text-white font-medium">
                        {item.product?.name || 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-300">
                        {item.product?.code || 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-300">
                        {item.product?.category || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-white text-right font-medium">
                        {item.quantity.toLocaleString()} {item.product?.unit}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-400 text-right">
                        {item.reserved_quantity.toLocaleString()} {item.product?.unit}
                      </td>
                      <td className="px-4 py-3 text-sm text-white text-right font-medium">
                        {item.available_quantity.toLocaleString()} {item.product?.unit}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStockStatusBg(status)}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${getStockStatusColor(status).replace('text-', 'bg-')}`}></span>
                          <span className={getStockStatusColor(status)}>{getStockStatusLabel(status)}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-300">
                        {item.location || '-'}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary */}
      <div className="mt-4 text-sm text-gray-400 text-center">
        Hiển thị {filteredInventory.length} / {totalItems} sản phẩm
      </div>
    </div>
  )
}