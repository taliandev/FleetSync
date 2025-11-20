'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getWarehouse, getProducts, adjustStock, getWarehouseInventory } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

interface Product {
  id: string
  name: string
  code: string
  unit: string
  category?: string
  weight_per_unit?: number
}

interface InventoryItem {
  product_id: string
  quantity: number
  available_quantity: number
}

export default function AdjustInventoryPage() {
  const params = useParams()
  const router = useRouter()
  const warehouseId = params.id as string
  const { toasts, removeToast, success, error } = useToast()
  
  const [warehouse, setWarehouse] = useState<any>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  
  const [formData, setFormData] = useState({
    product_id: '',
    movement_type: 'in', // in, out, adjustment
    quantity: '',
    reason: '',
    reference_number: '',
  })

  useEffect(() => {
    loadData()
  }, [warehouseId])

  const loadData = async () => {
    try {
      setLoading(true)
      const [warehouseData, productsData, inventoryData] = await Promise.all([
        getWarehouse(warehouseId),
        getProducts({ status: 'active' }),
        getWarehouseInventory(warehouseId)
      ])
      setWarehouse(warehouseData)
      setProducts(productsData)
      setInventory(inventoryData)
    } catch (err) {
      error('Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  const getInventoryItem = (productId: string) => {
    return inventory.find(item => item.product_id === productId)
  }

  const getSelectedProduct = () => {
    return products.find(p => p.id === formData.product_id)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.product_id) {
      error('Vui lòng chọn sản phẩm')
      return
    }
    
    const quantity = parseInt(formData.quantity)
    if (!quantity || quantity <= 0) {
      error('Vui lòng nhập số lượng hợp lệ')
      return
    }

    // Check if enough quantity for OUT movement
    if (formData.movement_type === 'out') {
      const inventoryItem = getInventoryItem(formData.product_id)
      if (!inventoryItem || inventoryItem.available_quantity < quantity) {
        error(`Không đủ hàng trong kho (có sẵn: ${inventoryItem?.available_quantity || 0})`)
        return
      }
    }

    if (!formData.reason.trim()) {
      error('Vui lòng nhập lý do')
      return
    }

    setSubmitting(true)
    try {
      await adjustStock(warehouseId, {
        product_id: formData.product_id,
        quantity_change: formData.movement_type === 'in' ? quantity : -quantity,
        movement_type: formData.movement_type,
        reason: formData.reason.trim(),
        reference_number: formData.reference_number.trim() || undefined,
      })

      const product = getSelectedProduct()
      const typeLabel = {
        in: 'Nhập kho',
        out: 'Xuất kho',
        adjustment: 'Điều chỉnh'
      }[formData.movement_type]

      success(`${typeLabel} ${quantity} ${product?.unit} ${product?.name} thành công`)
      
      setTimeout(() => {
        router.push(`/manager/warehouses/${warehouseId}/inventory`)
      }, 1500)
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể thực hiện thao tác')
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  const selectedProduct = getSelectedProduct()
  const inventoryItem = formData.product_id ? getInventoryItem(formData.product_id) : null

  return (
    <div className="p-6 max-w-3xl mx-auto">
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}

      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => router.back()}
          className="text-gray-400 hover:text-white mb-4 flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Quay lại
        </button>
        <h1 className="text-2xl font-bold text-white mb-1">
          Điều chỉnh tồn kho
        </h1>
        <p className="text-gray-400">{warehouse?.name}</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-gray-800 rounded-lg p-6 border border-gray-700 space-y-6">
        {/* Movement Type */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Loại thao tác <span className="text-red-400">*</span>
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { value: 'in', label: 'Nhập kho', icon: '📥', color: 'green' },
              { value: 'out', label: 'Xuất kho', icon: '📤', color: 'red' },
              { value: 'adjustment', label: 'Điều chỉnh', icon: '⚙️', color: 'yellow' }
            ].map(type => (
              <button
                key={type.value}
                type="button"
                onClick={() => setFormData({ ...formData, movement_type: type.value })}
                className={`p-4 rounded-lg border-2 transition-all ${
                  formData.movement_type === type.value
                    ? `border-${type.color}-500 bg-${type.color}-500/10`
                    : 'border-gray-700 hover:border-gray-600'
                }`}
              >
                <div className="text-2xl mb-1">{type.icon}</div>
                <div className="text-sm font-medium text-white">{type.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Product Selection */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Sản phẩm <span className="text-red-400">*</span>
          </label>
          <select
            value={formData.product_id}
            onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
            required
            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Chọn sản phẩm --</option>
            {products.map(product => (
              <option key={product.id} value={product.id}>
                {product.name} ({product.code}) - {product.unit}
              </option>
            ))}
          </select>
          
          {/* Current Stock Info */}
          {inventoryItem && (
            <div className="mt-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">Tồn kho hiện tại:</span>
                <span className="text-white font-medium">
                  {inventoryItem.quantity} {selectedProduct?.unit}
                  {inventoryItem.available_quantity !== inventoryItem.quantity && (
                    <span className="text-gray-400 ml-2">
                      (Khả dụng: {inventoryItem.available_quantity})
                    </span>
                  )}
                </span>
              </div>
            </div>
          )}
          
          {formData.product_id && !inventoryItem && formData.movement_type === 'in' && (
            <div className="mt-2 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
              <p className="text-sm text-green-400">
                ✓ Sản phẩm mới - sẽ được thêm vào kho
              </p>
            </div>
          )}
        </div>

        {/* Quantity */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Số lượng <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <input
              type="number"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              min="1"
              step="1"
              required
              placeholder="Nhập số lượng"
              className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {selectedProduct && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                {selectedProduct.unit}
              </div>
            )}
          </div>
          {selectedProduct?.weight_per_unit && formData.quantity && (
            <p className="mt-2 text-sm text-gray-400">
              Trọng lượng: {(parseFloat(formData.quantity) * selectedProduct.weight_per_unit).toFixed(1)} kg
            </p>
          )}
        </div>

        {/* Reference Number */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Số chứng từ
          </label>
          <input
            type="text"
            value={formData.reference_number}
            onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
            placeholder="VD: PO-2024-001, INV-123"
            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Reason */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Lý do <span className="text-red-400">*</span>
          </label>
          <textarea
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            required
            rows={3}
            placeholder="Nhập lý do nhập/xuất/điều chỉnh kho..."
            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t border-gray-700">
          <button
            type="button"
            onClick={() => router.back()}
            disabled={submitting}
            className="flex-1 px-6 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Đang xử lý...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Xác nhận
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
