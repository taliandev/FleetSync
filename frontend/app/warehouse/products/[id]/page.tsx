'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { getProduct, deleteProduct } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

export default function ProductDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { toasts, removeToast, success, error } = useToast()
  
  const [loading, setLoading] = useState(true)
  const [product, setProduct] = useState<any>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadProduct()
  }, [params.id])

  const loadProduct = async () => {
    try {
      const data = await getProduct(params.id as string)
      setProduct(data)
    } catch (err) {
      error('Không thể tải thông tin sản phẩm')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await deleteProduct(params.id as string)
      success('Xóa sản phẩm thành công')
      setTimeout(() => {
        router.push('/warehouse/products')
      }, 1500)
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể xóa sản phẩm')
      setDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-gray-500">Không tìm thấy sản phẩm</p>
        <button
          onClick={() => router.push('/warehouse/products')}
          className="px-6 py-3 bg-white text-black rounded-lg hover:bg-gray-100 font-medium"
        >
          Quay lại danh sách
        </button>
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

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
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
              <h1 className="text-3xl font-bold text-black dark:text-white">{product.name}</h1>
              <p className="text-gray-500 dark:text-gray-400 mt-1">Mã: {product.code}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push(`/warehouse/products/${product.id}/edit`)}
              className="px-6 py-3 bg-white dark:bg-white text-black rounded-lg hover:bg-gray-100 font-medium transition-colors"
            >
              Chỉnh sửa
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-6 py-3 border border-red-500 text-red-500 rounded-lg hover:bg-red-500/10 font-medium transition-colors"
            >
              Xóa
            </button>
          </div>
        </div>

        {/* Product Info */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm space-y-6">
          <div>
            <h2 className="text-xl font-bold text-black dark:text-white mb-4">Thông tin sản phẩm</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Tên sản phẩm</p>
                <p className="text-base font-semibold text-black dark:text-white">{product.name}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Mã sản phẩm</p>
                <p className="text-base font-semibold text-black dark:text-white">{product.code}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Danh mục</p>
                <p className="text-base font-semibold text-black dark:text-white">{product.category || '—'}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Đơn vị</p>
                <p className="text-base font-semibold text-black dark:text-white">{product.unit}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Giá đơn vị</p>
                <p className="text-base font-semibold text-black dark:text-white">
                  {product.unit_price ? `${product.unit_price.toLocaleString()} VNĐ` : '—'}
                </p>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Trạng thái</p>
                <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                  product.status === 'active' 
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
                }`}>
                  {product.status === 'active' ? 'Hoạt động' : 'Ngừng hoạt động'}
                </span>
              </div>
            </div>
          </div>

          {product.description && (
            <div className="pt-6 border-t border-gray-200 dark:border-white/10">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Mô tả</p>
              <p className="text-base text-black dark:text-white">{product.description}</p>
            </div>
          )}

          <div className="pt-6 border-t border-gray-200 dark:border-white/10">
            <h3 className="text-lg font-bold text-black dark:text-white mb-4">Quản lý tồn kho</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Tồn kho tối thiểu</p>
                <p className="text-base font-semibold text-black dark:text-white">
                  {product.min_stock_level || 0} {product.unit}
                </p>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Tồn kho tối đa</p>
                <p className="text-base font-semibold text-black dark:text-white">
                  {product.max_stock_level || '—'} {product.max_stock_level ? product.unit : ''}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-200 dark:border-white/10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div>
                <p className="text-gray-500 dark:text-gray-400 mb-1">Ngày tạo</p>
                <p className="text-black dark:text-white">
                  {new Date(product.created_at).toLocaleString('vi-VN')}
                </p>
              </div>
              
              <div>
                <p className="text-gray-500 dark:text-gray-400 mb-1">Cập nhật lần cuối</p>
                <p className="text-black dark:text-white">
                  {new Date(product.updated_at).toLocaleString('vi-VN')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 max-w-md w-full border border-gray-200 dark:border-white/10">
            <h3 className="text-xl font-bold text-black dark:text-white mb-4">Xác nhận xóa</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Bạn có chắc chắn muốn xóa sản phẩm "{product.name}"? Hành động này sẽ đặt sản phẩm về trạng thái không hoạt động.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="flex-1 px-6 py-3 border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white hover:bg-gray-50 dark:hover:bg-white/5 font-medium transition-colors disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Đang xóa...
                  </>
                ) : (
                  'Xóa'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
