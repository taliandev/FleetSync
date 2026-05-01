'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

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
  const router = useRouter()
  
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
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Get user's warehouse
      const userResponse = await fetch('http://localhost:8080/api/auth/profile', {
        credentials: 'include',
      })
      const userData = await userResponse.json()
      const warehouseId = userData.warehouse_ids?.[0]
      
      if (!warehouseId) {
        alert('Bạn chưa được phân công kho')
        router.push('/warehouse/my-inventory')
        return
      }

      // Load warehouse, products, and inventory
      const [warehouseRes, productsRes, inventoryRes] = await Promise.all([
        fetch(`http://localhost:8080/api/warehouses/${warehouseId}`, { credentials: 'include' }),
        fetch('http://localhost:8080/api/products?status=active', { credentials: 'include' }),
        fetch(`http://localhost:8080/api/warehouses/${warehouseId}/inventory`, { credentials: 'include' })
      ])

      const warehouseData = await warehouseRes.json()
      const productsData = await productsRes.json()
      const inventoryData = await inventoryRes.json()

      setWarehouse(warehouseData)
      setProducts(Array.isArray(productsData) ? productsData : productsData.data || [])
      setInventory(Array.isArray(inventoryData) ? inventoryData : inventoryData.data || [])
    } catch (err) {
      console.error('Failed to load data:', err)
      alert('Không thể tải dữ liệu')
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
      alert('Vui lòng chọn sản phẩm')
      return
    }
    
    const quantity = parseInt(formData.quantity)
    if (!quantity || quantity <= 0) {
      alert('Vui lòng nhập số lượng hợp lệ')
      return
    }

    // Check if enough quantity for OUT movement
    if (formData.movement_type === 'out') {
      const inventoryItem = getInventoryItem(formData.product_id)
      if (!inventoryItem || inventoryItem.available_quantity < quantity) {
        alert(`Không đủ hàng trong kho (có sẵn: ${inventoryItem?.available_quantity || 0})`)
        return
      }
    }

    if (!formData.reason.trim()) {
      alert('Vui lòng nhập lý do')
      return
    }

    setSubmitting(true)
    try {
      const userResponse = await fetch('http://localhost:8080/api/auth/profile', {
        credentials: 'include',
      })
      const userData = await userResponse.json()
      const warehouseId = userData.warehouse_ids?.[0]

      const response = await fetch(`http://localhost:8080/api/warehouses/${warehouseId}/inventory/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          product_id: formData.product_id,
          quantity: formData.movement_type === 'in' ? quantity : -quantity,
          reason: formData.reason.trim(),
          notes: formData.reference_number.trim() || undefined,
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to adjust stock')
      }

      const product = getSelectedProduct()
      const typeLabel = {
        in: 'Nhập kho',
        out: 'Xuất kho',
        adjustment: 'Điều chỉnh'
      }[formData.movement_type]

      alert(`${typeLabel} ${quantity} ${product?.unit} ${product?.name} thành công`)
      router.push('/warehouse/my-inventory')
    } catch (err: any) {
      alert(err.message || 'Không thể thực hiện thao tác')
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const selectedProduct = getSelectedProduct()
  const inventoryItem = formData.product_id ? getInventoryItem(formData.product_id) : null

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => router.back()}
          className="text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white mb-4 flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Quay lại
        </button>
        <h1 className="text-2xl font-bold text-black dark:text-white mb-1">
          Điều chỉnh tồn kho
        </h1>
        <p className="text-gray-600 dark:text-gray-400">{warehouse?.name}</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6 space-y-6">
        {/* Movement Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Loại thao tác <span className="text-red-600">*</span>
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
                    ? `border-${type.color}-500 bg-${type.color}-50 dark:bg-${type.color}-900/20`
                    : 'border-gray-300 dark:border-white/10 hover:border-gray-400 dark:hover:border-white/20'
                }`}
              >
                <div className="text-2xl mb-1">{type.icon}</div>
                <div className="text-sm font-medium text-black dark:text-white">{type.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Product Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Sản phẩm <span className="text-red-600">*</span>
          </label>
          <select
            value={formData.product_id}
            onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
            required
            className="w-full px-4 py-3 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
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
            <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Tồn kho hiện tại:</span>
                <span className="text-black dark:text-white font-medium">
                  {inventoryItem.quantity} {selectedProduct?.unit}
                  {inventoryItem.available_quantity !== inventoryItem.quantity && (
                    <span className="text-gray-500 dark:text-gray-400 ml-2">
                      (Khả dụng: {inventoryItem.available_quantity})
                    </span>
                  )}
                </span>
              </div>
            </div>
          )}
          
          {formData.product_id && !inventoryItem && formData.movement_type === 'in' && (
            <div className="mt-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <p className="text-sm text-green-700 dark:text-green-400">
                ✓ Sản phẩm mới - sẽ được thêm vào kho
              </p>
            </div>
          )}
        </div>

        {/* Quantity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Số lượng <span className="text-red-600">*</span>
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
              className="w-full px-4 py-3 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
            />
            {selectedProduct && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
                {selectedProduct.unit}
              </div>
            )}
          </div>
          {selectedProduct?.weight_per_unit && formData.quantity && (
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Trọng lượng: {(parseFloat(formData.quantity) * selectedProduct.weight_per_unit).toFixed(1)} kg
            </p>
          )}
        </div>

        {/* Reference Number */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Số chứng từ
          </label>
          <input
            type="text"
            value={formData.reference_number}
            onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
            placeholder="VD: PO-2024-001, INV-123"
            className="w-full px-4 py-3 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white"
          />
        </div>

        {/* Reason */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Lý do <span className="text-red-600">*</span>
          </label>
          <textarea
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            required
            rows={3}
            placeholder="Nhập lý do nhập/xuất/điều chỉnh kho..."
            className="w-full px-4 py-3 border border-gray-300 dark:border-white/10 rounded-lg bg-white dark:bg-black text-black dark:text-white resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => router.back()}
            disabled={submitting}
            className="flex-1 px-6 py-3 border border-gray-300 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 text-black dark:text-white disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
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
