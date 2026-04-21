'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import ContactSalesModal from './ContactSalesModal'
import { getSubscriptionPlans, type SubscriptionPlan } from '@/lib/api'
import { Loader2 } from 'lucide-react'

export default function Pricing() {
  const { t } = useLanguage()
  const [showContactModal, setShowContactModal] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState('')
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [loading, setLoading] = useState(true)

  console.log('[Pricing] Component mounted/rendered')

  useEffect(() => {
    console.log('[Pricing] useEffect triggered, loading plans...')
    loadPlans()
  }, [])

  const loadPlans = async () => {
    try {
      // Load only public and active plans
      // Use fetch directly for public endpoint (no credentials needed)
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'
      const url = `${apiUrl}/subscription-plans/public`
      console.log('[Pricing] Fetching plans from:', url)
      
      const response = await fetch(url)
      console.log('[Pricing] Response status:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('[Pricing] Plans received:', data)
        setPlans(data || [])
      } else {
        console.error('[Pricing] Failed to fetch plans:', response.status, response.statusText)
      }
    } catch (error) {
      console.error('[Pricing] Error loading plans:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleContactSales = (planName: string) => {
    setSelectedPlan(planName)
    setShowContactModal(true)
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(price)
  }

  const formatFeatures = (features?: string) => {
    if (!features) return []
    try {
      return JSON.parse(features)
    } catch {
      return []
    }
  }

  const getQuotaDisplay = (value: number) => {
    return value === -1 ? 'Unlimited' : value.toLocaleString()
  }

  if (loading) {
    return (
      <section id="pricing" className="py-24 bg-white dark:bg-zinc-950">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-black dark:text-white" />
          </div>
        </div>
      </section>
    )
  }

  console.log('[Pricing] Rendering with plans:', plans.length, 'plans')

  return (
    <section id="pricing" className="py-24 bg-white dark:bg-zinc-950">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-block px-4 py-2 bg-black dark:bg-white text-white dark:text-black text-sm font-mono font-bold rounded-full mb-6">
            {t('pricing.badge')}
          </div>
          <h2 className="text-5xl font-bold mb-4 text-black dark:text-white">{t('pricing.title')}</h2>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            {t('pricing.subtitle')}
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">No pricing plans available at the moment.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-8">
            {plans.map((plan) => {
              const features = formatFeatures(plan.features)
              const isPopular = plan.code === 'professional'

              return (
                <div
                  key={plan.id}
                  className={`relative p-8 rounded-3xl transition-all ${
                    isPopular
                      ? 'bg-black dark:bg-white text-white dark:text-black scale-105 shadow-2xl'
                      : 'bg-white dark:bg-zinc-900 border-2 border-black dark:border-white/20 hover:shadow-xl'
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                      <span className="bg-white dark:bg-black text-black dark:text-white px-6 py-2 rounded-full text-sm font-mono font-bold">
                        POPULAR
                      </span>
                    </div>
                  )}

                  <div className="mb-8">
                    <h3 className="text-3xl font-bold mb-2">{plan.name}</h3>
                    <p className={`text-sm ${isPopular ? 'text-gray-400 dark:text-gray-600' : 'text-gray-600 dark:text-gray-400'}`}>
                      {plan.description || 'Perfect for your business'}
                    </p>
                  </div>

                  <div className="mb-8">
                    <div className="text-5xl font-bold mb-2">{formatPrice(plan.price_monthly)}</div>
                    <p className={`text-sm ${isPopular ? 'text-gray-400 dark:text-gray-600' : 'text-gray-600 dark:text-gray-400'}`}>
                      per month
                    </p>
                    <p className={`text-xs mt-1 ${isPopular ? 'text-gray-500 dark:text-gray-500' : 'text-gray-500 dark:text-gray-500'}`}>
                      or {formatPrice(plan.price_yearly)}/year
                    </p>
                  </div>

                  <ul className="space-y-4 mb-8">
                    {/* Display quotas */}
                    <li className="flex items-start gap-3">
                      <svg
                        className={`w-6 h-6 flex-shrink-0 ${
                          isPopular ? 'text-white dark:text-black' : 'text-black dark:text-white'
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      <span className={isPopular ? 'text-gray-300 dark:text-gray-700' : 'text-gray-700 dark:text-gray-300'}>
                        {getQuotaDisplay(plan.max_trips_per_month)} trips per month
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <svg
                        className={`w-6 h-6 flex-shrink-0 ${
                          isPopular ? 'text-white dark:text-black' : 'text-black dark:text-white'
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      <span className={isPopular ? 'text-gray-300 dark:text-gray-700' : 'text-gray-700 dark:text-gray-300'}>
                        {getQuotaDisplay(plan.max_drivers)} drivers
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <svg
                        className={`w-6 h-6 flex-shrink-0 ${
                          isPopular ? 'text-white dark:text-black' : 'text-black dark:text-white'
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      <span className={isPopular ? 'text-gray-300 dark:text-gray-700' : 'text-gray-700 dark:text-gray-300'}>
                        {getQuotaDisplay(plan.max_vehicles)} vehicles
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <svg
                        className={`w-6 h-6 flex-shrink-0 ${
                          isPopular ? 'text-white dark:text-black' : 'text-black dark:text-white'
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      <span className={isPopular ? 'text-gray-300 dark:text-gray-700' : 'text-gray-700 dark:text-gray-300'}>
                        {plan.storage_gb} GB storage
                      </span>
                    </li>

                    {/* Display custom features */}
                    {features.map((feature: string, i: number) => (
                      <li key={i} className="flex items-start gap-3">
                        <svg
                          className={`w-6 h-6 flex-shrink-0 ${
                            isPopular ? 'text-white dark:text-black' : 'text-black dark:text-white'
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        <span className={isPopular ? 'text-gray-300 dark:text-gray-700' : 'text-gray-700 dark:text-gray-300'}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={`/signup?plan=${plan.code}`}
                    className={`block w-full py-4 rounded-full font-semibold transition-all text-center ${
                      isPopular
                        ? 'bg-white dark:bg-black text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-900'
                        : 'bg-black dark:bg-white text-white dark:text-black hover:bg-gray-900 dark:hover:bg-gray-100'
                    }`}
                  >
                    Start Free Trial
                  </Link>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <ContactSalesModal
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
        selectedPlan={selectedPlan}
      />
    </section>
  )
}
