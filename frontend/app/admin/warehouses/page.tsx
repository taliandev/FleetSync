'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getWarehouses } from '@/lib/api'
import {
  Warehouse,
  MapPin,
  User,
  Phone,
  Package,
  TrendingUp,
  ExternalLink,
  Search,
  Filter,
  Building2,
  CheckCircle2,
  XCircle,
  BarChart3,
  Box,
} from 'lucide-react'

export default function AdminWarehousesPage() {
  const router = useRouter()
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')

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

  const filteredWarehouses = warehouses.filter((warehouse) => {
    const matchesSearch =
      warehouse.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      warehouse.warehouse_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      warehouse.address.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesFilter =
      filterStatus === 'all' || warehouse.status === filterStatus

    return matchesSearch && matchesFilter
  })

  const getStatusBadge = (status: string) => {
    if (status === 'active') {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-full">
          <CheckCircle2 className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
          <span className="text-xs font-semibold text-green-700 dark:text-green-400">
            Hoạt động
          </span>
        </div>
      )
    }
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-500/10 border border-gray-500/20 rounded-full">
        <XCircle className="w-3.5 h-3.5 text-gray-600 dark:text-gray-400" />
        <span className="text-xs font-semibold text-gray-700 dark:text-gray-400">
          Ngừng hoạt động
        </span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Building2 className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <h1 className="text-3xl font-bold text-black dark:text-white">
              Quản lý Kho
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            Xem và quản lý thông tin kho hàng - Sử dụng trang Manager để thêm/sửa/xóa
          </p>
        </div>
        <button
          onClick={() => router.push('/manager/warehouses')}
          className="group px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white rounded-xl font-medium transition-all flex items-center gap-2 shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30"
        >
          <ExternalLink className="w-5 h-5 group-hover:scale-110 transition-transform" />
          Đi tới Manager Warehouses
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            label: 'Tổng số kho',
            value: warehouses.length,
            icon: Warehouse,
            color: 'from-blue-500 to-blue-600',
            bgColor: 'bg-blue-500/10',
            textColor: 'text-blue-600 dark:text-blue-400',
            change: '+2 tháng này',
          },
          {
            label: 'Đang hoạt động',
            value: warehouses.filter((w) => w.status === 'active').length,
            icon: CheckCircle2,
            color: 'from-green-500 to-green-600',
            bgColor: 'bg-green-500/10',
            textColor: 'text-green-600 dark:text-green-400',
            change: '95% capacity',
          },
          {
            label: 'Ngừng hoạt động',
            value: warehouses.filter((w) => w.status === 'inactive').length,
            icon: XCircle,
            color: 'from-gray-500 to-gray-600',
            bgColor: 'bg-gray-500/10',
            textColor: 'text-gray-600 dark:text-gray-400',
            change: 'Bảo trì',
          },
        ].map((stat, i) => {
          const Icon = stat.icon
          return (
            <div
              key={i}
              className="group relative bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6 hover:shadow-xl dark:hover:border-white/20 transition-all overflow-hidden"
            >
              <div
                className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-0 group-hover:opacity-5 transition-opacity`}
              ></div>

              <div className="relative">
                <div className="flex items-start justify-between mb-4">
                  <div
                    className={`${stat.bgColor} p-3 rounded-xl group-hover:scale-110 transition-transform`}
                  >
                    <Icon className={`w-6 h-6 ${stat.textColor}`} />
                  </div>
                  <TrendingUp className="w-5 h-5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>

                <div className="text-3xl font-bold text-black dark:text-white mb-2">
                  {stat.value}
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {stat.label}
                  </div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {stat.change}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm kiếm theo tên, mã kho, địa chỉ..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl text-black dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="inactive">Ngừng hoạt động</option>
          </select>
        </div>
      </div>

      {/* Warehouses Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 dark:border-gray-800"></div>
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent absolute top-0 left-0"></div>
          </div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Đang tải dữ liệu...</p>
        </div>
      ) : filteredWarehouses.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-12 text-center">
          <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center justify-center">
            <Warehouse className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-black dark:text-white mb-2">
            {searchTerm || filterStatus !== 'all'
              ? 'Không tìm thấy kho nào'
              : 'Chưa có kho nào'}
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            {searchTerm || filterStatus !== 'all'
              ? 'Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm'
              : 'Bắt đầu bằng cách thêm kho đầu tiên'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Hiển thị <span className="font-semibold text-black dark:text-white">{filteredWarehouses.length}</span> kho
              {searchTerm && ` cho "${searchTerm}"`}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredWarehouses.map((warehouse) => (
              <div
                key={warehouse.id}
                onClick={() => router.push(`/manager/warehouses/${warehouse.id}`)}
                className="group relative bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-2xl p-6 hover:shadow-xl dark:hover:border-white/20 transition-all cursor-pointer overflow-hidden"
              >
                {/* Gradient overlay on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                <div className="relative">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="p-2.5 bg-purple-500/10 rounded-xl group-hover:scale-110 transition-transform">
                        <Warehouse className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-black dark:text-white mb-1 truncate group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                          {warehouse.name}
                        </h3>
                        <p className="text-sm font-mono text-gray-500 dark:text-gray-400">
                          {warehouse.warehouse_code}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="mb-4">{getStatusBadge(warehouse.status)}</div>

                  {/* Details */}
                  <div className="space-y-3">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                        {warehouse.address}
                      </span>
                    </div>

                    {warehouse.manager_name && (
                      <div className="flex items-center gap-2.5">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {warehouse.manager_name}
                        </span>
                      </div>
                    )}

                    {warehouse.phone && (
                      <div className="flex items-center gap-2.5">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {warehouse.phone}
                        </span>
                      </div>
                    )}

                    {warehouse.warehouse_type && (
                      <div className="pt-3 mt-3 border-t border-gray-200 dark:border-white/10 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Box className="w-4 h-4 text-gray-400" />
                          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                            {warehouse.warehouse_type}
                          </span>
                        </div>
                        {warehouse.capacity && (
                          <div className="flex items-center gap-1.5">
                            <Package className="w-4 h-4 text-gray-400" />
                            <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                              {warehouse.capacity} m³
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* View Details Arrow */}
                  <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="p-1.5 bg-purple-500/10 rounded-lg">
                      <ExternalLink className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
