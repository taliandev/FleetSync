'use client'

import { useState, useEffect } from 'react'
import { Phone, Mail, Smartphone, MessageCircle, CheckCircle2 } from 'lucide-react'

interface ContactSalesModalProps {
  isOpen: boolean
  onClose: () => void
  selectedPlan?: string
}

export default function ContactSalesModal({ isOpen, onClose, selectedPlan }: ContactSalesModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    plan: selectedPlan || '',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  // Update plan when selectedPlan changes
  useEffect(() => {
    if (selectedPlan) {
      setFormData(prev => ({ ...prev, plan: selectedPlan }))
    }
  }, [selectedPlan])

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      // TODO: Call API to send contact request
      // await fetch('/api/contact-sales', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(formData),
      // })

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      setSubmitted(true)
      
      // Don't auto-close - let user close manually
      // User has full control over when to close the modal
    } catch (error) {
      console.error('Error submitting form:', error)
      alert('Có lỗi xảy ra. Vui lòng thử lại sau.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleClose = () => {
    setFormData({
      name: '',
      company: '',
      email: '',
      phone: '',
      plan: '',
      message: '',
    })
    setSubmitted(false)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fadeIn"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl animate-scaleIn">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-8 py-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white">
              <Phone className="h-5 w-5" />
            </div>
            <h2 className="text-3xl font-bold text-black">
              Liên hệ Sales
            </h2>
          </div>
          <p className="text-gray-600 ml-13">
            Để lại thông tin, chúng tôi sẽ liên hệ trong vòng 24h
          </p>
          <button
            onClick={handleClose}
            className="absolute right-6 top-6 rounded-full p-2 hover:bg-gray-100 transition-colors"
            aria-label="Đóng modal"
          >
            <svg className="h-6 w-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-8 py-6">
                  {submitted ? (
                    <div className="py-12 text-center">
                      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
                        <svg
                          className="h-10 w-10 text-green-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </div>
                      <h3 className="mb-2 text-2xl font-bold text-black">
                        Đã gửi thành công!
                      </h3>
                      <p className="text-gray-600 mb-8">
                        Đội ngũ Sales sẽ liên hệ với bạn sớm nhất.
                        <br />
                        Cảm ơn bạn đã quan tâm đến SLog!
                      </p>
                      <button
                        onClick={handleClose}
                        className="px-8 py-3 bg-black text-white rounded-full font-semibold hover:bg-gray-900 transition-colors"
                        aria-label="Đóng modal"
                      >
                        Đóng
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      {/* Quick Contact Info */}
                      <div className="grid grid-cols-2 gap-4 rounded-2xl bg-gray-50 p-6">
                        <a 
                          href="tel:1900xxxx"
                          className="flex items-center gap-3 hover:bg-white rounded-xl p-3 transition-colors group"
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-white group-hover:scale-110 transition-transform">
                            <Smartphone className="h-6 w-6" />
                          </div>
                          <div>
                            <div className="text-sm text-gray-600">Hotline</div>
                            <div className="font-semibold text-black">1900 xxxx</div>
                          </div>
                        </a>
                        <a 
                          href="mailto:sales@slog.com"
                          className="flex items-center gap-3 hover:bg-white rounded-xl p-3 transition-colors group"
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-white group-hover:scale-110 transition-transform">
                            <Mail className="h-6 w-6" />
                          </div>
                          <div>
                            <div className="text-sm text-gray-600">Email</div>
                            <div className="font-semibold text-black">sales@slog.com</div>
                          </div>
                        </a>
                      </div>

                      {/* Form Fields */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Họ tên <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 focus:border-black focus:outline-none transition-all duration-200 hover:border-gray-300"
                            placeholder="Nguyễn Văn A"
                          />
                        </div>
                        <div>
                          <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Công ty
                          </label>
                          <input
                            type="text"
                            value={formData.company}
                            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                            className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 focus:border-black focus:outline-none transition-all duration-200 hover:border-gray-300"
                            placeholder="Tên công ty"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Email <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 focus:border-black focus:outline-none transition-all duration-200 hover:border-gray-300"
                            placeholder="email@example.com"
                          />
                        </div>
                        <div>
                          <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Số điện thoại <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="tel"
                            required
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 focus:border-black focus:outline-none transition-all duration-200 hover:border-gray-300"
                            placeholder="0912345678"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                          Gói quan tâm
                        </label>
                        <select
                          value={formData.plan}
                          onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
                          className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 focus:border-black focus:outline-none transition-all duration-200 bg-white cursor-pointer hover:border-gray-300 appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:20px] bg-[right_12px_center] bg-no-repeat pr-12"
                        >
                          <option value="">Chọn gói</option>
                          <option value="starter">Starter - Dành cho doanh nghiệp nhỏ</option>
                          <option value="pro">Pro - Dành cho doanh nghiệp vừa</option>
                          <option value="enterprise">Enterprise - Dành cho tập đoàn</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                          Nội dung
                        </label>
                        <textarea
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          rows={4}
                          className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 focus:border-black focus:outline-none transition-all duration-200 hover:border-gray-300 resize-none"
                          placeholder="Tôi muốn tìm hiểu về..."
                        />
                      </div>

                      {/* Benefits */}
                      <div className="rounded-2xl bg-gray-50 p-6">
                        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-black">
                          <MessageCircle className="h-5 w-5" />
                          Tại sao chọn SLog?
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                            Quản lý chuyến đi thông minh
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                            Theo dõi GPS thời gian thực
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                            Tối ưu chi phí nhiên liệu
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                            Báo cáo chi tiết & phân tích
                          </div>
                        </div>
                      </div>
                   
                      {/* Submit Button */}
                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={onClose}
                          className="flex-1 rounded-full border-2 border-gray-300 py-4 font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                          disabled={submitting}
                        >
                          Đóng
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="flex-1 rounded-full bg-black py-4 font-semibold text-white hover:bg-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {submitting ? (
                            <span className="flex items-center justify-center gap-2">
                              <svg
                                className="h-5 w-5 animate-spin"
                                fill="none"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                />
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                              </svg>
                              Đang gửi...
                            </span>
                          ) : (
                            'Gửi yêu cầu'
                          )}
                        </button>
                      </div>
                    </form>
          )}
        </div>
      </div>

      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { 
            opacity: 0;
            transform: scale(0.95);
          }
          to { 
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        .animate-scaleIn {
          animation: scaleIn 0.3s ease-out;
        }
        
        /* Custom select dropdown styles */
        select option {
          padding: 12px 16px;
          background-color: white;
          color: #000;
          font-size: 15px;
        }
        
        select option:hover {
          background-color: #f3f4f6;
        }
        
        select option:checked {
          background-color: #000;
          color: #fff;
          font-weight: 600;
        }
        
        /* Smooth transitions for all inputs */
        input:hover,
        textarea:hover,
        select:hover {
          border-color: #9ca3af !important;
        }
        
        input:focus,
        textarea:focus,
        select:focus {
          border-color: #000 !important;
          box-shadow: 0 0 0 3px rgba(0, 0, 0, 0.05);
        }
      `}</style>
    </div>
  )
}
