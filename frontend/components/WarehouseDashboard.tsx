'use client'

import { useEffect, useState } from 'react'
import { Package, TrendingDown, TrendingUp, AlertTriangle, Activity } from 'lucide-react'
import { getWarehouseStats } from '@/lib/api'

interface WarehouseStats {
  total_products: number
  total_quantity: number
  low_stock_count: number
  out_of_stock_count: number
  reserved_quantity: number
  available_quantity: number
  recent_movements: number
}

interface WarehouseDashboardProps {
  warehouseId: string
}

export default function WarehouseDashboard({ warehouseId }: WarehouseDashboardProps) {
  const [stats, setStats] = useState<WarehouseStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
    // Refresh every 30 seconds
    const interval = setInterval(loadStats, 30000)
    return () => clearInterval(interval)
  }, [warehouseId])

  const loadStats = async () => {
    try {
      const data = await getWarehouseStats(warehouseId)
      setStats(data)
    } catch (error) {
      console.error('Failed to load warehouse stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 animate-pulse">
            <div className="h-12 bg-gray-200 dark:bg-gray-800 rounded"></div>
          </div>
        ))}
      </div>
    )
  }

  if (!stats) return null

  const utilizationPercent = stats.total_quantity > 0 
    ? ((stats.reserved_quantity / stats.total_quantity) * 100).toFixed(1)
    : '0'

  return (
    <div className="space-y-6">
      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Products */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Package className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Tổng sản phẩm</p>
              <p className="text-2xl font-bold text-black dark:text-white">{stats.total_products}</p>
            </div>
          </div>
        </div>

        {/* Available Quantity */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Tồn kho khả dụng</p>
              <p className="text-2xl font-bold text-black dark:text-white">{stats.available_quantity.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Reserved Quantity */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
              <Activity className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Đã đặt trước</p>
              <p className="text-2xl font-bold text-black dark:text-white">{stats.reserved_quantity.toLocaleString()}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{utilizationPercent}% đang sử dụng</p>
            </div>
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Cảnh báo tồn kho</p>
              <p className="text-2xl font-bold text-black dark:text-white">{stats.low_stock_count}</p>
              {stats.out_of_stock_count > 0 && (
                <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                  {stats.out_of_stock_count} hết hàng
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Utilization Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-black dark:text-white">Tỷ lệ sử dụng kho</h3>
          <span className="text-sm text-gray-500 dark:text-gray-400">{utilizationPercent}%</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-3 overflow-hidden">
          <div 
            className="bg-gradient-to-r from-blue-500 to-blue-600 h-full rounded-full transition-all duration-500"
            style={{ width: `${utilizationPercent}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-gray-500 dark:text-gray-400">
          <span>Khả dụng: {stats.available_quantity.toLocaleString()}</span>
          <span>Đã đặt: {stats.reserved_quantity.toLocaleString()}</span>
          <span>Tổng: {stats.total_quantity.toLocaleString()}</span>
        </div>
      </div>

      {/* Recent Activity */}
      {stats.recent_movements > 0 && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <TrendingDown className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            <p className="text-sm text-gray-700 dark:text-gray-300">
              <span className="font-semibold">{stats.recent_movements}</span> giao dịch trong 24h qua
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
