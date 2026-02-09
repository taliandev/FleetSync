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
        router.push('/company/subscription?upgraded=true')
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

  const calculateProration = () => {
    if (!currentSubscription || !selectedPlan) return 0

    const now = new Date()
    const endDate = new Date(currentSubscription.end_date)
    const remainingDays = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    const totalDays = currentSubscription.billing_cycle === 'monthly' ? 30 : 365

    if (remainingDays <= 0) return selectedPlan.price_monthly

    const priceDiff = selectedPlan.price_monthly - currentSubscription.price
    const proration = (priceDiff * remainingDays) / totalDays

    return Math.max(0, proration)
  }

  const getAvailablePlans = () => {
    if (!currentSubscription) return plans

    // Only show plans with higher price (upgrades)
    return plans.filter(plan => plan.price_monthly > currentSubscription.price)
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
          Nâng cấp gói dịch vụ
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Chọn gói phù hợp với nhu cầu của bạn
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
            Bạn đang sử dụng gói cao nhất
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {availablePlans.map((plan) => {
            const isSelected = selectedPlan?.id === plan.id
            const isPopular = plan.code === 'professional'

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

      {/* Upgrade Summary */}
      {selectedPlan && (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6">
          <h3 className="text-xl font-bold text-black dark:text-white mb-4">
            Tóm tắt nâng cấp
          </h3>

          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">Gói hiện tại</span>
              <span className="font-semibold text-black dark:text-white">
                {currentSubscription.plan?.name}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">Gói mới</span>
              <span className="font-semibold text-black dark:text-white">
                {selectedPlan.name}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-white/10">
              <span className="text-gray-600 dark:text-gray-400">Proration (còn lại)</span>
              <span className="font-semibold text-black dark:text-white">
                {formatPrice(calculateProration())}
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-gray-600 dark:text-gray-400">Giá mới/tháng</span>
              <span className="text-2xl font-bold text-black dark:text-white">
                {formatPrice(selectedPlan.price_monthly)}
              </span>
            </div>
          </div>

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
                Xác nhận nâng cấp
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
                Xác nhận nâng cấp
              </h3>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="text-gray-400 hover:text-black dark:hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Bạn có chắc muốn nâng cấp lên gói <strong>{selectedPlan.name}</strong>?
              Bạn sẽ được tính phí proration cho thời gian còn lại của chu kỳ hiện tại.
            </p>

            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 mb-6">
              <p className="text-sm text-purple-900 dark:text-purple-300">
                <strong>Phí proration:</strong> {formatPrice(calculateProration())}
              </p>
              <p className="text-sm text-purple-900 dark:text-purple-300 mt-1">
                <strong>Giá mới:</strong> {formatPrice(selectedPlan.price_monthly)}/tháng
              </p>
            </div>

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
                className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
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
