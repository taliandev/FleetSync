'use client'

import { useState, useEffect } from 'react'
import { transferRequestService } from '@/services/transferRequestService'
import { warehouseService, type Warehouse } from '@/services/warehouseService'
import { driverService, type Driver } from '@/services/driverService'
import { vehicleService, type Vehicle } from '@/services/vehicleService'

interface Allocation {
  id: string
  warehouse_id: string
  warehouse_name: string
  warehouse_address: string
  product_id: string
  product_name: string
  product_sku: string
  allocated_quantity: number
  status: string
  trip_id?: string
  created_at: string
}

interface AllocationReviewModalProps {
  requestId: string
  onClose: () => void
  onSuccess: () => void
}

export default function AllocationReviewModal({ requestId, onClose, onSuccess }: AllocationReviewModalProps) {
  const [loading, setLoading] = useState(true)
  const [allocations, setAllocations] = useState<Allocation[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [editMode, setEditMode] = useState(false)
  
  // Trip creation state
  const [creatingTrips, setCreatingTrips] = useState(false)
  const [selectedAllocation, setSelectedAllocation] = useState<string | null>(null)
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [tripData, setTripData] = useState<Record<string, {
    driver_id: string
    vehicle_id: string
    scheduled_pickup: string
    scheduled_delivery: string
    notes: string
  }>>({})

  useEffect(() => {
    loadAllocations()
    loadDriversAndVehicles()
  }, [])

  const loadAllocations = async () => {
    try {
      setLoading(true)
      const data = await transferRequestService.getAllocationsV2(requestId)
      console.log('📦 [ALLOCATION REVIEW] Loaded:', data)
      setAllocations(data.allocations || [])
      setSummary(data.summary || {})
    } catch (error) {
      console.error('❌ [ALLOCATION REVIEW] Failed to load:', error)
      alert('Không thể tải danh sách phân bổ')
    } finally {
      setLoading(false)
    }
  }

  const loadDriversAndVehicles = async () => {
    try {
      const [driversRes, vehiclesRes] = await Promise.all([
        driverService.getDrivers({ status: 'available' }),
        vehicleService.getVehicles({ status: 'idle' })
      ])
      setDrivers(driversRes.drivers || [])
      setVehicles(Array.isArray(vehiclesRes) ? vehiclesRes : (vehiclesRes.vehicles || []))
    } catch (error) {
      console.error('❌ Failed to load drivers/vehicles:', error)
    }
  }

  const handleCreateTrip = async (allocationId: string) => {
    const data = tripData[allocationId]
    if (!data?.driver_id || !data?.vehicle_id) {
      alert('Vui lòng chọn tài xế và xe')
      return
    }

    try {
      setCreatingTrips(true)
      await transferRequestService.createTripFromAllocation(allocationId, {
        allocation_id: allocationId,
        ...data
      })
      alert('Tạo chuyến xe thành công!')
      await loadAllocations()
      setSelectedAllocation(null)
    } catch (error: any) {
      alert(`Lỗi: ${error.response?.data?.error || 'Không thể tạo chuyến xe'}`)
    } finally {
      setCreatingTrips(false)
    }
  }

  const handleCreateAllTrips = async () => {
    const pendingAllocations = allocations.filter(a => a.status === 'pending')
    if (pendingAllocations.length === 0) {
      alert('Không có phân bổ nào cần tạo chuyến xe')
      return
    }

    // Check if all pending allocations have trip data
    const missingData = pendingAllocations.filter(a => {
      const data = tripData[a.id]
      return !data?.driver_id || !data?.vehicle_id
    })

    if (missingData.length > 0) {
      alert(`Vui lòng chọn tài xế và xe cho tất cả ${missingData.length} phân bổ`)
      return
    }

    try {
      setCreatingTrips(true)
      
      // Create trips sequentially to avoid race conditions
      for (const allocation of pendingAllocations) {
        await transferRequestService.createTripFromAllocation(allocation.id, {
          allocation_id: allocation.id,
          ...tripData[allocation.id]
        })
      }
      
      alert(`Đã tạo ${pendingAllocations.length} chuyến xe thành công!`)
      await loadAllocations()
      onSuccess()
    } catch (error: any) {
      alert(`Lỗi: ${error.response?.data?.error || 'Không thể tạo chuyến xe'}`)
    } finally {
      setCreatingTrips(false)
    }
  }

  const updateTripData = (allocationId: string, field: string, value: string) => {
    setTripData(prev => ({
      ...prev,
      [allocationId]: {
        ...prev[allocationId],
        [field]: value
      }
    }))
  }

  const getVehiclesForWarehouse = (warehouseId: string) => {
    // Filter vehicles by warehouse - will be loaded dynamically when allocation is selected
    return vehicles
  }

  const handleSelectAllocation = async (allocationId: string, warehouseId: string) => {
    setSelectedAllocation(allocationId)
    
    // Load vehicles for this specific warehouse
    try {
      const vehiclesRes = await vehicleService.getVehicles({ 
        status: 'idle',
        warehouse_id: warehouseId 
      })
      const warehouseVehicles = Array.isArray(vehiclesRes) ? vehiclesRes : (vehiclesRes.vehicles || [])
      setVehicles(warehouseVehicles)
      console.log(`🚗 [ALLOCATION] Loaded ${warehouseVehicles.length} vehicles for warehouse ${warehouseId}`)
    } catch (error) {
      console.error('❌ Failed to load vehicles for warehouse:', error)
    }
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-zinc-900 rounded-xl p-8">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Đang tải...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-white/10 p-6 z-10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-black dark:text-white">
                Xem xét phân bổ kho
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Hệ thống đã tự động phân bổ hàng từ {allocations.length} kho
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Summary Stats */}
          {summary && (
            <div className="mt-4 grid grid-cols-3 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                <div className="text-sm text-blue-600 dark:text-blue-400">Tổng phân bổ</div>
                <div className="text-2xl font-bold text-blue-900 dark:text-blue-300">
                  {summary.total_allocations || 0}
                </div>
              </div>
              <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4">
                <div className="text-sm text-orange-600 dark:text-orange-400">Chờ tạo chuyến</div>
                <div className="text-2xl font-bold text-orange-900 dark:text-orange-300">
                  {summary.pending_trips || 0}
                </div>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                <div className="text-sm text-green-600 dark:text-green-400">Đã tạo chuyến</div>
                <div className="text-2xl font-bold text-green-900 dark:text-green-300">
                  {summary.created_trips || 0}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {allocations.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 dark:text-gray-400">
                Chưa có phân bổ nào. Vui lòng chạy auto-allocation trước.
              </p>
            </div>
          ) : (
            allocations.map((allocation) => (
              <div
                key={allocation.id}
                className="border border-gray-200 dark:border-white/10 rounded-lg p-6 bg-gray-50 dark:bg-black/30"
              >
                {/* Allocation Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-semibold text-black dark:text-white">
                        {allocation.warehouse_name}
                      </h3>
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                        allocation.status === 'pending' 
                          ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
                          : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                      }`}>
                        {allocation.status === 'pending' ? 'Chờ tạo chuyến' : 'Đã tạo chuyến'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {allocation.warehouse_address}
                    </p>
                  </div>
                  
                  {allocation.trip_id && (
                    <div className="text-right">
                      <div className="text-sm text-gray-600 dark:text-gray-400">Mã chuyến</div>
                      <div className="text-sm font-mono text-black dark:text-white">
                        {allocation.trip_id.substring(0, 8)}
                      </div>
                    </div>
                  )}
                </div>

                {/* Product Info */}
                <div className="bg-white dark:bg-zinc-900 rounded-lg p-4 mb-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Sản phẩm</div>
                      <div className="font-medium text-black dark:text-white">
                        {allocation.product_name}
                      </div>
                      <div className="text-sm text-gray-500">SKU: {allocation.product_sku}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Số lượng phân bổ</div>
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {allocation.allocated_quantity}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Ngày tạo</div>
                      <div className="text-sm text-black dark:text-white">
                        {new Date(allocation.created_at).toLocaleString('vi-VN')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Trip Creation Form (only for pending allocations) */}
                {allocation.status === 'pending' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-black dark:text-white">Tạo chuyến xe</h4>
                      {selectedAllocation === allocation.id && (
                        <button
                          onClick={() => setSelectedAllocation(null)}
                          className="text-sm text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white"
                        >
                          Thu gọn
                        </button>
                      )}
                    </div>

                    {selectedAllocation === allocation.id ? (
                      <div className="space-y-4 bg-white dark:bg-zinc-900 rounded-lg p-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Tài xế *
                            </label>
                            <select
                              value={tripData[allocation.id]?.driver_id || ''}
                              onChange={(e) => updateTripData(allocation.id, 'driver_id', e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
                            >
                              <option value="">-- Chọn tài xế --</option>
                              {drivers.map((driver) => (
                                <option key={driver.id} value={driver.id}>
                                  {driver.full_name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Xe * (tại kho này)
                            </label>
                            <select
                              value={tripData[allocation.id]?.vehicle_id || ''}
                              onChange={(e) => updateTripData(allocation.id, 'vehicle_id', e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
                            >
                              <option value="">-- Chọn xe --</option>
                              {getVehiclesForWarehouse(allocation.warehouse_id).map((vehicle) => (
                                <option key={vehicle.id} value={vehicle.id}>
                                  {vehicle.license_plate} ({vehicle.vehicle_type})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Thời gian lấy hàng
                            </label>
                            <input
                              type="datetime-local"
                              value={tripData[allocation.id]?.scheduled_pickup || ''}
                              onChange={(e) => updateTripData(allocation.id, 'scheduled_pickup', e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Thời gian giao hàng
                            </label>
                            <input
                              type="datetime-local"
                              value={tripData[allocation.id]?.scheduled_delivery || ''}
                              onChange={(e) => updateTripData(allocation.id, 'scheduled_delivery', e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Ghi chú
                          </label>
                          <textarea
                            value={tripData[allocation.id]?.notes || ''}
                            onChange={(e) => updateTripData(allocation.id, 'notes', e.target.value)}
                            rows={2}
                            className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
                            placeholder="Ghi chú cho tài xế..."
                          />
                        </div>

                        <button
                          onClick={() => handleCreateTrip(allocation.id)}
                          disabled={creatingTrips}
                          className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
                        >
                          {creatingTrips ? 'Đang tạo...' : 'Tạo chuyến xe'}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleSelectAllocation(allocation.id, allocation.warehouse_id)}
                        className="w-full px-4 py-2 border-2 border-dashed border-gray-300 dark:border-white/10 rounded-lg hover:border-green-500 dark:hover:border-green-500 hover:bg-green-50 dark:hover:bg-green-900/10 text-gray-600 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400 font-medium transition-colors"
                      >
                        + Thiết lập chuyến xe
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-zinc-900 border-t border-gray-200 dark:border-white/10 p-6">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={creatingTrips}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 text-black dark:text-white disabled:opacity-50"
            >
              Đóng
            </button>
            {summary?.pending_trips > 0 && (
              <button
                onClick={handleCreateAllTrips}
                disabled={creatingTrips}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
              >
                {creatingTrips ? 'Đang xử lý...' : `Tạo tất cả ${summary.pending_trips} chuyến xe`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
