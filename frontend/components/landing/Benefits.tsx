'use client'

import { useLanguage } from '@/contexts/LanguageContext'
import AnimatedGrid from './AnimatedGrid'
import { useState, useEffect, useRef } from 'react'

export default function Benefits() {
  const { t } = useLanguage()
  
  return (
    <section className="py-16 md:py-24 lg:py-32 bg-black text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />
      
      {/* Gradient orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse-slow"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse-slow animation-delay-2000"></div>
      
      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12 md:mb-16 lg:mb-20">
            <div className="inline-block px-4 py-2 bg-white text-black text-xs md:text-sm font-mono mb-4 md:mb-6 rounded animate-fade-in">
              {t('benefits.badge')}
            </div>
            <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-4 md:mb-6 px-4 animate-fade-in-up animation-delay-200">
              {t('benefits.title1')}
              <br />
              <span className="text-gray-500">{t('benefits.title2')}</span>
            </h2>
          </div>

          {/* Big stats with counter animation */}
          <AnimatedStats />

          {/* Benefits grid with scroll animations */}
          <AnimatedBenefitsGrid />
        </div>
      </div>

      {/* Global Animations */}
      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.1); }
        }
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.8s ease-out;
        }
        .animate-pulse-slow {
          animation: pulse-slow 8s ease-in-out infinite;
        }
        .animation-delay-200 {
          animation-delay: 0.2s;
          opacity: 0;
          animation-fill-mode: forwards;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
    </section>
  )
}

// Animated Stats Component
function AnimatedStats() {
  const { t } = useLanguage()
  const [isVisible, setIsVisible] = useState(false)
  const statsRef = useRef<HTMLDivElement>(null)

  const stats = [
    { value: 30, suffix: '%', label: t('benefits.stat1'), sublabel: t('benefits.stat1.sub') },
    { value: 45, suffix: '%', label: t('benefits.stat2'), sublabel: t('benefits.stat2.sub') },
    { value: 99, suffix: '%', label: t('benefits.stat3'), sublabel: t('benefits.stat3.sub') }
  ]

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

    if (statsRef.current) {
      observer.observe(statsRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <div 
      ref={statsRef}
      className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 mb-12 md:mb-20"
    >
      {stats.map((stat, i) => (
        <StatCounter
          key={i}
          value={stat.value}
          suffix={stat.suffix}
          label={stat.label}
          sublabel={stat.sublabel}
          delay={i * 200}
          isVisible={isVisible}
        />
      ))}
    </div>
  )
}

// Individual Stat Counter
function StatCounter({ 
  value, 
  suffix, 
  label, 
  sublabel,
  delay,
  isVisible 
}: {
  value: number
  suffix: string
  label: string
  sublabel: string
  delay: number
  isVisible: boolean
}) {
  const [count, setCount] = useState(0)
  const [hasAnimated, setHasAnimated] = useState(false)

  useEffect(() => {
    if (!isVisible || hasAnimated) return

    const duration = 2000
    const startTime = Date.now() + delay
    const endTime = startTime + duration

    const timer = setInterval(() => {
      const now = Date.now()
      
      if (now < startTime) return

      if (now >= endTime) {
        setCount(value)
        setHasAnimated(true)
        clearInterval(timer)
        return
      }

      const progress = (now - startTime) / duration
      const easeOutQuart = 1 - Math.pow(1 - progress, 4)
      const currentCount = easeOutQuart * value
      
      setCount(currentCount)
    }, 16)

    return () => clearInterval(timer)
  }, [isVisible, value, delay, hasAnimated])

  return (
    <div 
      className="text-center group cursor-default"
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translateY(0) scale(1)' : 'translateY(30px) scale(0.95)',
        transition: 'all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)',
        transitionDelay: `${delay}ms`
      }}
    >
      <div className="text-6xl md:text-7xl lg:text-8xl font-bold mb-3 md:mb-4 transition-all duration-500">
        <span className="bg-gradient-to-b from-white via-white to-gray-600 bg-clip-text text-transparent group-hover:bg-none group-hover:text-blue-400">
          {Math.round(count)}{suffix}
        </span>
      </div>
      <div className="text-lg md:text-xl font-semibold mb-2 group-hover:text-blue-400 transition-colors">
        {label}
      </div>
      <div className="text-sm text-gray-500 group-hover:text-gray-400 transition-colors">
        {sublabel}
      </div>
    </div>
  )
}

// Animated Benefits Grid
function AnimatedBenefitsGrid() {
  const { t } = useLanguage()
  const [visibleItems, setVisibleItems] = useState<Set<number>>(new Set())
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  const benefits = [
    t('benefits.1'),
    t('benefits.2'),
    t('benefits.3'),
    t('benefits.4'),
    t('benefits.5'),
    t('benefits.6')
  ]

  useEffect(() => {
    const observers = itemRefs.current.map((ref, index) => {
      if (!ref) return null

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisibleItems(prev => new Set(prev).add(index))
            observer.disconnect()
          }
        },
        { threshold: 0.2, rootMargin: '50px' }
      )

      observer.observe(ref)
      return observer
    })

    return () => {
      observers.forEach(observer => observer?.disconnect())
    }
  }, [])

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
      {benefits.map((benefit, i) => {
        const isVisible = visibleItems.has(i)
        const isEven = i % 2 === 0

        return (
          <div
            key={i}
            ref={(el) => {
              itemRefs.current[i] = el
            }}
            className="group"
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible 
                ? 'translateX(0) scale(1)' 
                : isEven 
                  ? 'translateX(-30px) scale(0.95)' 
                  : 'translateX(30px) scale(0.95)',
              transition: 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
              transitionDelay: `${(i % 2) * 100}ms`
            }}
          >
            <div className="flex items-center gap-4 p-5 md:p-6 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl hover:bg-white/10 hover:border-blue-500/50 hover:scale-105 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20">
              <div className="flex-shrink-0 w-6 h-6 bg-white rounded-full flex items-center justify-center group-hover:bg-blue-400 group-hover:scale-110 transition-all duration-300">
                <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <span className="text-base md:text-lg group-hover:text-blue-400 transition-colors">
                {benefit}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
