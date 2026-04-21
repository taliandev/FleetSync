'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createProduct } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

export default function CreateProductPage() {
  const router = useRouter()
  const { toasts, removeToast, success, error } = useToast()
  
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    category: '',
    unit: 'piece',
    unit_price: '',
    min_stock_level: '10',
    max_stock_level: '',
  })

  const units = [
    { value: 'piece', label: 'Cái/Chiếc' },
    { value: 'box', label: 'Hộp/Thùng' },
    { value: 'pallet', label: 'Pallet' },
    { value: 'kg', label: 'Kilogram (kg)' },
    { value: 'gram', label: 'Gram (g)' },
    { value: 'ton', label: 'Tấn' },
    { value: 'liter', label: 'Lít (L)' },
    { value: 'ml', label: 'Mililít (ml)' },
    { value: 'meter', label: 'Mét (m)' },
    { value: 'cm', label: 'Centimet (cm)' },
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.name.trim()) {
      error('Vui lòng nhập tên sản phẩm')
      return
    }
    if (!formData.code.trim()) {
      error('Vui lòng nhập mã sản phẩm')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        name: formData.name,
        code: formData.code.toUpperCase(),
        description: formData.description || null,
        category: formData.category || null,
        unit: formData.unit,
        unit_price: formData.unit_price ? parseFloat(formData.unit_price) : null,
        min_stock_level: parseInt(formData.min_stock_level) || 0,
        max_stock_level: formData.max_stock_level ? parseInt(formData.max_stock_level) : null,
      }
      
      await createProduct(payload)
      success('Tạo sản phẩm thành công')
      setTimeout(() => {
        router.push('/warehouse/products')
      }, 1500)
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể tạo sản phẩm')
      setSubmitting(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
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
            <h1 className="text-3xl font-bold text-black dark:text-white">Thêm sản phẩm mới</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Điền thông tin sản phẩm</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Tên sản phẩm <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="VD: Laptop Dell XPS 13"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Mã sản phẩm <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="code"
                value={formData.code}
                onChange={handleChange}
                required
                placeholder="VD: LAPTOP-001"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white uppercase"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Mã duy nhất để nhận diện sản phẩm
              </p>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Mô tả
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              placeholder="Mô tả chi tiết về sản phẩm..."
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white resize-none"
            />
          </div>

          {/* Category & Unit */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Danh mục
              </label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleChange}
                placeholder="VD: Electronics, Accessories"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Đơn vị tính <span className="text-red-500">*</span>
              </label>
              <select
                name="unit"
                value={formData.unit}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              >
                {units.map((unit) => (
                  <option key={unit.value} value={unit.value}>
                    {unit.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Price */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Giá đơn vị (VNĐ)
            </label>
            <input
              type="number"
              name="unit_price"
              value={formData.unit_price}
              onChange={handleChange}
              min="0"
              step="1000"
              placeholder="VD: 25000000"
              className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Giá tham khảo cho mục đích tính toán
            </p>
          </div>

          {/* Stock Levels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Mức tồn kho tối thiểu <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="min_stock_level"
                value={formData.min_stock_level}
                onChange={handleChange}
                required
                min="0"
                placeholder="VD: 10"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Cảnh báo khi tồn kho dưới mức này
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-black dark:text-white mb-2">
                Mức tồn kho tối đa
              </label>
              <input
                type="number"
                name="max_stock_level"
                value={formData.max_stock_level}
                onChange={handleChange}
                min="0"
                placeholder="VD: 100"
                className="w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Cảnh báo khi tồn kho vượt mức này
              </p>
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-semibold text-blue-900 dark:text-blue-300">Lưu ý</p>
                <ul className="text-sm text-blue-700 dark:text-blue-400 mt-1 space-y-1">
                  <li>• Mã sản phẩm phải là duy nhất trong hệ thống</li>
                  <li>• Mức tồn kho tối thiểu dùng để cảnh báo low stock</li>
                  <li>• Sau khi tạo, bạn có thể thêm tồn kho vào từng kho</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4 pt-4 border-t border-gray-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={submitting}
              className="px-6 py-3 border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white hover:bg-gray-50 dark:hover:bg-white/5 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-6 py-3 bg-white dark:bg-white text-black dark:text-black rounded-lg hover:bg-gray-100 dark:hover:bg-gray-200 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-black"></div>
                  Đang tạo...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Tạo sản phẩm
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
