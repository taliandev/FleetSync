'use client'

import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import {
  getCurrentSubscription,
  getSubscriptionPlans,
  getInvoices,
  type SubscriptionPlan,
  type Invoice
} from '@/lib/api'
import {
  Loader2,
  CreditCard,
  Calendar,
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  AlertCircle,
  ArrowRight,
  Zap
} from 'lucide-react'
import Link from 'next/link'

export default function CompanySubscriptionPage() {
  const { user } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [subscription, setSubscription] = useState<any>(null)
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [showUpgradeSuccess, setShowUpgradeSuccess] = useState(false)
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false)
  const [showPaymentFailed, setShowPaymentFailed] = useState(false)

  useEffect(() => {
    loadData()
    
    // Check for payment/upgrade status
    const urlParams = new URLSearchParams(window.location.search)
    
    if (urlParams.get('payment') === 'success') {
      setShowPaymentSuccess(true)
      window.history.replaceState({}, '', '/company/subscription')
      setTimeout(() => setShowPaymentSuccess(false), 5000)
    } else if (urlParams.get('payment') === 'failed' || urlParams.get('payment') === 'error') {
      setShowPaymentFailed(true)
      window.history.replaceState({}, '', '/company/subscription')
      setTimeout(() => setShowPaymentFailed(false), 5000)
    } else if (urlParams.get('upgraded') === 'true') {
      setShowUpgradeSuccess(true)
      window.history.replaceState({}, '', '/company/subscription')
      setTimeout(() => setShowUpgradeSuccess(false), 5000)
    }
  }, [user])

  const loadData = async () => {
    if (!user?.company_id) return

    try {
      setLoading(true)
      const [subResponse, plansResponse, invoicesResponse] = await Promise.all([
        getCurrentSubscription(user.company_id),
        getSubscriptionPlans({ public_only: true, active_only: true }),
        getInvoices({ company_id: user.company_id })
      ])
      
      // DEBUG: Log subscription data
      console.log('🔍 Subscription Debug:', {
        subscription: subResponse,
        end_date: subResponse?.end_date,
        end_date_parsed: new Date(subResponse?.end_date),
        current_time: new Date(),
        days_until_expiry: subResponse?.end_date ? Math.ceil((new Date(subResponse.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 'N/A'
      })
      
      setSubscription(subResponse)
      setPlans(plansResponse)
      setInvoices(invoicesResponse)
    } catch (error) {
      console.error('Failed to load subscription data:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(price)
  }

  const getStatusBadge = (status: string) => {
    const badges = {
      active: {
        icon: CheckCircle,
        text: 'Đang hoạt động',
        className: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
      },
      trial: {
        icon: Clock,
        text: 'Dùng thử',
        className: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400'
      },
      cancelled: {
        icon: XCircle,
        text: 'Đã hủy',
        className: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400'
      },
      suspended: {
        icon: XCircle,
        text: 'Tạm ngưng',
        className: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400'
      }
    }

    const badge = badges[status as keyof typeof badges] || badges.active
    const Icon = badge.icon

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${badge.className}`}>
        <Icon className="w-4 h-4" />
        {badge.text}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    )
  }

  if (!subscription) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          Công ty chưa có gói subscription
        </p>
        <Link
          href="/company/subscription/upgrade"
          className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
        >
          Xem các gói dịch vụ
          <ArrowRight className="w-5 h-5" />
        </Link>
      </div>
    )
  }

  const currentPlan = subscription.plan
  const isTrial = subscription.status === 'trial'
  const daysUntilExpiry = Math.ceil(
    (new Date(subscription.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  )
  
  // DEBUG: More detailed calculation
  const endDate = new Date(subscription.end_date)
  const now = new Date()
  const diffMs = endDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  
  console.log('📅 Date Debug:', {
    end_date_string: subscription.end_date,
    end_date_parsed: endDate,
    current_date: now,
    diff_milliseconds: diffMs,
    diff_days: diffDays,
    is_expired: diffDays <= 0
  })
  
  // Calculate days until trial ends
  const daysUntilTrialEnd = subscription.trial_end_date
    ? Math.ceil(
        (new Date(subscription.trial_end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      )
    : 0

  return (
    <div className="space-y-6">
      {/* Payment Success Message */}
      {showPaymentSuccess && (
        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-green-800 dark:text-green-400">
              Thanh toán thành công!
            </p>
            <p className="text-sm text-green-700 dark:text-green-500 mt-1">
              Gói dịch vụ của bạn đã được nâng cấp. Vui lòng refresh trang để xem thay đổi.
            </p>
          </div>
        </div>
      )}

      {/* Payment Failed Message */}
      {showPaymentFailed && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-800 dark:text-red-400">
              Thanh toán thất bại
            </p>
            <p className="text-sm text-red-700 dark:text-red-500 mt-1">
              Giao dịch không thành công. Vui lòng thử lại hoặc liên hệ support.
            </p>
          </div>
        </div>
      )}

      {/* Upgrade Success Message (for downgrade or no payment needed) */}
      {showUpgradeSuccess && (
        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-green-800 dark:text-green-400">
              Thay đổi gói thành công!
            </p>
            <p className="text-sm text-green-600 dark:text-green-300 mt-1">
              Gói dịch vụ của bạn đã được cập nhật. Các tính năng mới sẽ có hiệu lực ngay lập tức.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-black dark:text-white">
          Quản lý Subscription
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Quản lý gói dịch vụ và thanh toán
        </p>
      </div>

      {/* Current Plan Card */}
      <div className="bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl p-8 text-white">
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-purple-100 text-sm mb-2">Gói hiện tại</p>
            <h2 className="text-4xl font-bold mb-3">{currentPlan?.name || 'N/A'}</h2>
            {getStatusBadge(subscription.status)}
          </div>
          {!isTrial && (
            <div className="text-right">
              <p className="text-purple-100 text-sm mb-1">Giá</p>
              <p className="text-3xl font-bold">
                {formatPrice(subscription.price)}
              </p>
              <p className="text-sm text-purple-100">
                /{subscription.billing_cycle === 'monthly' ? 'tháng' : 'năm'}
              </p>
            </div>
          )}
        </div>

        {/* Trial Information */}
        {isTrial ? (
          <div className="grid md:grid-cols-3 gap-4 pt-6 border-t border-white/20">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-purple-200" />
              <div>
                <p className="text-xs text-purple-200">Trial end date</p>
                <p className="font-semibold">
                  {new Date(subscription.trial_end_date).toLocaleDateString('vi-VN')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-purple-200" />
              <div>
                <p className="text-xs text-purple-200">Số ngày còn lại</p>
                <p className="font-semibold">
                  {daysUntilTrialEnd > 0 ? `${daysUntilTrialEnd} ngày` : 'Đã hết hạn'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-purple-200" />
              <div>
                <p className="text-xs text-purple-200">Giá sau khi hết trial</p>
                <p className="font-semibold">
                  {formatPrice(subscription.price)}/tháng
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Non-Trial Information */
          <div className="grid md:grid-cols-3 gap-4 pt-6 border-t border-white/20">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-purple-200" />
              <div>
                <p className="text-xs text-purple-200">Billing period</p>
                <p className="font-semibold capitalize">
                  {subscription.billing_cycle === 'monthly' ? '30 ngày' : '365 ngày'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-purple-200" />
              <div>
                <p className="text-xs text-purple-200">Next renewal</p>
                <p className="font-semibold">
                  {new Date(subscription.end_date).toLocaleDateString('vi-VN')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-purple-200" />
              <div>
                <p className="text-xs text-purple-200">Còn lại</p>
                <p className="font-semibold">
                  {daysUntilExpiry > 0 ? `${daysUntilExpiry} ngày` : (
                    subscription.status === 'active' ? 'Đang cập nhật...' : 'Đã hết hạn'
                  )}
                </p>
                {/* DEBUG INFO */}
                <p className="text-xs text-purple-300 mt-1">
                  Debug: {subscription.end_date} | {new Date(subscription.end_date).toLocaleDateString('vi-VN')}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Trial Warning */}
        {isTrial && daysUntilTrialEnd <= 7 && daysUntilTrialEnd > 0 && (
          <div className="mt-6 p-4 bg-yellow-500/20 border border-yellow-400/30 rounded-lg">
            <p className="text-sm">
              ⚠️ Gói trial của bạn sắp hết hạn trong {daysUntilTrialEnd} ngày. 
              <Link 
                href="/company/subscription/upgrade" 
                className="ml-2 underline hover:no-underline font-semibold"
              >
                Nâng cấp ngay
              </Link> để tiếp tục sử dụng dịch vụ.
            </p>
          </div>
        )}

        {/* Non-Trial Expiry Warning */}
        {!isTrial && daysUntilExpiry <= 7 && daysUntilExpiry > 0 && (
          <div className="mt-6 p-4 bg-yellow-500/20 border border-yellow-400/30 rounded-lg">
            <p className="text-sm">
              ⚠️ Gói của bạn sắp hết hạn trong {daysUntilExpiry} ngày. 
              <Link 
                href="/company/subscription/upgrade" 
                className="ml-2 underline hover:no-underline font-semibold"
              >
                Gia hạn ngay
              </Link> để tránh gián đoạn dịch vụ.
            </p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-4">
        <Link
          href="/company/usage"
          className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 hover:shadow-lg transition-all group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-blue-500/10 dark:bg-blue-500/20 rounded-lg">
              <TrendingUp className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
          </div>
          <h3 className="font-semibold text-black dark:text-white mb-1">
            Xem Usage
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Theo dõi mức sử dụng tài nguyên
          </p>
        </Link>

        <Link
          href="/company/subscription/upgrade"
          className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 hover:shadow-lg transition-all group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-purple-500/10 dark:bg-purple-500/20 rounded-lg">
              <Zap className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors" />
          </div>
          <h3 className="font-semibold text-black dark:text-white mb-1">
            Thay đổi gói
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Nâng cấp hoặc hạ cấp gói dịch vụ
          </p>
        </Link>

        <button
          onClick={() => alert('Tính năng đang phát triển')}
          className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 hover:shadow-lg transition-all group text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-green-500/10 dark:bg-green-500/20 rounded-lg">
              <CreditCard className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors" />
          </div>
          <h3 className="font-semibold text-black dark:text-white mb-1">
            Phương thức thanh toán
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Quản lý thẻ và thanh toán
          </p>
        </button>
      </div>

      {/* Plan Features */}
      {currentPlan && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <h3 className="text-xl font-bold text-black dark:text-white mb-4">
            Tính năng gói {currentPlan.name}
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-black rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
              <div>
                <p className="text-sm font-medium text-black dark:text-white">
                  {currentPlan.max_trips_per_month === -1
                    ? 'Unlimited'
                    : currentPlan.max_trips_per_month.toLocaleString()}{' '}
                  trips/tháng
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-black rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
              <div>
                <p className="text-sm font-medium text-black dark:text-white">
                  {currentPlan.max_drivers === -1
                    ? 'Unlimited'
                    : currentPlan.max_drivers}{' '}
                  tài xế
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-black rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
              <div>
                <p className="text-sm font-medium text-black dark:text-white">
                  {currentPlan.max_vehicles === -1
                    ? 'Unlimited'
                    : currentPlan.max_vehicles}{' '}
                  xe
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-black rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
              <div>
                <p className="text-sm font-medium text-black dark:text-white">
                  {currentPlan.storage_gb} GB lưu trữ
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Billing History - Only show for non-trial users */}
      {!isTrial && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-black dark:text-white">
              Lịch sử thanh toán
            </h3>
            <FileText className="w-5 h-5 text-gray-400" />
          </div>

          {invoices.length === 0 ? (
            <p className="text-center py-8 text-gray-500 dark:text-gray-400">
              Chưa có hóa đơn nào
            </p>
          ) : (
            <div className="space-y-3">
              {invoices.slice(0, 5).map((invoice) => (
                <div
                  key={invoice.id}
                  className="flex items-center justify-between p-4 bg-gray-50 dark:bg-black rounded-lg"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-purple-500/10 dark:bg-purple-500/20 rounded-lg">
                      <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                      <p className="font-medium text-black dark:text-white">
                        {invoice.invoice_number}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(invoice.issue_date).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <div>
                      <p className="font-semibold text-black dark:text-white">
                        {formatPrice(invoice.total)}
                      </p>
                      <span
                        className={`text-xs px-2 py-1 rounded ${
                          invoice.status === 'paid'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                            : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400'
                        }`}
                      >
                        {invoice.status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                      </span>
                    </div>
                    {invoice.status !== 'paid' && (
                      <Link
                        href={`/company/subscription/payment?invoice_id=${invoice.id}`}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors"
                      >
                        Thanh toán
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
