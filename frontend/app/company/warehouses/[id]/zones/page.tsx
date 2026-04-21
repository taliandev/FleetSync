'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { getWarehouse, getWarehouseZones, createWarehouseZone, updateWarehouseZone, deleteWarehouseZone } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

interface Warehouse {
  id: string
  name: string
  code: string
  total_capacity: number | null
}

interface WarehouseZone {
  id: string
  warehouse_id: string
  zone_name: string
  zone_code: string
  zone_type: string
  capacity: number | null
  current_usage: number | null
  status: string
  notes: string | null
  created_at: string
  updated_at: string
}

const ZONE_TYPES = [
  { value: 'storage', label: 'Khu lưu trữ', icon: '📦', color: 'blue' },
  { value: 'loading', label: 'Khu bốc hàng', icon: '🚛', color: 'orange' },
  { value: 'receiving', label: 'Khu nhận hàng', icon: '📥', color: 'green' },
  { value: 'shipping', label: 'Khu xuất hàng', icon: '📤', color: 'purple' },
  { value: 'office', label: 'Văn phòng', icon: '🏢', color: 'gray' },
]

export default function WarehouseZonesPage() {
  const router = useRouter()
  const params = useParams()
  const warehouseId = params.id as string
  const { toasts, removeToast, success, error } = useToast()
  
  const [warehouse, setWarehouse] = useState<Warehouse | null>(null)
  const [zones, setZones] = useState<WarehouseZone[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingZone, setEditingZone] = useState<WarehouseZone | null>(null)
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const [formData, setFormData] = useState({
    zone_name: '',
    zone_code: '',
    zone_type: 'storage',
    capacity: '',
    current_usage: '0',
    status: 'active',
    notes: '',
  })

  useEffect(() => {
    loadWarehouse()
    loadZones()
  }, [warehouseId, filterType, filterStatus])

  const loadWarehouse = async () => {
    try {
      const data = await getWarehouse(warehouseId)
      setWarehouse(data)
    } catch (err) {
      error('Không thể tải thông tin kho')
    }
  }

  const loadZones = async () => {
    try {
      const params: any = {}
      if (filterType) params.zone_type = filterType
      if (filterStatus) params.status = filterStatus
      
      const data = await getWarehouseZones(warehouseId, params)
      setZones(data || [])
    } catch (err) {
      error('Không thể tải danh sách khu vực')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const payload: any = {
        zone_name: formData.zone_name,
        zone_code: formData.zone_code,
        zone_type: formData.zone_type,
        status: formData.status,
      }

      if (formData.capacity && formData.capacity.trim() !== '') {
        payload.capacity = parseFloat(formData.capacity)
      }
      
      if (formData.current_usage && formData.current_usage.trim() !== '') {
        payload.current_usage = parseFloat(formData.current_usage)
      }
      
      if (formData.notes && formData.notes.trim() !== '') {
        payload.notes = formData.notes
      }

      if (editingZone) {
        await updateWarehouseZone(editingZone.id, payload)
        success('Cập nhật khu vực thành công')
      } else {
        await createWarehouseZone(warehouseId, payload)
        success('Thêm khu vực thành công')
      }

      setShowModal(false)
      resetForm()
      loadZones()
    } catch (err: any) {
      error(err.response?.data?.error || 'Có lỗi xảy ra')
    }
  }

  const handleEdit = (zone: WarehouseZone) => {
    setEditingZone(zone)
    setFormData({
      zone_name: zone.zone_name,
      zone_code: zone.zone_code,
      zone_type: zone.zone_type,
      capacity: zone.capacity?.toString() || '',
      current_usage: zone.current_usage?.toString() || '0',
      status: zone.status,
      notes: zone.notes || '',
    })
    setShowModal(true)
  }

  const handleDelete = async (zone: WarehouseZone) => {
    if (!confirm(`Bạn có chắc muốn xóa khu vực "${zone.zone_name}"?`)) return

    try {
      await deleteWarehouseZone(zone.id)
      success('Xóa khu vực thành công')
      loadZones()
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể xóa khu vực')
    }
  }

  const resetForm = () => {
    setFormData({
      zone_name: '',
      zone_code: '',
      zone_type: 'storage',
      capacity: '',
      current_usage: '0',
      status: 'active',
      notes: '',
    })
    setEditingZone(null)
  }

  const getZoneTypeInfo = (type: string) => {
    return ZONE_TYPES.find(t => t.value === type) || ZONE_TYPES[0]
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      active: 'bg-green-500/10 text-green-500 border-green-500/20',
      inactive: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
      maintenance: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
    }
    const labels: Record<string, string> = {
      active: 'Hoạt động',
      inactive: 'Ngừng',
      maintenance: 'Bảo trì',
    }
    return (
      <span className={`px-2.5 py-1 rounded-md text-xs font-medium border ${styles[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  const calculateUtilization = (zone: WarehouseZone) => {
    if (!zone.capacity || zone.capacity === 0) return 0
    return ((zone.current_usage || 0) / zone.capacity) * 100
  }

  const calculateTotalCapacity = () => {
    return zones.reduce((sum, zone) => sum + (zone.capacity || 0), 0)
  }

  const calculateTotalUsage = () => {
    return zones.reduce((sum, zone) => sum + (zone.current_usage || 0), 0)
  }

  const filteredZones = zones.filter(zone =>
    zone.zone_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    zone.zone_code.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <>
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}

      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push(`/manager/warehouses/${warehouseId}`)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl font-bold text-black dark:text-white">
                Quản lý khu vực - {warehouse?.name}
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Mã kho: {warehouse?.code}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              resetForm()
              setShowModal(true)
            }}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Thêm khu vực
          </button>
        </div>

        {/* Warehouse Capacity Overview */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold opacity-90">Tổng quan dung lượng kho</h3>
              <p className="text-sm opacity-75 mt-1">
                {warehouse?.total_capacity ? `${warehouse.total_capacity.toFixed(0)} m³` : 'Chưa thiết lập'}
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold">{zones.length}</div>
              <div className="text-sm opacity-75">Khu vực</div>
            </div>
          </div>
          
          {warehouse?.total_capacity && warehouse.total_capacity > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="opacity-90">Đã phân bổ</span>
                <span className="font-semibold">{calculateTotalCapacity().toFixed(0)} m³</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-3">
                <div
                  className="bg-white rounded-full h-3 transition-all"
                  style={{ width: `${Math.min((calculateTotalCapacity() / warehouse.total_capacity) * 100, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs opacity-75">
                <span>Còn lại: {(warehouse.total_capacity - calculateTotalCapacity()).toFixed(0)} m³</span>
                <span>{((calculateTotalCapacity() / warehouse.total_capacity) * 100).toFixed(1)}%</span>
              </div>
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm khu vực..."
                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-sm"
              />
              <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-4 py-2 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-sm"
            >
              <option value="">Tất cả loại</option>
              {ZONE_TYPES.map(type => (
                <option key={type.value} value={type.value}>
                  {type.icon} {type.label}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="active">Hoạt động</option>
              <option value="inactive">Ngừng hoạt động</option>
              <option value="maintenance">Bảo trì</option>
            </select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-500/10 rounded-lg">
                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Tổng khu vực</p>
                <p className="text-xl font-bold text-black dark:text-white">{zones.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-green-500/10 rounded-lg">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Hoạt động</p>
                <p className="text-xl font-bold text-black dark:text-white">
                  {zones.filter(z => z.status === 'active').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-500/10 rounded-lg">
                <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Tổng dung lượng</p>
                <p className="text-xl font-bold text-black dark:text-white">
                  {calculateTotalCapacity().toFixed(0)} m³
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-orange-500/10 rounded-lg">
                <svg className="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Đang sử dụng</p>
                <p className="text-xl font-bold text-black dark:text-white">
                  {calculateTotalUsage().toFixed(0)} m³
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Zones Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredZones.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">
              {searchQuery ? 'Không tìm thấy khu vực nào' : 'Chưa có khu vực nào'}
            </p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">
              {searchQuery ? 'Thử tìm kiếm với từ khóa khác' : 'Bắt đầu bằng cách thêm khu vực đầu tiên'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => {
                  resetForm()
                  setShowModal(true)
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                Thêm khu vực đầu tiên
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredZones.map((zone) => {
              const utilization = calculateUtilization(zone)
              const typeInfo = getZoneTypeInfo(zone.zone_type)
              
              return (
                <div
                  key={zone.id}
                  className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-5 hover:shadow-lg transition-all group"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 bg-${typeInfo.color}-500/10 rounded-lg flex items-center justify-center text-2xl`}>
                        {typeInfo.icon}
                      </div>
                      <div>
                        <h3 className="font-semibold text-black dark:text-white">
                          {zone.zone_name}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {zone.zone_code}
                        </p>
                      </div>
                    </div>
                    {getStatusBadge(zone.status)}
                  </div>

                  {/* Info */}
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">Loại khu vực</span>
                      <span className="font-medium text-black dark:text-white">
                        {typeInfo.label}
                      </span>
                    </div>

                    {zone.capacity && (
                      <>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500 dark:text-gray-400">Dung lượng</span>
                          <span className="font-medium text-black dark:text-white">
                            {zone.current_usage?.toFixed(0) || 0} / {zone.capacity.toFixed(0)} m³
                          </span>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="text-gray-500 dark:text-gray-400">Sử dụng</span>
                            <span className={`font-semibold ${
                              utilization >= 90 ? 'text-red-500' :
                              utilization >= 70 ? 'text-yellow-500' :
                              'text-green-500'
                            }`}>
                              {utilization.toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all ${
                                utilization >= 90 ? 'bg-red-500' :
                                utilization >= 70 ? 'bg-yellow-500' :
                                'bg-green-500'
                              }`}
                              style={{ width: `${Math.min(utilization, 100)}%` }}
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {zone.notes && (
                      <div className="pt-3 border-t border-gray-200 dark:border-white/10">
                        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                          {zone.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-3 border-t border-gray-200 dark:border-white/10">
                    <button
                      onClick={() => handleEdit(zone)}
                      className="flex-1 px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-lg text-sm font-medium transition-colors"
                    >
                      Chỉnh sửa
                    </button>
                    <button
                      onClick={() => handleDelete(zone)}
                      className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 rounded-lg text-sm font-medium transition-colors"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-white/10 p-6 z-10">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-black dark:text-white">
                  {editingZone ? 'Chỉnh sửa khu vực' : 'Thêm khu vực mới'}
                </h2>
                <button
                  onClick={() => {
                    setShowModal(false)
                    resetForm()
                  }}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                    Tên khu vực <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.zone_name}
                    onChange={(e) => setFormData({ ...formData, zone_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="VD: Khu A1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                    Mã khu vực <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.zone_code}
                    onChange={(e) => setFormData({ ...formData, zone_code: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="VD: A1"
                    required
                    disabled={!!editingZone}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                    Loại khu vực <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.zone_type}
                    onChange={(e) => setFormData({ ...formData, zone_type: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    {ZONE_TYPES.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                    Trạng thái
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="active">Hoạt động</option>
                    <option value="inactive">Ngừng hoạt động</option>
                    <option value="maintenance">Bảo trì</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                    Dung lượng (m³)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="VD: 1000"
                  />
                  {warehouse?.total_capacity && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Còn lại: {(warehouse.total_capacity - calculateTotalCapacity() + (editingZone?.capacity || 0)).toFixed(0)} m³
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                    Đang sử dụng (m³)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.current_usage}
                    onChange={(e) => setFormData({ ...formData, current_usage: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="VD: 500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                  Ghi chú
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder="Thêm ghi chú về khu vực..."
                />
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-gray-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    resetForm()
                  }}
                  className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-black dark:text-white rounded-lg font-medium transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                >
                  {editingZone ? 'Cập nhật' : 'Thêm khu vực'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
