'use client'

import { useLanguage } from '@/contexts/LanguageContext'

export default function SolutionOverview() {
  const { t } = useLanguage()
  
  const features = [
    { title: t('solution.1.title'), description: t('solution.1.desc') },
    { title: t('solution.2.title'), description: t('solution.2.desc') },
    { title: t('solution.3.title'), description: t('solution.3.desc') },
    { title: t('solution.4.title'), description: t('solution.4.desc') },
    { title: t('solution.5.title'), description: t('solution.5.desc') },
    { title: t('solution.6.title'), description: t('solution.6.desc') }
  ]

  return (
    <section className="py-32 bg-black text-white relative overflow-hidden">
      {/* Grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <div className="inline-block px-4 py-2 bg-white text-black text-sm font-mono mb-6">
              {t('solution.badge')}
            </div>
            <h2 className="text-5xl md:text-6xl font-bold mb-6">
              {t('solution.title1')}
              <br />
              <span className="text-gray-500">{t('solution.title2')}</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group relative"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative p-8 border border-white/10 rounded-3xl hover:border-white/30 transition-all">
                  <div className="text-sm font-mono text-gray-500 mb-4">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <h3 className="text-2xl font-bold mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-gray-400">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
