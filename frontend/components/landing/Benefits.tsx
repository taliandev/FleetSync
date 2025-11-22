'use client'

import { useLanguage } from '@/contexts/LanguageContext'

export default function Benefits() {
  const { t } = useLanguage()
  
  return (
    <section className="py-32 bg-black text-white relative overflow-hidden">
      {/* Gradient orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <div className="inline-block px-4 py-2 bg-white text-black text-sm font-mono mb-6">
              {t('benefits.badge')}
            </div>
            <h2 className="text-5xl md:text-6xl font-bold mb-6">
              {t('benefits.title1')}
              <br />
              <span className="text-gray-500">{t('benefits.title2')}</span>
            </h2>
          </div>

          {/* Big stats */}
          <div className="grid md:grid-cols-3 gap-12 mb-20">
            {[
              { value: '30%', label: t('benefits.stat1'), sublabel: t('benefits.stat1.sub') },
              { value: '45%', label: t('benefits.stat2'), sublabel: t('benefits.stat2.sub') },
              { value: '99%', label: t('benefits.stat3'), sublabel: t('benefits.stat3.sub') }
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-7xl md:text-8xl font-bold mb-4 bg-gradient-to-b from-white to-gray-600 bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-xl font-semibold mb-2">{stat.label}</div>
                <div className="text-sm text-gray-500">{stat.sublabel}</div>
              </div>
            ))}
          </div>

          {/* Benefits grid */}
          <div className="grid md:grid-cols-2 gap-8">
            {[
              t('benefits.1'),
              t('benefits.2'),
              t('benefits.3'),
              t('benefits.4'),
              t('benefits.5'),
              t('benefits.6')
            ].map((benefit, i) => (
              <div
                key={i}
                className="flex items-center gap-4 p-6 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl hover:bg-white/10 transition-all"
              >
                <div className="flex-shrink-0 w-6 h-6 bg-white rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-lg">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
