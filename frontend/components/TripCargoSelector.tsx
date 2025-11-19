'use client'

import { useState, useEffect } from 'react'
import { getProducts, getWarehouseInventory, type Product, type InventoryItem } from '@/lib/api'

interface CargoItem {
  product_id: string
  quantity: number
  notes?: string
}

interface TripCargoSelectorProps {
  warehouseId: string
  vehicleCapacity?: number
  onCargoChange: (items: CargoItem[]) => void
  initialCargo?: CargoItem[]
}

export default function TripCargoSelector({
  warehouseId,
  vehicleCapacity = 0,
  onCargoChange,
  initialCargo = []
}: TripCargoSelectorProps) {
  const [products, setProducts] = useState<Product[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [cargoItems, setCargoItems] = useState<CargoItem[]>(initialCargo)
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState('')
  const [quantity, setQuantity] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    loadData()
  }, [warehouseId])

  useEffect(() => {
    onCargoChange(cargoItems)
  }, [cargoItems])

  const loadData = async () => {
    try {
      setLoading(true)
      const [productsData, inventoryData] = await Promise.all([
        getProducts({ status: 'active' }),
        getWarehouseInventory(warehouseId)
      ])
      setProducts(productsData)
      setInventory(inventoryData)
    } catch (err) {
      console.error('Failed to load data:', err)
    } finally {
      setLoading(false)
    }
  }

  const getProductDetails = (productId: string) => {
    return products.find(p => p.id === productId)
  }

  const getInventoryDetails = (productId: string) => {
    return inventory.find(i => i.product_id === productId)
  }

  const getTotalWeight = () => {
    return cargoItems.reduce((total, item) => {
      const product = getProductDetails(item.product_id)
      if (product?.weight_per_unit) {
        return total + (product.weight_per_unit * item.quantity)
      }
      return total
    }, 0)
  }

  const getLoadPercentage = () => {
    if (!vehicleCapacity) return 0
    const totalWeightKg = getTotalWeight()
    const vehicleCapacityKg = vehicleCapacity * 1000 // Convert tons to kg
    return (totalWeightKg / vehicleCapacityKg) * 100
  }

  const handleAddCargo = () => {
    if (!selectedProduct || !quantity) return

    const qty = parseFloat(quantity)
    const inventoryItem = getInventoryDetails(selectedProduct)
    
    if (!inventoryItem || inventoryItem.available_quantity < qty) {
      alert('Số lượng vượt quá tồn kho khả dụng!')
      return
    }

    const newItem: CargoItem = {
      product_id: selectedProduct,
      quantity: qty,
      notes: notes || undefined
    }

    setCargoItems([...cargoItems, newItem])
    setShowAddModal(false)
    setSelectedProduct('')
    setQuantity('')
    setNotes('')
  }

  const handleRemoveCargo = (index: number) => {
    setCargoItems(cargoItems.filter((_, i) => i !== index))
  }

  const loadPercentage = getLoadPercentage()
  const isOverCapacity = vehicleCapacity > 0 && getTotalWeight() > vehicleCapacity

  if (loading) {
    return <div className="text-gray-400">Đang tải...</div>
  }

  return (
    <div className="space-y-4">
      {/* Header with Load Summary */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Hàng hóa vận chuyển</h3>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
        >
          + Thêm hàng hóa
        </button>
      </div>

      {/* Load Summary */}
      {vehicleCapacity > 0 && (
        <div className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-300">Tải trọng</span>
            <span className={`text-sm font-medium ${isOverCapacity ? 'text-red-400' : 'text-white'}`}>
              {getTotalWeight().toFixed(0)} kg / {vehicleCapacity} tấn ({(getTotalWeight() / 1000).toFixed(2)} tấn)
            </span>
          </div>
          <div className="w-full bg-gray-600 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                isOverCapacity ? 'bg-red-500' : loadPercentage > 80 ? 'bg-yellow-500' : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(loadPercentage, 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-gray-400">{loadPercentage.toFixed(1)}% tải trọng</span>
            {isOverCapacity && (
              <span className="text-xs text-red-400">⚠️ Vượt tải trọng!</span>
            )}
          </div>
        </div>
      )}

      {/* Cargo Items List */}
      {cargoItems.length === 0 ? (
        <div className="text-center py-8 bg-gray-800 rounded-lg border border-gray-700">
          <p className="text-gray-400">Chưa có hàng hóa nào</p>
          <p className="text-sm text-gray-500 mt-1">Nhấn "Thêm hàng hóa" để bắt đầu</p>
        </div>
      ) : (
        <div className="space-y-2">
          {cargoItems.map((item, index) => {
            const product = getProductDetails(item.product_id)
            const inventoryItem = getInventoryDetails(item.product_id)
            const weight = product?.weight_per_unit ? product.weight_per_unit * item.quantity : 0

            return (
              <div
                key={index}
                className="bg-gray-800 rounded-lg p-4 border border-gray-700 hover:border-gray-600 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-white">{product?.name || 'Unknown'}</h4>
                      <span className="text-xs text-gray-400">({product?.code})</span>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-sm">
                      <span className="text-gray-300">
                        Số lượng: <span className="font-medium text-white">{item.quantity} {product?.unit}</span>
                      </span>
                      {weight > 0 && (
                        <span className="text-gray-300">
                          Trọng lượng: <span className="font-medium text-white">{weight.toFixed(1)} kg</span>
                        </span>
                      )}
                      {inventoryItem && (
                        <span className="text-gray-400 text-xs">
                          (Khả dụng: {inventoryItem.available_quantity} {product?.unit})
                        </span>
                      )}
                    </div>
                    {item.notes && (
                      <p className="text-sm text-gray-400 mt-1">Ghi chú: {item.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCargo(index)}
                    className="ml-4 p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add Cargo Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border border-gray-700">
            <h3 className="text-xl font-bold text-white mb-4">Thêm hàng hóa</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Sản phẩm *
                </label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Chọn sản phẩm --</option>
                  {inventory.map((item) => {
                    const product = getProductDetails(item.product_id)
                    return (
                      <option key={item.product_id} value={item.product_id}>
                        {product?.name} - Khả dụng: {item.available_quantity} {product?.unit}
                      </option>
                    )
                  })}
                </select>
              </div>

              {selectedProduct && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Số lượng *
                    </label>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      min="0"
                      step="0.01"
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Nhập số lượng"
                    />
                    {selectedProduct && quantity && (
                      <p className="text-xs text-gray-400 mt-1">
                        Khả dụng: {getInventoryDetails(selectedProduct)?.available_quantity || 0} {getProductDetails(selectedProduct)?.unit}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Ghi chú
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Ghi chú về hàng hóa..."
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false)
                  setSelectedProduct('')
                  setQuantity('')
                  setNotes('')
                }}
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleAddCargo}
                disabled={!selectedProduct || !quantity}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Thêm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
