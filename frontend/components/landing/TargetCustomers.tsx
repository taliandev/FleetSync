'use client'

import { useLanguage } from '@/contexts/LanguageContext'
import AnimatedGrid from './AnimatedGrid'
import { useState, useEffect, useRef } from 'react'

export default function TargetCustomers() {
  const { t } = useLanguage()
  
  const customers = [
    {
      title: t('customers.1.title'),
      subtitle: t('customers.1.sub'),
      description: 'Optimize fuel costs and driver schedules for long-distance operations',
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      stats: '500+ km routes'
    },
    {
      title: t('customers.2.title'),
      subtitle: t('customers.2.sub'),
      description: 'Track high-value shipments with real-time visibility and security',
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      stats: '20+ ton capacity'
    },
    {
      title: t('customers.3.title'),
      subtitle: t('customers.3.sub'),
      description: 'Centralized control for fleets of 10 to 100+ vehicles',
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      stats: '10-100+ vehicles'
    },
    {
      title: t('customers.4.title'),
      subtitle: t('customers.4.sub'),
      description: 'End-to-end visibility for complex multi-client operations',
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      stats: 'Multi-client ops'
    }
  ]

  const testimonials = [
    {
      quote: t('customers.testimonial'),
      author: t('customers.testimonial.name'),
      role: t('customers.testimonial.title'),
      company: "VietTrans Logistics",
      fleet: "45 trucks",
      image: "NVM"
    },
    {
      quote: "Real-time tracking changed everything. Our customers love the transparency, and we can finally manage our fleet efficiently.",
      author: "Tran Thi Lan",
      role: "Fleet Manager",
      company: "Saigon Express",
      fleet: "32 vehicles",
      image: "TTL"
    }
  ]

  return (
    <section className="py-24 md:py-32 bg-black text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />

      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 text-white text-sm font-semibold rounded-full mb-8">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
              </svg>
              <span>{t('customers.badge')}</span>
            </div>

            <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              {t('customers.title')}
            </h2>
          </div>

          {/* Customer Cards */}
          <AnimatedCustomerCards customers={customers} />

          {/* Testimonials */}
          <AnimatedTestimonials testimonials={testimonials} />

         
        </div>
      </div>

      {/* Global Animations */}
      <style jsx>{`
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
        .animate-fade-in-up {
          animation: fade-in-up 0.8s ease-out;
        }
      `}</style>
    </section>
  )
}

// Animated Customer Cards Component
function AnimatedCustomerCards({ customers }: { customers: any[] }) {
  const [visibleCards, setVisibleCards] = useState<Set<number>>(new Set())
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const observers = cardRefs.current.map((ref, index) => {
      if (!ref) return null

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisibleCards(prev => new Set(prev).add(index))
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
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16 md:mb-24">
      {customers.map((customer, i) => {
        const isVisible = visibleCards.has(i)

        return (
          <div
            key={i}
            ref={(el) => {
              cardRefs.current[i] = el
            }}
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0) scale(1)' : 'translateY(30px) scale(0.95)',
              transition: 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
              transitionDelay: `${i * 100}ms`
            }}
          >
            <div className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 md:p-8 hover:bg-white hover:text-black transition-all duration-500 cursor-pointer overflow-hidden h-full">
              {/* Hover Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/0 to-white/0 group-hover:from-white group-hover:to-gray-100 transition-all duration-500 -z-10" />

              {/* Icon */}
              <div className="mb-6 text-white group-hover:text-black transition-colors group-hover:scale-110 transform duration-300">
                {customer.icon}
              </div>

              {/* Stats Badge */}
              <div className="inline-block px-3 py-1 bg-white/10 group-hover:bg-black/10 rounded-full text-xs font-mono mb-4 transition-colors">
                {customer.stats}
              </div>

              {/* Content */}
              <h3 className="text-xl md:text-2xl font-bold mb-2 group-hover:text-black transition-colors">
                {customer.title}
              </h3>
              <p className="text-sm text-gray-400 group-hover:text-gray-600 mb-3 transition-colors">
                {customer.subtitle}
              </p>
              <p className="text-sm text-gray-500 group-hover:text-gray-700 leading-relaxed transition-colors">
                {customer.description}
              </p>

              {/* Arrow */}
              <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-gray-500 group-hover:text-black transition-all">
                <span>Learn more</span>
                <svg className="w-4 h-4 transform group-hover:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>

              {/* Corner Accent */}
              <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-white/10 to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
        )
      })}
    </div>
  )
}

// Animated Testimonials Component
function AnimatedTestimonials({ testimonials }: { testimonials: any[] }) {
  const [visibleTestimonials, setVisibleTestimonials] = useState<Set<number>>(new Set())
  const testimonialRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const observers = testimonialRefs.current.map((ref, index) => {
      if (!ref) return null

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisibleTestimonials(prev => new Set(prev).add(index))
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
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
      {testimonials.map((testimonial, i) => {
        const isVisible = visibleTestimonials.has(i)
        const isEven = i % 2 === 0

        return (
          <div
            key={i}
            ref={(el) => {
              testimonialRefs.current[i] = el
            }}
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible 
                ? 'translateX(0) scale(1)' 
                : isEven 
                  ? 'translateX(-40px) scale(0.95)' 
                  : 'translateX(40px) scale(0.95)',
              transition: 'all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)',
              transitionDelay: `${i * 150}ms`
            }}
          >
            <div className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 md:p-10 hover:border-blue-500/50 hover:bg-white/10 hover:scale-105 transition-all duration-500 hover:shadow-2xl hover:shadow-blue-500/20 h-full">
              {/* Quote Mark */}
              <div className="text-5xl md:text-6xl text-white/20 font-serif mb-4 group-hover:text-blue-400/30 transition-colors">"</div>

              {/* Quote */}
              <blockquote className="text-lg md:text-xl lg:text-2xl font-medium mb-6 md:mb-8 leading-relaxed group-hover:text-white transition-colors">
                {testimonial.quote}
              </blockquote>

              {/* Author */}
              <div className="flex items-start gap-4 pt-6 border-t border-white/10 group-hover:border-white/20 transition-colors">
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-14 h-14 md:w-16 md:h-16 bg-gradient-to-br from-white via-gray-200 to-gray-300 rounded-2xl flex items-center justify-center text-lg md:text-xl font-bold text-black shadow-lg group-hover:scale-110 group-hover:shadow-xl transition-all duration-300">
                    {testimonial.image}
                  </div>
                  {/* Verified Badge on Avatar */}
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 md:w-6 md:h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-black group-hover:scale-110 transition-transform">
                    <svg className="w-2.5 h-2.5 md:w-3 md:h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <div className="text-base md:text-lg font-bold text-white group-hover:text-blue-400 transition-colors">{testimonial.author}</div>
                    <div className="px-2 py-0.5 bg-white/10 group-hover:bg-blue-500/20 rounded text-xs font-semibold text-gray-300 group-hover:text-blue-300 transition-colors">
                      {testimonial.fleet}
                    </div>
                  </div>
                  <div className="text-sm text-gray-400 group-hover:text-gray-300 mb-1 transition-colors">{testimonial.role}</div>
                  <div className="flex items-center gap-2 text-xs text-gray-500 group-hover:text-gray-400 transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    <span className="font-medium">{testimonial.company}</span>
                  </div>
                </div>
              </div>

              {/* Verified Badge */}
              <div className="absolute top-6 md:top-8 right-6 md:right-8 flex items-center gap-1 px-2.5 md:px-3 py-1 bg-green-500/20 border border-green-500/30 rounded-full text-xs text-green-400 group-hover:bg-green-500/30 group-hover:border-green-500/50 transition-colors">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Verified</span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
