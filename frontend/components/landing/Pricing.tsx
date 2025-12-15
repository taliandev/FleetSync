'use client'

import { useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import ContactSalesModal from './ContactSalesModal'

export default function Pricing() {
  const { t } = useLanguage()
  const [showContactModal, setShowContactModal] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState('')

  const handleContactSales = (planName: string) => {
    setSelectedPlan(planName)
    setShowContactModal(true)
  }
  
  const plans = [
    {
      name: t('pricing.starter'),
      description: t('pricing.starter.desc'),
      features: [
        'Up to 10 vehicles',
        'Real-time GPS tracking',
        'Basic dashboard',
        'Monthly reports',
        'Email support'
      ]
    },
    {
      name: t('pricing.pro'),
      description: t('pricing.pro.desc'),
      features: [
        'Up to 50 vehicles',
        'Everything in Starter',
        'Custom reports',
        'Smart alerts',
        'API integration',
        '24/7 support'
      ],
      popular: true
    },
    {
      name: t('pricing.enterprise'),
      description: t('pricing.enterprise.desc'),
      features: [
        'Unlimited vehicles',
        'Everything in Pro',
        'Custom features',
        'On-site training',
        'Dedicated support',
        '99.9% SLA'
      ]
    }
  ]

  return (
    <section className="py-32 bg-white relative">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <div className="inline-block px-4 py-2 bg-black text-white text-sm font-mono mb-6">
              {t('pricing.badge')}
            </div>
            <h2 className="text-5xl md:text-6xl font-bold text-black mb-6">
              {t('pricing.title')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('pricing.subtitle')}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {plans.map((plan, index) => (
              <div
                key={index}
                className={`relative p-8 rounded-3xl transition-all ${
                  plan.popular
                    ? 'bg-black text-white scale-105 shadow-2xl'
                    : 'bg-white border-2 border-black hover:shadow-xl'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="bg-white text-black px-6 py-2 rounded-full text-sm font-mono font-bold">
                      {t('pricing.popular')}
                    </span>
                  </div>
                )}

                <div className="mb-8">
                  <h3 className="text-3xl font-bold mb-2">{plan.name}</h3>
                  <p className={`text-sm ${plan.popular ? 'text-gray-400' : 'text-gray-600'}`}>
                    {plan.description}
                  </p>
                </div>

                <div className="mb-8">
                  <div className="text-5xl font-bold mb-2">{t('pricing.custom')}</div>
                  <p className={`text-sm ${plan.popular ? 'text-gray-400' : 'text-gray-600'}`}>
                    {t('pricing.contact')}
                  </p>
                </div>

                <ul className="space-y-4 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <svg
                        className={`w-6 h-6 flex-shrink-0 ${
                          plan.popular ? 'text-white' : 'text-black'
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
                      <span className={plan.popular ? 'text-gray-300' : 'text-gray-700'}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleContactSales(plan.name)}
                  className={`w-full py-4 rounded-full font-semibold transition-all ${
                    plan.popular
                      ? 'bg-white text-black hover:bg-gray-100'
                      : 'bg-black text-white hover:bg-gray-900'
                  }`}
                >
                  {t('pricing.cta')}
                </button>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <p className="text-gray-600">
              {t('pricing.help')}{' '}
              <button 
                onClick={() => handleContactSales('')}
                className="text-black font-semibold underline hover:no-underline transition-all"
              >
                {t('pricing.talk')}
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Contact Sales Modal */}
      <ContactSalesModal 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
        selectedPlan={selectedPlan}
      />
    </section>
  )
}
