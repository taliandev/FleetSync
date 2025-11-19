'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getWarehouse, getProducts, addInventoryItem, type Product } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

export default function AddInventoryPage() {
  const params = useParams()
  const router = useRouter()
  const warehouseId = params.id as string
  const { toasts, removeToast, success, error } = useToast()
  
  const [warehouse, setWarehouse] = useState<any>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  
  const [formData, setFormData] = useState({
    product_id: '',
    quantity: '',
    min_stock_level: '',
    max_stock_level: '',
    location: '',
  })

  useEffect(() => {
    loadData()
  }, [warehouseId])

  const loadData = async () => {
    try {
      setLoading(true)
      const [warehouseData, productsData] = await Promise.all([
        getWarehouse(warehouseId),
        getProducts({ status: 'active' })
      ])
      setWarehouse(warehouseData)
      setProducts(productsData)
    } catch (err) {
      error('Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.product_id) {
      error('Vui lòng chọn sản phẩm')
      return
    }
    
    const quantity = parseInt(formData.quantity)
    if (isNaN(quantity) || quantity < 0) {
      error('Số lượng không hợp lệ')
      return
    }

    const minStock = parseInt(formData.min_stock_level)
    if (isNaN(minStock) || minStock < 0) {
      error('Mức tồn tối thiểu không hợp lệ')
      return
    }

    const maxStock = formData.max_stock_level ? parseInt(formData.max_stock_level) : null
    if (maxStock !== null && (isNaN(maxStock) || maxStock < minStock)) {
      error('Mức tồn tối đa phải lớn hơn mức tối thiểu')
      return
    }

    setSubmitting(true)
    try {
      await addInventoryItem(warehouseId, {
        product_id: formData.product_id,
        quantity,
        min_stock_level: minStock,
        max_stock_level: maxStock,
        location: formData.location || undefined,
      })
      
      const product = products.find(p => p.id === formData.product_id)
      success(`Đã thêm ${product?.name} vào kho`)
      
      setTimeout(() => {
        router.push(`/manager/warehouses/${warehouseId}/inventory`)
      }, 1500)
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể thêm sản phẩm vào kho')
      setSubmitting(false)
    }
  }

  const selectedProduct = products.find(p => p.id === formData.product_id)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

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

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">Thêm sản phẩm vào kho</h1>
            <p className="text-gray-400 mt-1">{warehouse?.name}</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-gray-800 rounded-lg p-6 border border-gray-700 space-y-6">
          {/* Product Selection */}
          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              Sản phẩm <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.product_id}
              onChange={(e) => {
                const product = products.find(p => p.id === e.target.value)
                setFormData({
                  ...formData,
                  product_id: e.target.value,
                  min_stock_level: product?.min_stock_level?.toString() || '100',
                  max_stock_level: product?.max_stock_level?.toString() || '',
                })
              }}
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
            {products.length === 0 && (
              <p className="text-sm text-yellow-500 mt-1">
                Chưa có sản phẩm nào. Vui lòng tạo sản phẩm trước.
              </p>
            )}
          </div>

          {/* Product Info */}
          {selectedProduct && (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Mã sản phẩm</p>
                  <p className="text-white font-medium">{selectedProduct.code}</p>
                </div>
                <div>
                  <p className="text-gray-400">Đơn vị</p>
                  <p className="text-white font-medium">{selectedProduct.unit}</p>
                </div>
                {selectedProduct.weight_per_unit && (
                  <div>
                    <p className="text-gray-400">Trọng lượng/đơn vị</p>
                    <p className="text-white font-medium">{selectedProduct.weight_per_unit} kg</p>
                  </div>
                )}
                {selectedProduct.category && (
                  <div>
                    <p className="text-gray-400">Danh mục</p>
                    <p className="text-white font-medium">{selectedProduct.category}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              Số lượng ban đầu <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              min="0"
              step="1"
              required
              placeholder="Nhập số lượng..."
              className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-sm text-gray-400 mt-1">
              Số lượng sản phẩm hiện có trong kho
            </p>
          </div>

          {/* Stock Levels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-white mb-2">
                Mức tồn tối thiểu <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.min_stock_level}
                onChange={(e) => setFormData({ ...formData, min_stock_level: e.target.value })}
                min="0"
                step="1"
                required
                placeholder="VD: 100"
                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-sm text-gray-400 mt-1">
                Cảnh báo khi tồn kho thấp hơn mức này
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-white mb-2">
                Mức tồn tối đa
              </label>
              <input
                type="number"
                value={formData.max_stock_level}
                onChange={(e) => setFormData({ ...formData, max_stock_level: e.target.value })}
                min="0"
                step="1"
                placeholder="VD: 5000"
                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-sm text-gray-400 mt-1">
                Cảnh báo khi tồn kho cao hơn mức này
              </p>
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              Vị trí trong kho
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="VD: Kệ A1, Dãy 3..."
              className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-sm text-gray-400 mt-1">
              Vị trí lưu trữ sản phẩm trong kho (tùy chọn)
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4 pt-4 border-t border-gray-700">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={submitting}
              className="px-6 py-3 border border-gray-600 rounded-lg text-white hover:bg-gray-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || !formData.product_id}
              className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Đang thêm...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Thêm vào kho
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
