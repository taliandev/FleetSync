'use client'

import { useRouter } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import AnimatedGrid from './AnimatedGrid'
import { useState, useEffect, useRef } from 'react'

export default function FinalCTA() {
  const router = useRouter()
  const { t } = useLanguage()
  const [isVisible, setIsVisible] = useState(false)
  const sectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.2 }
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <section 
      ref={sectionRef}
      className="py-24 md:py-32 lg:py-40 bg-black text-white relative overflow-hidden"
    >
      {/* Animated Grid Background */}
      <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />
      
      {/* Gradient orbs */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-transparent rounded-full blur-3xl animate-pulse-slow"></div>

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-5xl mx-auto text-center">
          
          {/* Badge */}
          <div 
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/20 border border-blue-500/30 rounded-full mb-6 md:mb-8"
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0)' : 'translateY(20px)',
              transition: 'all 0.6s ease-out'
            }}
          >
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
            <span className="text-sm font-semibold text-blue-400">
              {t('cta.badge') || 'Ready to Transform Your Fleet?'}
            </span>
          </div>

          {/* Main Heading */}
          <h2 
            className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 md:mb-8 leading-tight"
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0)' : 'translateY(30px)',
              transition: 'all 0.8s ease-out 0.2s'
            }}
          >
            {t('cta.title')}
          </h2>

          {/* Subtitle */}
          <p 
            className="text-lg md:text-xl lg:text-2xl text-gray-400 mb-10 md:mb-12 max-w-3xl mx-auto leading-relaxed"
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0)' : 'translateY(30px)',
              transition: 'all 0.8s ease-out 0.4s'
            }}
          >
            {t('cta.subtitle')}
          </p>

          {/* CTA Buttons */}
          <div 
            className="flex flex-col sm:flex-row justify-center gap-4 mb-12 md:mb-16"
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0)' : 'translateY(30px)',
              transition: 'all 0.8s ease-out 0.6s'
            }}
          >
            <button
              onClick={() => router.push('/register')}
              className="group px-8 md:px-10 py-4 md:py-5 bg-white text-black font-semibold rounded-full hover:bg-gray-100 transition-all text-base md:text-lg hover:scale-105 shadow-lg hover:shadow-2xl flex items-center justify-center gap-2"
            >
              <span>{t('cta.trial')}</span>
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
            <button
              onClick={() => document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-8 md:px-10 py-4 md:py-5 bg-white/10 backdrop-blur-sm text-white font-semibold rounded-full border border-white/20 hover:bg-white/20 hover:border-white/30 transition-all text-base md:text-lg hover:scale-105"
            >
              {t('cta.demo')}
            </button>
          </div>

          {/* Features List */}
          <div 
            className="flex flex-wrap justify-center gap-6 md:gap-8 text-sm md:text-base"
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0)' : 'translateY(30px)',
              transition: 'all 0.8s ease-out 0.8s'
            }}
          >
            {[
              { icon: '✓', text: t('cta.feature1') },
              { icon: '✓', text: t('cta.feature2') },
              { icon: '✓', text: t('cta.feature3') }
            ].map((feature, i) => (
              <div 
                key={i} 
                className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors group"
              >
                <div className="w-5 h-5 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 group-hover:bg-green-500/30 transition-colors">
                  <span className="text-xs font-bold">{feature.icon}</span>
                </div>
                <span>{feature.text}</span>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* Global Animations */}
      <style jsx>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.05); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 8s ease-in-out infinite;
        }
      `}</style>
    </section>
  )
}
