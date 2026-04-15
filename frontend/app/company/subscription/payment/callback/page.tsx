'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'

export default function PaymentCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<'processing' | 'success' | 'failed'>('processing')
  const [message, setMessage] = useState('Đang xử lý thanh toán...')

  useEffect(() => {
    handleCallback()
  }, [])

  const handleCallback = async () => {
    try {
      // Get all query parameters from VNPay
      const params = new URLSearchParams(searchParams.toString())
      
      // Check VNPay response code
      const responseCode = params.get('vnp_ResponseCode')
      const txnRef = params.get('vnp_TxnRef') // This is our payment_id
      
      if (responseCode === '00') {
        // Payment successful
        setStatus('success')
        setMessage('Thanh toán thành công!')
        
        // Wait 2 seconds then redirect
        setTimeout(() => {
          router.push('/company/subscription?payment=success')
        }, 2000)
      } else {
        // Payment failed
        setStatus('failed')
        setMessage(getErrorMessage(responseCode))
        
        // Wait 3 seconds then redirect
        setTimeout(() => {
          router.push('/company/subscription?payment=failed')
        }, 3000)
      }
    } catch (error) {
      console.error('Payment callback error:', error)
      setStatus('failed')
      setMessage('Có lỗi xảy ra khi xử lý thanh toán')
      
      setTimeout(() => {
        router.push('/company/subscription?payment=error')
      }, 3000)
    }
  }

  const getErrorMessage = (code: string | null): string => {
    const errorMessages: Record<string, string> = {
      '07': 'Giao dịch bị nghi ngờ gian lận',
      '09': 'Thẻ chưa đăng ký dịch vụ Internet Banking',
      '10': 'Xác thực thông tin thẻ không đúng quá 3 lần',
      '11': 'Đã hết hạn chờ thanh toán',
      '12': 'Thẻ bị khóa',
      '13': 'Sai mật khẩu xác thực giao dịch (OTP)',
      '24': 'Khách hàng hủy giao dịch',
      '51': 'Tài khoản không đủ số dư',
      '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày',
      '75': 'Ngân hàng thanh toán đang bảo trì',
      '79': 'Giao dịch vượt quá số lần nhập sai mật khẩu',
      '99': 'Lỗi không xác định'
    }
    
    return errorMessages[code || ''] || 'Thanh toán thất bại'
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-black p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-lg p-8 max-w-md w-full text-center">
        {status === 'processing' && (
          <>
            <Loader2 className="w-16 h-16 animate-spin text-purple-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-black dark:text-white mb-2">
              Đang xử lý...
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              {message}
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-2">
              Thành công!
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {message}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Đang chuyển hướng...
            </p>
          </>
        )}

        {status === 'failed' && (
          <>
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-10 h-10 text-red-600 dark:text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-2">
              Thất bại
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {message}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Đang chuyển hướng về trang subscription...
            </p>
          </>
        )}
      </div>
    </div>
  )
}
