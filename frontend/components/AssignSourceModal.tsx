'use client'

import { useState, useEffect } from 'react'
import { transferRequestService } from '@/services/transferRequestService'
import { warehouseService } from '@/services/warehouseService'
import { driverService, type Driver } from '@/services/driverService'
import { vehicleService, type Vehicle } from '@/services/vehicleService'
import type { Warehouse } from '@/services/warehouseService'

interface AssignSourceModalProps {
  requestId: string
  toWarehouseId: string // ⭐ Add this to filter out destination warehouse
  onClose: () => void
  onSuccess: () => void
}

export default function AssignSourceModal({ requestId, toWarehouseId, onClose, onSuccess }: AssignSourceModalProps) {
  const [loading, setLoading] = useState(false)
  
  // Debug: Log props when modal opens
  console.log('🚀 [ASSIGN SOURCE MODAL] Opened with:', { requestId, toWarehouseId })
  
  // Step 1: Warehouse selection
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [warehouseAvailability, setWarehouseAvailability] = useState<Record<string, { canFulfill: boolean; items: any[] }>>({})
  const [transferRequestItems, setTransferRequestItems] = useState<any[]>([])
  const [selectedWarehouse, setSelectedWarehouse] = useState('')
  const [warehouseInventory, setWarehouseInventory] = useState<any[]>([]) // ⭐ Add inventory state
  const [loadingInventory, setLoadingInventory] = useState(false)
  const [assignmentNotes, setAssignmentNotes] = useState('')
  const [createTrip, setCreateTrip] = useState(false)
  
  // Step 2: Trip creation
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [selectedDriver, setSelectedDriver] = useState('')
  const [selectedVehicle, setSelectedVehicle] = useState('')
  const [scheduledPickup, setScheduledPickup] = useState('')
  const [scheduledDelivery, setScheduledDelivery] = useState('')
  const [tripNotes, setTripNotes] = useState('')

  useEffect(() => {
    loadTransferRequestAndWarehouses()
  }, [])

  useEffect(() => {
    if (createTrip && selectedWarehouse) {
      loadDriversAndVehicles()
    }
  }, [createTrip, selectedWarehouse]) // ⭐ Reload when warehouse changes

  // ⭐ Load inventory when warehouse is selected
  useEffect(() => {
    if (selectedWarehouse) {
      loadWarehouseInventory(selectedWarehouse)
    } else {
      setWarehouseInventory([])
    }
  }, [selectedWarehouse])

  const loadTransferRequestAndWarehouses = async () => {
    try {
      console.log('🔍 [ASSIGN SOURCE] Loading transfer request details...')
      
      // Load transfer request to get items
      const trData = await transferRequestService.getTransferRequest(requestId)
      console.log('📦 [ASSIGN SOURCE] TR Items:', trData.items)
      setTransferRequestItems(trData.items || [])
      
      // Load warehouses
      await loadWarehouses(trData.items || [])
    } catch (error) {
      console.error('❌ [ASSIGN SOURCE] Failed to load TR:', error)
      alert('Không thể tải thông tin yêu cầu. Vui lòng thử lại.')
    }
  }

  const loadWarehouses = async (trItems: any[]) => {
    try {
      console.log('🔍 [ASSIGN SOURCE] Loading warehouses...')
      console.log('🎯 [ASSIGN SOURCE] Destination warehouse ID to filter:', toWarehouseId)
      
      const warehousesData = await warehouseService.getWarehouses()
      console.log('📦 [ASSIGN SOURCE] Total warehouses loaded:', warehousesData.length)
      
      // Filter out destination warehouse
      const availableWarehouses = warehousesData.filter(wh => wh.id !== toWarehouseId)
      console.log('✅ [ASSIGN SOURCE] Available source warehouses:', availableWarehouses.length)
      
      // Check inventory availability for each warehouse
      const availability: Record<string, { canFulfill: boolean; items: any[] }> = {}
      
      for (const warehouse of availableWarehouses) {
        console.log(`🔍 [ASSIGN SOURCE] Checking inventory for ${warehouse.name}...`)
        const inventoryCheck = await checkWarehouseInventory(warehouse.id, trItems)
        availability[warehouse.id] = inventoryCheck
        console.log(`  ${inventoryCheck.canFulfill ? '✅' : '❌'} ${warehouse.name}: Can fulfill = ${inventoryCheck.canFulfill}`)
      }
      
      setWarehouseAvailability(availability)
      
      // Sort warehouses: those that can fulfill first
      const sortedWarehouses = availableWarehouses.sort((a, b) => {
        const aCanFulfill = availability[a.id]?.canFulfill ? 1 : 0
        const bCanFulfill = availability[b.id]?.canFulfill ? 1 : 0
        return bCanFulfill - aCanFulfill
      })
      
      setWarehouses(sortedWarehouses)
    } catch (error) {
      console.error('❌ [ASSIGN SOURCE] Failed to load warehouses:', error)
      alert('Không thể tải danh sách kho. Vui lòng thử lại.')
    }
  }

  const checkWarehouseInventory = async (warehouseId: string, trItems: any[]): Promise<{ canFulfill: boolean; items: any[] }> => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'
      const url = `${API_URL}/warehouses/${warehouseId}/inventory`
      
      console.log('🔍 [CHECK INVENTORY] Checking warehouse:', warehouseId)
      console.log('🔍 [CHECK INVENTORY] TR Items to check:', trItems.map(i => ({ 
        product_id: i.product_id, 
        name: i.product?.name, 
        requested: i.requested_quantity 
      })))
      
      const response = await fetch(url, {
        credentials: 'include',
      })
      
      if (!response.ok) {
        console.error('❌ [CHECK INVENTORY] API error:', response.status)
        return { canFulfill: false, items: [] }
      }
      
      const inventory = await response.json()
      const inventoryArray = Array.isArray(inventory) ? inventory : (inventory.data || [])
      
      console.log('📦 [CHECK INVENTORY] Inventory items:', inventoryArray.map((i: any) => ({
        product_id: i.product_id,
        name: i.product?.name,
        quantity: i.quantity,
        reserved: i.reserved_quantity,
        available: (i.quantity || 0) - (i.reserved_quantity || 0)
      })))
      
      // Check if warehouse has enough stock for all items
      let canFulfill = true
      const itemChecks = trItems.map(trItem => {
        const inventoryItem = inventoryArray.find((inv: any) => inv.product_id === trItem.product_id)
        const availableQty = inventoryItem 
          ? (inventoryItem.quantity || 0) - (inventoryItem.reserved_quantity || 0)
          : 0
        const hasEnough = availableQty >= trItem.requested_quantity
        
        console.log(`  ${hasEnough ? '✅' : '❌'} Product ${trItem.product?.name}: Need ${trItem.requested_quantity}, Have ${availableQty}`)
        
        if (!hasEnough) {
          canFulfill = false
        }
        
        return {
          product_id: trItem.product_id,
          product_name: trItem.product?.name,
          requested: trItem.requested_quantity,
          available: availableQty,
          hasEnough,
        }
      })
      
      console.log(`📊 [CHECK INVENTORY] Result: canFulfill = ${canFulfill}`)
      
      return { canFulfill, items: itemChecks }
    } catch (error) {
      console.error('❌ [ASSIGN SOURCE] Failed to check inventory:', error)
      return { canFulfill: false, items: [] }
    }
  }

  const loadDriversAndVehicles = async () => {
    if (!selectedWarehouse) {
      console.log('⚠️ [ASSIGN SOURCE] No warehouse selected, cannot load vehicles')
      return
    }
    
    try {
      console.log('🔍 [ASSIGN SOURCE] Loading drivers and vehicles for warehouse:', selectedWarehouse)
      
      // Load drivers (all available drivers)
      const driversResponse = await driverService.getDrivers({ status: 'available' })
      const driversList = driversResponse.drivers || []
      console.log('👤 [ASSIGN SOURCE] Drivers loaded:', driversList.length)
      setDrivers(driversList)

      // ⭐ Load ALL available vehicles (not filtered by warehouse)
      // Reason: vehicle_runtime_states may not have current_warehouse_id set
      // TODO: Implement proper vehicle location tracking
      const vehiclesResponse = await vehicleService.getVehicles({ 
        status: 'idle', // Only idle vehicles
        // warehouse_id: selectedWarehouse // ❌ Removed: causes empty list if location not tracked
      })
      const vehiclesList = Array.isArray(vehiclesResponse) ? vehiclesResponse : (vehiclesResponse.vehicles || [])
      console.log('🚗 [ASSIGN SOURCE] Vehicles loaded:', vehiclesList.length)
      console.log('🚗 [ASSIGN SOURCE] Vehicles:', vehiclesList.map((v: Vehicle) => ({
        id: v.id,
        license_plate: v.license_plate,
        driver_id: v.current_driver_id
      })))
      
      if (vehiclesList.length === 0) {
        console.warn('⚠️ [ASSIGN SOURCE] No idle vehicles found. Check vehicle status in database.')
      }
      
      setVehicles(vehiclesList)
    } catch (error) {
      console.error('❌ [ASSIGN SOURCE] Failed to load drivers/vehicles:', error)
      alert('Không thể tải danh sách tài xế và xe. Vui lòng thử lại.')
    }
  }

  const loadWarehouseInventory = async (warehouseId: string) => {
    try {
      setLoadingInventory(true)
      console.log('📦 [ASSIGN SOURCE] Loading inventory for warehouse:', warehouseId)
      
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'
      const url = `${API_URL}/warehouses/${warehouseId}/inventory`
      console.log('📦 [ASSIGN SOURCE] Fetching from:', url)
      
      const response = await fetch(url, {
        credentials: 'include', // Include cookies for authentication
      })
      console.log('📦 [ASSIGN SOURCE] Inventory response status:', response.status)
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ [ASSIGN SOURCE] Error response:', errorText)
        throw new Error(`HTTP ${response.status}: ${errorText}`)
      }
      
      const data = await response.json()
      console.log('✅ [ASSIGN SOURCE] Inventory data:', data)
      console.log('✅ [ASSIGN SOURCE] Inventory count:', Array.isArray(data) ? data.length : 0)
      
      setWarehouseInventory(Array.isArray(data) ? data : (data.data || []))
    } catch (error) {
      console.error('❌ [ASSIGN SOURCE] Failed to load inventory:', error)
      setWarehouseInventory([])
    } finally {
      setLoadingInventory(false)
    }
  }

  const handleSubmit = async () => {
    if (!selectedWarehouse) {
      alert('Vui lòng chọn kho nguồn')
      return
    }

    if (createTrip) {
      if (!selectedDriver || !selectedVehicle) {
        alert('Vui lòng chọn tài xế và xe')
        return
      }
    }

    try {
      setLoading(true)

      const payload: any = {
        from_warehouse_id: selectedWarehouse,
        assignment_notes: assignmentNotes || undefined,
        create_trip: createTrip,
      }

      if (createTrip) {
        payload.trip_data = {
          driver_id: selectedDriver,
          vehicle_id: selectedVehicle,
          scheduled_pickup: scheduledPickup || undefined,
          scheduled_delivery: scheduledDelivery || undefined,
          notes: tripNotes || undefined,
        }
      }

      await transferRequestService.assignSourceWarehouse(requestId, payload)
      
      alert(createTrip 
        ? 'Đã phân kho và tạo chuyến xe thành công!' 
        : 'Đã phân kho nguồn thành công!')
      
      onSuccess()
      onClose()
    } catch (error: any) {
      alert(`Lỗi: ${error.response?.data?.error || 'Không thể phân kho'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-white/10 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-black dark:text-white">
              Phân kho nguồn
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Debug Info - Remove after testing */}
          {process.env.NODE_ENV === 'development' && (
            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg text-sm">
              <div className="font-mono text-xs">
                <div>🎯 Destination Warehouse ID: <span className="font-bold">{toWarehouseId}</span></div>
                <div>📦 Total Warehouses: <span className="font-bold">{warehouses.length}</span></div>
                <div>✅ Filtered (excluding destination): <span className="font-bold">{warehouses.filter(w => w.id !== toWarehouseId).length}</span></div>
              </div>
            </div>
          )}
          
          {/* Step 1: Warehouse Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Chọn kho nguồn *
            </label>
            <select
              value={selectedWarehouse}
              onChange={(e) => {
                const warehouseId = e.target.value
                console.log('🏭 [ASSIGN SOURCE] Warehouse selected:', warehouseId)
                setSelectedWarehouse(warehouseId)
              }}
              className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
            >
              <option value="">-- Chọn kho --</option>
              {warehouses.map((wh) => {
                const availability = warehouseAvailability[wh.id]
                const canFulfill = availability?.canFulfill
                return (
                  <option key={wh.id} value={wh.id}>
                    {canFulfill ? '✅' : '⚠️'} {wh.name} - {wh.address} {canFulfill ? '(Đủ hàng)' : '(Thiếu hàng)'}
                  </option>
                )
              })}
            </select>
            {selectedWarehouse && warehouseAvailability[selectedWarehouse] && !warehouseAvailability[selectedWarehouse].canFulfill && (
              <div className="mt-2 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                <p className="text-sm text-orange-800 dark:text-orange-400 font-medium">
                  ⚠️ Kho này không đủ hàng để đáp ứng đầy đủ yêu cầu
                </p>
              </div>
            )}
          </div>

          {/* Warehouse Inventory Display */}
          {selectedWarehouse && (
            <div className="border border-gray-200 dark:border-white/10 rounded-lg p-4 bg-gray-50 dark:bg-black/30">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                Kiểm tra tồn kho
              </h3>
              
              {loadingInventory ? (
                <div className="text-center py-4 text-gray-500">
                  <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <p className="mt-2 text-sm">Đang tải...</p>
                </div>
              ) : warehouseAvailability[selectedWarehouse] ? (
                <div className="space-y-2">
                  {warehouseAvailability[selectedWarehouse].items.map((item: any) => (
                    <div 
                      key={item.product_id} 
                      className={`flex items-center justify-between py-2 px-3 rounded border ${
                        item.hasEnough 
                          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
                          : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                      }`}
                    >
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-2">
                          {item.hasEnough ? '✅' : '❌'}
                          {item.product_name || 'N/A'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-gray-900 dark:text-white">
                          Cần: {item.requested} | Có: {item.available}
                        </div>
                        {!item.hasEnough && (
                          <div className="text-xs text-red-600 dark:text-red-400">
                            Thiếu: {item.requested - item.available}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500 text-sm">
                  Không có dữ liệu tồn kho
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Ghi chú phân kho
            </label>
            <textarea
              value={assignmentNotes}
              onChange={(e) => setAssignmentNotes(e.target.value)}
              rows={3}
              placeholder="Lý do chọn kho này..."
              className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
            />
          </div>

          {/* Option: Create Trip */}
          <div className="border-t border-gray-200 dark:border-white/10 pt-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={createTrip}
                onChange={(e) => setCreateTrip(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <div>
                <div className="font-medium text-black dark:text-white">
                  Tạo chuyến xe ngay
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Tự động tạo chuyến xe với thông tin từ yêu cầu
                </div>
              </div>
            </label>
          </div>

          {/* Step 2: Trip Creation (if enabled) */}
          {createTrip && (
            <div className="space-y-4 border-t border-gray-200 dark:border-white/10 pt-6">
              <h3 className="font-semibold text-black dark:text-white">Thông tin chuyến xe</h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Tài xế *
                  </label>
                  <select
                    value={selectedDriver}
                    onChange={(e) => setSelectedDriver(e.target.value)}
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
                    Xe * (tất cả xe khả dụng)
                  </label>
                  <select
                    value={selectedVehicle}
                    onChange={(e) => {
                      const vehicleId = e.target.value
                      setSelectedVehicle(vehicleId)
                      
                      // ⭐ Auto-select driver if vehicle has assigned driver
                      const vehicle = vehicles.find(v => v.id === vehicleId)
                      if (vehicle?.current_driver_id) {
                        console.log('🚗 [ASSIGN SOURCE] Auto-selecting driver:', vehicle.current_driver_id)
                        setSelectedDriver(vehicle.current_driver_id)
                      }
                    }}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
                  >
                    <option value="">-- Chọn xe --</option>
                    {vehicles.map((vehicle) => {
                      const driver = drivers.find(d => d.id === vehicle.current_driver_id)
                      return (
                        <option key={vehicle.id} value={vehicle.id}>
                          {vehicle.license_plate} ({vehicle.vehicle_type})
                          {driver ? ` - ${driver.full_name}` : ' - Chưa có tài xế'}
                        </option>
                      )
                    })}
                  </select>
                  {vehicles.length === 0 && (
                    <p className="mt-2 text-sm text-orange-600 dark:text-orange-400 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      Không có xe nào ở trạng thái "idle". Vui lòng kiểm tra trạng thái xe trong hệ thống.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Thời gian lấy hàng
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledPickup}
                    onChange={(e) => setScheduledPickup(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Thời gian giao hàng
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledDelivery}
                    onChange={(e) => setScheduledDelivery(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Ghi chú chuyến xe
                </label>
                <textarea
                  value={tripNotes}
                  onChange={(e) => setTripNotes(e.target.value)}
                  rows={2}
                  placeholder="Ghi chú cho tài xế..."
                  className="w-full px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-zinc-900 border-t border-gray-200 dark:border-white/10 p-6">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 text-black dark:text-white disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || !selectedWarehouse}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
            >
              {loading ? 'Đang xử lý...' : createTrip ? 'Phân kho & Tạo chuyến' : 'Phân kho'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
