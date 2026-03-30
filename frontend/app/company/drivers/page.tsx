'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getDrivers } from '@/lib/api'
import UserAvatar from '@/components/UserAvatar'
import { Users, UserCheck, UserX, Coffee, Search, Filter, RefreshCw, Eye, Mail, Phone, CreditCard, Truck, Grid3x3, List, ChevronLeft, ChevronRight } from 'lucide-react'
import DriverGridView from '@/components//manager/drivers/DriverGridView'
import DriverTableView from '@/components//manager/drivers/DriverTableView'

interface Driver {
  id: string
  full_name: string
  phone: string
  license_number: string
  license_type: string
  status: string
  user_email?: string
  avatar_url?: string
  has_account: boolean
  vehicle_id?: string
  license_plate?: string
}

export default function DriversPage() {
  const router = useRouter()
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    loadDrivers()
  }, [filterStatus])

  const loadDrivers = async () => {
    try {
      setLoading(true)
      const params = filterStatus ? { status: filterStatus } : {}
      const data = await getDrivers(params)
      setDrivers(data)
    } catch (error) {
      console.error('Failed to load drivers:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredDrivers = drivers.filter(driver => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      driver.full_name.toLowerCase().includes(query) ||
      driver.phone.includes(query) ||
      driver.license_number.toLowerCase().includes(query) ||
      driver.user_email?.toLowerCase().includes(query)
    )
  })

  // Pagination
  const totalPages = Math.ceil(filteredDrivers.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedDrivers = filteredDrivers.slice(startIndex, endIndex)

  // Reset to page 1 when filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [filterStatus, searchQuery])

  const stats = {
    total: drivers.length,
    available: drivers.filter(d => d.status === 'available').length,
    assigned: drivers.filter(d => d.status === 'assigned').length,
    on_leave: drivers.filter(d => d.status === 'on_leave').length,
    inactive: drivers.filter(d => d.status === 'inactive').length,
  }

  const getStatusBadge = (status: string) => {
    const config = {
      available: {
        bg: 'bg-green-100 dark:bg-green-900/30',
        text: 'text-green-800 dark:text-green-400',
        icon: UserCheck,
        label: 'Sẵn sàng',
      },
      assigned: {
        bg: 'bg-blue-100 dark:bg-blue-900/30',
        text: 'text-blue-800 dark:text-blue-400',
        icon: Truck,
        label: 'Đang làm',
      },
      on_leave: {
        bg: 'bg-yellow-100 dark:bg-yellow-900/30',
        text: 'text-yellow-800 dark:text-yellow-400',
        icon: Coffee,
        label: 'Nghỉ phép',
      },
      inactive: {
        bg: 'bg-gray-100 dark:bg-gray-800',
        text: 'text-gray-800 dark:text-gray-400',
        icon: UserX,
        label: 'Không hoạt động',
      },
    }
    const cfg = config[status as keyof typeof config] || config.inactive
    const Icon = cfg.icon
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
        <Icon className="w-3 h-3" />
        {cfg.label}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            Quản lý tài xế
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Theo dõi và quản lý thông tin tài xế trong hệ thống
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadDrivers}
            disabled={loading}
            className="px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="text-black dark:text-white font-medium">Làm mới</span>
          </button>
          <button
            onClick={() => router.push('/company/drivers/create')}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Thêm tài xế mới
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <button
          onClick={() => setFilterStatus('')}
          className={`bg-white dark:bg-zinc-900 border rounded-xl p-6 transition-all ${
            filterStatus === ''
              ? 'border-purple-500 ring-2 ring-purple-500/20'
              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Tổng số</p>
              <p className="text-3xl font-bold text-black dark:text-white mt-1">{stats.total}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </button>

        <button
          onClick={() => setFilterStatus('available')}
          className={`bg-white dark:bg-zinc-900 border rounded-xl p-6 transition-all ${
            filterStatus === 'available'
              ? 'border-green-500 ring-2 ring-green-500/20'
              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Sẵn sàng</p>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">{stats.available}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </button>

        <button
          onClick={() => setFilterStatus('assigned')}
          className={`bg-white dark:bg-zinc-900 border rounded-xl p-6 transition-all ${
            filterStatus === 'assigned'
              ? 'border-blue-500 ring-2 ring-blue-500/20'
              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Đang làm</p>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-1">{stats.assigned}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <Truck className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </button>

        <button
          onClick={() => setFilterStatus('on_leave')}
          className={`bg-white dark:bg-zinc-900 border rounded-xl p-6 transition-all ${
            filterStatus === 'on_leave'
              ? 'border-yellow-500 ring-2 ring-yellow-500/20'
              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Nghỉ phép</p>
              <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">{stats.on_leave}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center">
              <Coffee className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
            </div>
          </div>
        </button>

        <button
          onClick={() => setFilterStatus('inactive')}
          className={`bg-white dark:bg-zinc-900 border rounded-xl p-6 transition-all ${
            filterStatus === 'inactive'
              ? 'border-gray-500 ring-2 ring-gray-500/20'
              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Không hoạt động</p>
              <p className="text-3xl font-bold text-gray-600 dark:text-gray-400 mt-1">{stats.inactive}</p>
            </div>
            <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
              <UserX className="w-6 h-6 text-gray-600 dark:text-gray-400" />
            </div>
          </div>
        </button>
      </div>

      {/* Search & View Toggle Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm theo tên, số điện thoại, GPLX, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-black/50 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-black/50 rounded-lg">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-zinc-800 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
              title="Grid View"
            >
              <Grid3x3 className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-lg transition ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-zinc-800 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
              title="Table View"
            >
              <List className="w-5 h-5" />
            </button>
          </div>

          {filterStatus && (
            <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="text-sm text-blue-900 dark:text-blue-300 font-medium">
                Lọc: {filterStatus === 'available' && 'Sẵn sàng'}
                {filterStatus === 'assigned' && 'Đang làm'}
                {filterStatus === 'on_leave' && 'Nghỉ phép'}
                {filterStatus === 'inactive' && 'Không hoạt động'}
              </span>
              <button
                onClick={() => setFilterStatus('')}
                className="ml-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Đang tải dữ liệu...</p>
        </div>
      ) : filteredDrivers.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-gray-400 dark:text-gray-600" />
          </div>
          <h3 className="text-lg font-semibold text-black dark:text-white mb-2">
            {searchQuery ? 'Không tìm thấy tài xế' : 'Chưa có tài xế'}
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            {searchQuery ? 'Thử tìm kiếm với từ khóa khác' : 'Thêm tài xế mới để bắt đầu'}
          </p>
        </div>
      ) : (
        <>
          {/* Grid or Table View */}
          {viewMode === 'grid' ? (
            <DriverGridView drivers={paginatedDrivers} getStatusBadge={getStatusBadge} />
          ) : (
            <DriverTableView drivers={paginatedDrivers} getStatusBadge={getStatusBadge} />
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Hiển thị <span className="font-semibold text-black dark:text-white">{startIndex + 1}</span> đến{' '}
                  <span className="font-semibold text-black dark:text-white">{Math.min(endIndex, filteredDrivers.length)}</span> trong tổng số{' '}
                  <span className="font-semibold text-black dark:text-white">{filteredDrivers.length}</span> tài xế
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`min-w-[40px] h-10 px-3 rounded-lg font-medium transition ${
                          currentPage === page
                            ? 'bg-purple-600 text-white'
                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
