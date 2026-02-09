'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'
import Link from 'next/link'

export default function PaymentCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<'processing' | 'success' | 'failed'>('processing')
  const [message, setMessage] = useState('')

  useEffect(() => {
    // Get VNPay response parameters
    const vnp_ResponseCode = searchParams.get('vnp_ResponseCode')
    const vnp_TransactionStatus = searchParams.get('vnp_TransactionStatus')
    const vnp_TxnRef = searchParams.get('vnp_TxnRef')
    const vnp_Amount = searchParams.get('vnp_Amount')

    // Check if payment was successful
    if (vnp_ResponseCode === '00' && vnp_TransactionStatus === '00') {
      setStatus('success')
      setMessage('Thanh toán thành công!')
      
      // Redirect to subscription page after 3 seconds
      setTimeout(() => {
        router.push('/company/subscription?payment=success')
      }, 3000)
    } else {
      setStatus('failed')
      setMessage(getErrorMessage(vnp_ResponseCode || '99'))
    }
  }, [searchParams, router])

  const getErrorMessage = (code: string) => {
    const errorMessages: Record<string, string> = {
      '07': 'Giao dịch thành công nhưng đáng ngờ (liên quan đến gian lận)',
      '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking',
      '10': 'Xác thực thông tin không đúng quá 3 lần',
      '11': 'Đã hết hạn chờ thanh toán',
      '12': 'Thẻ/Tài khoản bị khóa',
      '13': 'Mật khẩu xác thực giao dịch không đúng',
      '24': 'Khách hàng hủy giao dịch',
      '51': 'Tài khoản không đủ số dư',
      '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày',
      '75': 'Ngân hàng thanh toán đang bảo trì',
      '79': 'Nhập sai mật khẩu thanh toán quá số lần quy định',
      '99': 'Lỗi không xác định'
    }

    return errorMessages[code] || 'Giao dịch thất bại'
  }

  const formatAmount = (amount: string) => {
    const amountNumber = parseInt(amount) / 100 // VNPay returns amount * 100
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(amountNumber)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-zinc-950 p-4">
      <div className="max-w-md w-full">
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-8 text-center">
          {status === 'processing' && (
            <>
              <Loader2 className="w-16 h-16 animate-spin text-purple-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-black dark:text-white mb-2">
                Đang xử lý thanh toán...
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Vui lòng đợi trong giây lát
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-2xl font-bold text-black dark:text-white mb-2">
                Thanh toán thành công!
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {message}
              </p>

              {searchParams.get('vnp_Amount') && (
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg mb-6">
                  <p className="text-sm text-green-900 dark:text-green-300">
                    <strong>Số tiền:</strong> {formatAmount(searchParams.get('vnp_Amount')!)}
                  </p>
                  {searchParams.get('vnp_TxnRef') && (
                    <p className="text-sm text-green-900 dark:text-green-300 mt-1">
                      <strong>Mã giao dịch:</strong> {searchParams.get('vnp_TxnRef')}
                    </p>
                  )}
                </div>
              )}

              <p className="text-sm text-gray-500 dark:text-gray-500">
                Đang chuyển hướng về trang subscription...
              </p>
            </>
          )}

          {status === 'failed' && (
            <>
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="w-10 h-10 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-2xl font-bold text-black dark:text-white mb-2">
                Thanh toán thất bại
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {message}
              </p>

              {searchParams.get('vnp_ResponseCode') && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg mb-6">
                  <p className="text-sm text-red-900 dark:text-red-300">
                    <strong>Mã lỗi:</strong> {searchParams.get('vnp_ResponseCode')}
                  </p>
                  {searchParams.get('vnp_TxnRef') && (
                    <p className="text-sm text-red-900 dark:text-red-300 mt-1">
                      <strong>Mã tham chiếu:</strong> {searchParams.get('vnp_TxnRef')}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-3">
                <Link
                  href="/company/subscription"
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors"
                >
                  Quay lại Subscription
                </Link>
                <button
                  onClick={() => router.back()}
                  className="w-full py-3 border border-gray-300 dark:border-gray-700 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-black transition-colors"
                >
                  Thử lại
                </button>
              </div>
            </>
          )}
        </div>

        {status !== 'processing' && (
          <p className="text-center text-sm text-gray-500 dark:text-gray-500 mt-4">
            Nếu có vấn đề, vui lòng liên hệ support
          </p>
        )}
      </div>
    </div>
  )
}
