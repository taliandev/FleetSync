'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import { getInvoices, type Invoice } from '@/lib/api'
import {
  Loader2,
  CreditCard,
  Building2,
  Smartphone,
  ArrowRight,
  AlertCircle,
  CheckCircle
} from 'lucide-react'
import Link from 'next/link'

interface PaymentProvider {
  id: string
  name: string
  code: string
  provider_type: string
  supported_currencies: string[]
  supported_methods: string[]
}

export default function PaymentPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuthStore()
  const invoiceId = searchParams.get('invoice_id')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [providers, setProviders] = useState<PaymentProvider[]>([])
  const [selectedProvider, setSelectedProvider] = useState<string>('vnpay')
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [invoiceId, user])

  const loadData = async () => {
    if (!invoiceId || !user?.company_id) return

    try {
      setLoading(true)
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'
      
      // Load invoice
      const invoicesResponse = await fetch(`${apiUrl}/invoices?company_id=${user.company_id}`, {
        credentials: 'include' // Send cookies
      })
      if (invoicesResponse.ok) {
        const invoices = await invoicesResponse.json()
        const foundInvoice = invoices.find((inv: Invoice) => inv.id === invoiceId)
        setInvoice(foundInvoice || null)
      }

      // Load payment providers
      const providersResponse = await fetch(`${apiUrl}/payment-providers`, {
        credentials: 'include' // Send cookies
      })
      if (providersResponse.ok) {
        const providersData = await providersResponse.json()
        setProviders(providersData)
      }
    } catch (error) {
      console.error('Failed to load data:', error)
      setError('Failed to load payment information')
    } finally {
      setLoading(false)
    }
  }

  const handlePayment = async () => {
    if (!invoice || !selectedProvider) return

    setSubmitting(true)
    setError('')

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'
      
      const response = await fetch(`${apiUrl}/invoices/${invoice.id}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Send cookies
        body: JSON.stringify({
          provider_code: selectedProvider,
          return_url: `${window.location.origin}/company/subscription/payment/callback`
        })
      })

      const data = await response.json()

      if (response.ok && data.payment_url) {
        window.location.href = data.payment_url
      } else {
        setError(data.error || 'Failed to initiate payment')
      }
    } catch (error) {
      setError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(price)
  }

  const getProviderIcon = (code: string) => {
    switch (code) {
      case 'vnpay':
        return <CreditCard className="w-6 h-6" />
      case 'momo':
        return <Smartphone className="w-6 h-6" />
      case 'bank_transfer':
        return <Building2 className="w-6 h-6" />
      default:
        return <CreditCard className="w-6 h-6" />
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          Invoice not found
        </p>
        <Link
          href="/company/subscription"
          className="text-purple-600 hover:text-purple-700 font-semibold"
        >
          Back to Subscription
        </Link>
      </div>
    )
  }

  if (invoice.status === 'paid') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-8 text-center">
          <CheckCircle className="w-16 h-16 text-green-600 dark:text-green-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-black dark:text-white mb-2">
            Invoice Already Paid
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            This invoice has already been paid on {new Date(invoice.paid_date!).toLocaleDateString('vi-VN')}
          </p>
          <Link
            href="/company/subscription"
            className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold"
          >
            Back to Subscription
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/company/subscription"
          className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white mb-4"
        >
          ← Back to Subscription
        </Link>
        <h1 className="text-3xl font-bold text-black dark:text-white">
          Thanh toán hóa đơn
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Chọn phương thức thanh toán
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left: Invoice Details */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">
            Chi tiết hóa đơn
          </h2>

          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">Số hóa đơn</span>
              <span className="font-semibold text-black dark:text-white">
                {invoice.invoice_number}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">Ngày phát hành</span>
              <span className="font-semibold text-black dark:text-white">
                {new Date(invoice.issue_date).toLocaleDateString('vi-VN')}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">Hạn thanh toán</span>
              <span className="font-semibold text-black dark:text-white">
                {new Date(invoice.due_date).toLocaleDateString('vi-VN')}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
              <span className="font-semibold text-black dark:text-white">
                {formatPrice(invoice.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">VAT ({invoice.tax_rate}%)</span>
              <span className="font-semibold text-black dark:text-white">
                {formatPrice(invoice.tax_amount)}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg px-3">
              <span className="font-semibold text-black dark:text-white">Tổng cộng</span>
              <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {formatPrice(invoice.total)}
              </span>
            </div>
          </div>

          {invoice.description && (
            <div className="p-4 bg-gray-50 dark:bg-black rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Mô tả:</strong> {invoice.description}
              </p>
            </div>
          )}
        </div>

        {/* Right: Payment Method Selection */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">
            Phương thức thanh toán
          </h2>

          <div className="space-y-3 mb-6">
            {providers.map((provider) => (
              <button
                key={provider.id}
                onClick={() => setSelectedProvider(provider.code)}
                className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                  selectedProvider === provider.code
                    ? 'border-purple-600 bg-purple-50 dark:bg-purple-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-purple-300 dark:hover:border-purple-700'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-lg ${
                    selectedProvider === provider.code
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 dark:bg-black text-gray-600 dark:text-gray-400'
                  }`}>
                    {getProviderIcon(provider.code)}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-black dark:text-white">
                      {provider.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {provider.provider_type === 'gateway' && 'Payment Gateway'}
                      {provider.provider_type === 'wallet' && 'E-Wallet'}
                      {provider.provider_type === 'bank' && 'Bank Transfer'}
                    </p>
                  </div>
                  {selectedProvider === provider.code && (
                    <CheckCircle className="w-6 h-6 text-purple-600" />
                  )}
                </div>
              </button>
            ))}
          </div>

          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg mb-6">
            <p className="text-sm text-blue-900 dark:text-blue-300">
              ℹ️ Bạn sẽ được chuyển đến trang thanh toán của {providers.find(p => p.code === selectedProvider)?.name || 'payment provider'} để hoàn tất giao dịch.
            </p>
          </div>

          <button
            onClick={handlePayment}
            disabled={submitting || !selectedProvider}
            className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                Thanh toán {formatPrice(invoice.total)}
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>

          <p className="text-xs text-center text-gray-500 dark:text-gray-500 mt-4">
            Giao dịch được bảo mật bởi SSL encryption
          </p>
        </div>
      </div>
    </div>
  )
}
