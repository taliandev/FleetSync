'use client'

import { useRouter } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import Image from 'next/image'
import { useState, useEffect, useRef } from 'react'

export default function HeroSection() {
  const router = useRouter()
  const { t } = useLanguage()

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <Image
          src="/images/image.png"
          alt="Logistics Background"
          fill
          className="object-cover"
          priority
          quality={90}
        />
        {/* Dark overlay for better text readability */}
        <div className="absolute inset-0 bg-black/70"></div>
      </div>
      
      {/* Animated grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a1a_1px,transparent_1px),linear-gradient(to_bottom,#1a1a1a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)] opacity-30"></div>
      
      {/* Gradient orbs */}
      <div className="absolute top-0 -left-4 w-96 h-96 bg-white/5 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
      <div className="absolute top-0 -right-4 w-96 h-96 bg-white/5 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-8 left-20 w-96 h-96 bg-white/5 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
      
      <div className="container mx-auto px-6 relative z-10 py-20">
        <div className="max-w-7xl mx-auto">
          {/* Badge */}
          <div className="flex justify-center mb-8 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-full">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-400">{t('hero.badge')}</span>
            </div>
          </div>

          {/* Main heading */}
          <div className="text-center mb-12 animate-fade-in-up animation-delay-200">
            <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold text-white mb-6 tracking-tight">
              {t('hero.title1')}
              <br />
              <span className="bg-gradient-to-r from-white via-gray-300 to-gray-500 bg-clip-text text-transparent">
                {t('hero.title2')}
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
              {t('hero.subtitle')}
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap justify-center gap-4 mb-20 animate-fade-in-up animation-delay-400">
            <button
              onClick={() => router.push('/signup')}
              className="group relative px-8 py-4 bg-white text-black font-semibold rounded-full overflow-hidden transition-all hover:scale-105"
            >
              <span className="relative z-10">{t('hero.cta1')}</span>
              <div className="absolute inset-0 bg-gradient-to-r from-gray-100 to-white opacity-0 group-hover:opacity-100 transition-opacity"></div>
            </button>
            <button
              onClick={() => document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-4 bg-white/5 backdrop-blur-sm text-white font-semibold rounded-full border border-white/10 hover:bg-white/10 transition-all"
            >
              {t('hero.cta2')}
            </button>
          </div>

          {/* Stats with Counter Animation */}
          <AnimatedStats />

          {/* Scroll indicator */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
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
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.8s ease-out;
        }
        .animation-delay-200 {
          animation-delay: 0.2s;
          opacity: 0;
          animation-fill-mode: forwards;
        }
        .animation-delay-400 {
          animation-delay: 0.4s;
          opacity: 0;
          animation-fill-mode: forwards;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </section>
  )
}

// Animated Stats Component with Counter
function AnimatedStats() {
  const { t } = useLanguage()
  const [isVisible, setIsVisible] = useState(false)
  const statsRef = useRef<HTMLDivElement>(null)

  const stats = [
    { value: 500, suffix: '+', label: t('hero.stat1'), duration: 2000 },
    { value: 50, suffix: '+', label: t('hero.stat2'), duration: 1500 },
    { value: 99.9, suffix: '%', label: t('hero.stat3'), duration: 2000, decimals: 1 }
  ]

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.3 }
    )

    if (statsRef.current) {
      observer.observe(statsRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <div 
      ref={statsRef}
      className="grid grid-cols-3 gap-8 max-w-3xl mx-auto"
    >
      {stats.map((stat, i) => (
        <StatCounter
          key={i}
          value={stat.value}
          suffix={stat.suffix}
          label={stat.label}
          duration={stat.duration}
          decimals={stat.decimals}
          delay={i * 200}
          isVisible={isVisible}
        />
      ))}
    </div>
  )
}

// Individual Stat Counter Component
function StatCounter({ 
  value, 
  suffix, 
  label, 
  duration, 
  decimals = 0,
  delay,
  isVisible 
}: {
  value: number
  suffix: string
  label: string
  duration: number
  decimals?: number
  delay: number
  isVisible: boolean
}) {
  const [count, setCount] = useState(0)
  const [hasAnimated, setHasAnimated] = useState(false)

  useEffect(() => {
    if (!isVisible || hasAnimated) return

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
  }, [isVisible, value, duration, delay, hasAnimated])

  return (
    <div 
      className="text-center transform transition-all duration-700"
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.9)',
        transitionDelay: `${delay}ms`
      }}
    >
      <div className="text-4xl md:text-5xl font-bold text-white mb-2">
        {count.toFixed(decimals)}{suffix}
      </div>
      <div className="text-sm text-gray-500 uppercase tracking-wider">{label}</div>
    </div>
  )
}
