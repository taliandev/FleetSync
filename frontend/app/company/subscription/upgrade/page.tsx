'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import {
  getCurrentSubscription,
  getSubscriptionPlans,
  type SubscriptionPlan
} from '@/lib/api'
import {
  Loader2,
  Check,
  ArrowRight,
  AlertCircle,
  TrendingUp,
  X
} from 'lucide-react'
import Link from 'next/link'

export default function UpgradeSubscriptionPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [currentSubscription, setCurrentSubscription] = useState<any>(null)
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null)
  const [error, setError] = useState('')
  const [showConfirmModal, setShowConfirmModal] = useState(false)

  useEffect(() => {
    loadData()
  }, [user])

  const loadData = async () => {
    if (!user?.company_id) return

    try {
      setLoading(true)
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'
      
      const [subResponse, plansResponse] = await Promise.all([
        fetch(`${apiUrl}/subscriptions/company/${user.company_id}`, {
          credentials: 'include' // Send cookies
        }).then(res => res.ok ? res.json() : null),
        fetch(`${apiUrl}/subscription-plans?public_only=true&active_only=true`, {
          credentials: 'include' // Send cookies
        }).then(res => res.ok ? res.json() : [])
      ])
      
      setCurrentSubscription(subResponse)
      setPlans(plansResponse)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpgrade = async () => {
    if (!selectedPlan || !currentSubscription) return

    setSubmitting(true)
    setError('')

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'
      
      const response = await fetch(`${apiUrl}/subscriptions/${currentSubscription.id}/upgrade`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Send cookies
        body: JSON.stringify({
          new_plan_id: selectedPlan.id,
          reason: 'User requested upgrade'
        })
      })

      const data = await response.json()

      if (response.ok) {
        // Check if payment_url exists (need to pay via VNPay)
        if (data.payment_url) {
          // Redirect to VNPay payment gateway
          window.location.href = data.payment_url
        } else {
          // No payment needed (e.g., downgrade or zero amount)
          router.push('/company/subscription?upgraded=true')
        }
      } else {
        setError(data.error || 'Upgrade failed')
      }
    } catch (error) {
      setError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
      setShowConfirmModal(false)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(price)
  }

  const getAvailablePlans = () => {
    if (!currentSubscription) return plans

    // Show all plans except current plan (allow both upgrade and downgrade)
    return plans.filter(plan => plan.id !== currentSubscription.plan_id)
  }

  const isUpgrade = (plan: SubscriptionPlan) => {
    if (!currentSubscription) return true
    return plan.price_monthly > currentSubscription.price
  }

  const isDowngrade = (plan: SubscriptionPlan) => {
    if (!currentSubscription) return false
    return plan.price_monthly < currentSubscription.price
  }

  const calculateProration = () => {
    if (!currentSubscription || !selectedPlan) return 0

    const now = new Date()
    const endDate = new Date(currentSubscription.end_date)
    const remainingDays = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    const totalDays = currentSubscription.billing_cycle === 'monthly' ? 30 : 365

    if (remainingDays <= 0) return selectedPlan.price_monthly

    const priceDiff = selectedPlan.price_monthly - currentSubscription.price
    const proration = (priceDiff * remainingDays) / totalDays

    return proration // Can be negative for downgrade (credit)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    )
  }

  if (!currentSubscription) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 dark:text-gray-400">No active subscription found</p>
      </div>
    )
  }

  const availablePlans = getAvailablePlans()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/company/subscription"
          className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white mb-4"
        >
          ← Back to Subscription
        </Link>
        <h1 className="text-3xl font-bold text-black dark:text-white">
          Thay đổi gói dịch vụ
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Nâng cấp hoặc hạ cấp gói phù hợp với nhu cầu của bạn
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Current Plan */}
      <div className="bg-gradient-to-br from-gray-600 to-gray-800 rounded-xl p-6 text-white">
        <p className="text-gray-300 text-sm mb-2">Gói hiện tại</p>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-1">
              {currentSubscription.plan?.name}
            </h2>
            <p className="text-gray-300">
              {formatPrice(currentSubscription.price)}/{currentSubscription.billing_cycle === 'monthly' ? 'tháng' : 'năm'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-300">Còn lại</p>
            <p className="text-xl font-bold">
              {Math.ceil((new Date(currentSubscription.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))} ngày
            </p>
          </div>
        </div>
      </div>

      {/* Available Plans */}
      {availablePlans.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10">
          <TrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">
            Không có gói khác để thay đổi
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {availablePlans.map((plan) => {
            const isSelected = selectedPlan?.id === plan.id
            const isPopular = plan.code === 'professional'
            const planIsUpgrade = isUpgrade(plan)
            const planIsDowngrade = isDowngrade(plan)

            return (
              <div
                key={plan.id}
                className={`relative bg-white dark:bg-zinc-900 rounded-xl border-2 transition-all ${
                  isSelected
                    ? 'border-purple-600 shadow-lg scale-105'
                    : 'border-gray-200 dark:border-white/10 hover:border-purple-300 dark:hover:border-purple-700'
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-purple-600 text-white px-4 py-1 rounded-full text-xs font-bold">
                      POPULAR
                    </span>
                  </div>
                )}
                
                {planIsUpgrade && (
                  <div className="absolute -top-3 right-4">
                    <span className="bg-green-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      UPGRADE
                    </span>
                  </div>
                )}
                
                {planIsDowngrade && (
                  <div className="absolute -top-3 right-4">
                    <span className="bg-orange-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 rotate-180" />
                      DOWNGRADE
                    </span>
                  </div>
                )}

                <div className="p-6">
                  <h3 className="text-2xl font-bold text-black dark:text-white mb-2">
                    {plan.name}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {plan.description}
                  </p>

                  <div className="mb-6">
                    <div className="text-4xl font-bold text-black dark:text-white">
                      {formatPrice(plan.price_monthly)}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      per month
                    </p>
                  </div>

                  <ul className="space-y-3 mb-6">
                    <li className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {plan.max_trips_per_month === -1 ? 'Unlimited' : plan.max_trips_per_month.toLocaleString()} trips/month
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {plan.max_drivers === -1 ? 'Unlimited' : plan.max_drivers} drivers
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {plan.max_vehicles === -1 ? 'Unlimited' : plan.max_vehicles} vehicles
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {plan.storage_gb} GB storage
                      </span>
                    </li>
                  </ul>

                  <button
                    onClick={() => setSelectedPlan(plan)}
                    className={`w-full py-3 rounded-lg font-semibold transition-all ${
                      isSelected
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-100 dark:bg-black text-black dark:text-white hover:bg-gray-200 dark:hover:bg-gray-900'
                    }`}
                  >
                    {isSelected ? 'Selected' : 'Select Plan'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Upgrade/Downgrade Summary */}
      {selectedPlan && (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6">
          <h3 className="text-xl font-bold text-black dark:text-white mb-4">
            Tóm tắt thay đổi
          </h3>

          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">Gói hiện tại</span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-black dark:text-white">
                  {currentSubscription.plan?.name}
                </span>
                {currentSubscription.status === 'trial' && (
                  <span className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 px-2 py-1 rounded">
                    Trial
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">Gói mới</span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-black dark:text-white">
                  {selectedPlan.name}
                </span>
                {isUpgrade(selectedPlan) && (
                  <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 px-2 py-1 rounded">
                    Upgrade
                  </span>
                )}
                {isDowngrade(selectedPlan) && (
                  <span className="text-xs bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400 px-2 py-1 rounded">
                    Downgrade
                  </span>
                )}
              </div>
            </div>
            
            {currentSubscription.status === 'trial' && (
              <div className="py-3 border-b border-gray-200 dark:border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600 dark:text-gray-400">Status</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-blue-600 dark:text-blue-400">Trial</span>
                    <ArrowRight className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-green-600 dark:text-green-400 font-semibold">Active</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Subscription sẽ chuyển sang trạng thái Active sau khi thay đổi gói
                </p>
              </div>
            )}
            
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">
                {calculateProration() >= 0 ? 'Phí proration' : 'Credit (hoàn lại)'}
              </span>
              <span className={`font-semibold ${calculateProration() >= 0 ? 'text-black dark:text-white' : 'text-green-600 dark:text-green-400'}`}>
                {calculateProration() >= 0 ? formatPrice(calculateProration()) : formatPrice(Math.abs(calculateProration()))}
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-gray-600 dark:text-gray-400">Giá mới/tháng</span>
              <span className="text-2xl font-bold text-black dark:text-white">
                {formatPrice(selectedPlan.price_monthly)}
              </span>
            </div>
          </div>

          {currentSubscription.status === 'trial' && (
            <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p className="text-sm text-blue-800 dark:text-blue-400">
                ℹ️ <strong>Chuyển từ Trial sang Active:</strong> Sau khi thay đổi gói, subscription của bạn sẽ chuyển sang trạng thái Active và bắt đầu chu kỳ thanh toán mới.
              </p>
            </div>
          )}

          {isDowngrade(selectedPlan) && currentSubscription.status !== 'trial' && (
            <div className="mb-6 p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
              <p className="text-sm text-orange-800 dark:text-orange-400">
                ⚠️ <strong>Lưu ý:</strong> Khi hạ cấp, một số tính năng sẽ bị giới hạn. 
                Số tiền thừa sẽ được hoàn lại dưới dạng credit cho chu kỳ tiếp theo.
              </p>
            </div>
          )}

          <button
            onClick={() => setShowConfirmModal(true)}
            disabled={submitting}
            className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {isUpgrade(selectedPlan) ? 'Xác nhận nâng cấp' : 'Xác nhận hạ cấp'}
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      )}

      {/* Confirm Modal */}
      {showConfirmModal && selectedPlan && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-black dark:text-white">
                {isUpgrade(selectedPlan) ? 'Xác nhận nâng cấp' : 'Xác nhận hạ cấp'}
              </h3>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="text-gray-400 hover:text-black dark:hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Bạn có chắc muốn {isUpgrade(selectedPlan) ? 'nâng cấp' : 'hạ cấp'} {isUpgrade(selectedPlan) ? 'lên' : 'xuống'} gói <strong>{selectedPlan.name}</strong>?
              {isUpgrade(selectedPlan) 
                ? ' Bạn sẽ được tính phí proration cho thời gian còn lại của chu kỳ hiện tại.'
                : ' Số tiền thừa sẽ được hoàn lại dưới dạng credit cho chu kỳ tiếp theo.'
              }
            </p>

            <div className={`${isUpgrade(selectedPlan) ? 'bg-purple-50 dark:bg-purple-900/20' : 'bg-orange-50 dark:bg-orange-900/20'} rounded-lg p-4 mb-6`}>
              <p className={`text-sm ${isUpgrade(selectedPlan) ? 'text-purple-900 dark:text-purple-300' : 'text-orange-900 dark:text-orange-300'}`}>
                <strong>{calculateProration() >= 0 ? 'Phí proration:' : 'Credit (hoàn lại):'}</strong> {calculateProration() >= 0 ? formatPrice(calculateProration()) : formatPrice(Math.abs(calculateProration()))}
              </p>
              <p className={`text-sm ${isUpgrade(selectedPlan) ? 'text-purple-900 dark:text-purple-300' : 'text-orange-900 dark:text-orange-300'} mt-1`}>
                <strong>Giá mới:</strong> {formatPrice(selectedPlan.price_monthly)}/tháng
              </p>
            </div>

            {isDowngrade(selectedPlan) && (
              <div className="mb-6 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <p className="text-xs text-yellow-800 dark:text-yellow-400">
                  ⚠️ Một số tính năng sẽ bị giới hạn sau khi hạ cấp. Vui lòng đảm bảo usage của bạn không vượt quá giới hạn của gói mới.
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-3 border border-gray-300 dark:border-gray-700 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-black transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleUpgrade}
                disabled={submitting}
                className={`flex-1 py-3 ${isUpgrade(selectedPlan) ? 'bg-purple-600 hover:bg-purple-700' : 'bg-orange-600 hover:bg-orange-700'} text-white rounded-lg font-semibold transition-colors disabled:opacity-50`}
              >
                {submitting ? 'Processing...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
