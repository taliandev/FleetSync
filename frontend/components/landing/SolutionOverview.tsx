'use client'

import { useLanguage } from '@/contexts/LanguageContext'
import AnimatedGrid from './AnimatedGrid'
import { 
  MapPin, 
  Route, 
  LayoutDashboard, 
  FileText, 
  Bell, 
  Smartphone,
  LucideIcon
} from 'lucide-react'
import { useState, useMemo, useEffect, useRef } from 'react'

interface Feature {
  icon: LucideIcon
  title: string
  description: string
  stat: string
  statLabel: string
  angle: number
}

interface CardPosition {
  x: number
  y: number
  angle: number
}

export default function SolutionOverview() {
  const { t } = useLanguage()
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [isCenterHovered, setIsCenterHovered] = useState(false)

  const features: Feature[] = useMemo(() => [
    { 
      icon: MapPin,
      title: t('solution.1.title'), 
      description: t('solution.1.desc'),
      stat: '5s',
      statLabel: 'updates',
      angle: 0
    },
    { 
      icon: Route,
      title: t('solution.2.title'), 
      description: t('solution.2.desc'),
      stat: '30%',
      statLabel: 'savings',
      angle: 60
    },
    { 
      icon: LayoutDashboard,
      title: t('solution.3.title'), 
      description: t('solution.3.desc'),
      stat: '100%',
      statLabel: 'visibility',
      angle: 120
    },
    { 
      icon: FileText,
      title: t('solution.4.title'), 
      description: t('solution.4.desc'),
      stat: '1-click',
      statLabel: 'reports',
      angle: 180
    },
    { 
      icon: Bell,
      title: t('solution.5.title'), 
      description: t('solution.5.desc'),
      stat: 'Instant',
      statLabel: 'alerts',
      angle: 240
    },
    { 
      icon: Smartphone,
      title: t('solution.6.title'), 
      description: t('solution.6.desc'),
      stat: 'Native',
      statLabel: 'apps',
      angle: 300
    }
  ], [t])

  const cardPositions: CardPosition[] = useMemo(() => 
    features.map(feature => {
      const angleRad = (feature.angle * Math.PI) / 180
      return {
        x: Math.cos(angleRad),
        y: Math.sin(angleRad),
        angle: feature.angle
      }
    }), [features]
  )

  return (
    <>
      <section className="py-16 md:py-24 lg:py-32 bg-black text-white relative overflow-hidden">
        <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />
        
        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <div className="max-w-7xl mx-auto">
            
            {/* Header */}
            <div className="text-center mb-12 md:mb-16 lg:mb-20">
              <div className="inline-block px-3 py-1 border border-white/20 text-xs font-mono mb-4 md:mb-6 rounded animate-fade-in">
                {t('solution.badge')}
              </div>
              <h2 className="text-3xl md:text-5xl lg:text-7xl font-bold mb-4 leading-tight tracking-tight px-4 animate-fade-in-up">
                {t('solution.title1')}<br />
                <span className="text-gray-600">{t('solution.title2')}</span>
              </h2>
            </div>

            {/* Desktop/Tablet: Circular Layout */}
            <div className="hidden lg:block">
              <CircularLayout 
                features={features}
                cardPositions={cardPositions}
                hoveredIndex={hoveredIndex}
                isCenterHovered={isCenterHovered}
                setHoveredIndex={setHoveredIndex}
                setIsCenterHovered={setIsCenterHovered}
              />
            </div>

            {/* Mobile/Tablet: Grid Layout */}
            <div className="lg:hidden">
              <MobileGridLayout features={features} />
            </div>

          </div>
        </div>

        {/* Global Animations */}
        <style jsx global>{`
          @keyframes fade-in {
            from {
              opacity: 0;
            }
            to {
              opacity: 1;
            }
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

          @keyframes slide-in-left {
            from {
              opacity: 0;
              transform: translateX(-30px);
            }
            to {
              opacity: 1;
              transform: translateX(0);
            }
          }

          @keyframes slide-in-right {
            from {
              opacity: 0;
              transform: translateX(30px);
            }
            to {
              opacity: 1;
              transform: translateX(0);
            }
          }

          .animate-fade-in {
            animation: fade-in 0.6s ease-out;
          }

          .animate-fade-in-up {
            animation: fade-in-up 0.8s ease-out;
          }

          .animate-slide-in-left {
            animation: slide-in-left 0.6s ease-out;
          }

          .animate-slide-in-right {
            animation: slide-in-right 0.6s ease-out;
          }
        `}</style>
      </section>

      {/* Clean Separator */}
      <div className="bg-black py-8 md:py-12">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-7xl mx-auto">
            <div className="h-px bg-white/10"></div>
          </div>
        </div>
      </div>
    </>
  )
}

// Circular Layout Component (Desktop only)
function CircularLayout({ 
  features, 
  cardPositions, 
  hoveredIndex, 
  isCenterHovered,
  setHoveredIndex,
  setIsCenterHovered 
}: {
  features: Feature[]
  cardPositions: CardPosition[]
  hoveredIndex: number | null
  isCenterHovered: boolean
  setHoveredIndex: (index: number | null) => void
  setIsCenterHovered: (hovered: boolean) => void
}) {
  const radius = 'clamp(280px, 35vw, 350px)'

  return (
    <div className="relative w-full max-w-6xl mx-auto flex items-center justify-center" 
         style={{ height: 'clamp(700px, 80vh, 800px)' }}>
      
      {/* Connection Lines SVG */}
      <ConnectionLines 
        features={features}
        cardPositions={cardPositions}
        hoveredIndex={hoveredIndex}
        isCenterHovered={isCenterHovered}
        radius={radius}
      />

      {/* Center Logo */}
      <CenterLogo 
        isCenterHovered={isCenterHovered}
        setIsCenterHovered={setIsCenterHovered}
      />

      {/* Orbit Circle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/5"
           style={{ width: `calc(${radius} * 2)`, height: `calc(${radius} * 2)` }}></div>

      {/* Feature Cards */}
      {features.map((feature, index) => (
        <FeatureCard
          key={index}
          feature={feature}
          position={cardPositions[index]}
          radius={radius}
          onMouseEnter={() => setHoveredIndex(index)}
          onMouseLeave={() => setHoveredIndex(null)}
        />
      ))}
    </div>
  )
}

// Connection Lines Component
function ConnectionLines({ 
  features, 
  cardPositions, 
  hoveredIndex, 
  isCenterHovered,
  radius 
}: {
  features: Feature[]
  cardPositions: CardPosition[]
  hoveredIndex: number | null
  isCenterHovered: boolean
  radius: string
}) {
  return (
    <svg className="absolute inset-0 pointer-events-none" style={{ width: '100%', height: '100%', zIndex: 1 }}>
      <defs>
        <linearGradient id="electricGradient">
          <stop offset="0%" stopColor="rgba(59, 130, 246, 0)">
            <animate attributeName="offset" values="-0.5;1.5" dur="1.5s" repeatCount="indefinite" />
          </stop>
          <stop offset="50%" stopColor="rgba(59, 130, 246, 1)">
            <animate attributeName="offset" values="0;2" dur="1.5s" repeatCount="indefinite" />
          </stop>
          <stop offset="100%" stopColor="rgba(59, 130, 246, 0)">
            <animate attributeName="offset" values="0.5;2.5" dur="1.5s" repeatCount="indefinite" />
          </stop>
        </linearGradient>
      </defs>

      {/* Adjacent card connections */}
      {features.map((_, index) => {
        const nextIndex = (index + 1) % features.length
        const pos1 = cardPositions[index]
        const pos2 = cardPositions[nextIndex]
        const isActive = hoveredIndex === index || hoveredIndex === nextIndex || isCenterHovered

        return (
          <g key={`adjacent-${index}`}>
            <line
              x1={`calc(50% + ${pos1.x} * ${radius})`}
              y1={`calc(50% + ${pos1.y} * ${radius})`}
              x2={`calc(50% + ${pos2.x} * ${radius})`}
              y2={`calc(50% + ${pos2.y} * ${radius})`}
              stroke="rgba(255, 255, 255, 0.1)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            {isActive && (
              <line
                x1={`calc(50% + ${pos1.x} * ${radius})`}
                y1={`calc(50% + ${pos1.y} * ${radius})`}
                x2={`calc(50% + ${pos2.x} * ${radius})`}
                y2={`calc(50% + ${pos2.y} * ${radius})`}
                stroke="url(#electricGradient)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                style={{ filter: 'drop-shadow(0 0 4px rgba(59, 130, 246, 0.8))' }}
              />
            )}
          </g>
        )
      })}

      {/* Center to card connections */}
      {cardPositions.map((pos, index) => {
        const isActive = hoveredIndex === index || isCenterHovered

        return (
          <g key={`center-${index}`}>
            <line
              x1="50%"
              y1="50%"
              x2={`calc(50% + ${pos.x} * ${radius})`}
              y2={`calc(50% + ${pos.y} * ${radius})`}
              stroke="rgba(255, 255, 255, 0.1)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            {isActive && (
              <line
                x1="50%"
                y1="50%"
                x2={`calc(50% + ${pos.x} * ${radius})`}
                y2={`calc(50% + ${pos.y} * ${radius})`}
                stroke="url(#electricGradient)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                style={{ filter: 'drop-shadow(0 0 4px rgba(59, 130, 246, 0.8))' }}
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}

// Center Logo Component
function CenterLogo({ 
  isCenterHovered, 
  setIsCenterHovered 
}: {
  isCenterHovered: boolean
  setIsCenterHovered: (hovered: boolean) => void
}) {
  return (
    <div 
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer"
      onMouseEnter={() => setIsCenterHovered(true)}
      onMouseLeave={() => setIsCenterHovered(false)}
    >
      <div className="w-48 h-48 lg:w-56 lg:h-56 rounded-full border-2 border-white/20 bg-black flex items-center justify-center relative group hover:border-blue-500/50 transition-all">
        <div className="absolute inset-0 rounded-full border border-white/10 animate-spin-slow"></div>
        <div className="absolute inset-4 rounded-full border border-white/5 animate-spin-reverse"></div>
        
        <div className="relative z-10 text-center px-4">
          <div className="text-3xl lg:text-4xl font-bold mb-2 group-hover:text-blue-400 transition-colors">
            FleetSync
          </div>
          <div className="text-xs text-gray-600 uppercase tracking-wider">
            Logistics Platform
          </div>
        </div>

        {isCenterHovered && (
          <div className="absolute inset-0 rounded-full border-2 border-blue-500/50 animate-ping"></div>
        )}
      </div>

      <style jsx>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes spin-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 20s linear infinite;
        }
        .animate-spin-reverse {
          animation: spin-reverse 15s linear infinite;
        }
      `}</style>
    </div>
  )
}

// Feature Card Component
function FeatureCard({ 
  feature, 
  position, 
  radius,
  onMouseEnter,
  onMouseLeave 
}: {
  feature: Feature
  position: CardPosition
  radius: string
  onMouseEnter: () => void
  onMouseLeave: () => void
}) {
  const Icon = feature.icon

  return (
    <div
      className="absolute top-1/2 left-1/2 cursor-pointer"
      style={{
        transform: `translate(calc(-50% + ${position.x} * ${radius}), calc(-50% + ${position.y} * ${radius}))`,
        zIndex: 10
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="relative bg-black border border-white/20 rounded-2xl p-5 lg:p-6 w-64 lg:w-72 hover:border-blue-500/50 hover:scale-105 transition-all duration-300 backdrop-blur-sm hover:shadow-2xl hover:shadow-blue-500/20 group">
        <div className="flex items-start justify-between mb-4">
          <div className="w-14 h-14 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-blue-500/10 transition-colors">
            <Icon className="w-7 h-7 group-hover:text-blue-400 transition-colors" strokeWidth={1.5} />
          </div>
          <div className="text-right">
            <div className="text-xl font-bold text-white">{feature.stat}</div>
            <div className="text-xs text-gray-600 uppercase tracking-wider">{feature.statLabel}</div>
          </div>
        </div>

        <h3 className="text-lg font-bold mb-3 leading-tight">
          {feature.title}
        </h3>
        <p className="text-sm text-gray-400 leading-relaxed">
          {feature.description}
        </p>

        <div className="absolute -top-2 -right-2 w-4 h-4 bg-green-500 rounded-full border-2 border-black animate-pulse"></div>
        
        <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
          <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </div>
  )
}

// Mobile Grid Layout Component with Intersection Observer
function MobileGridLayout({ features }: { features: Feature[] }) {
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
        { threshold: 0.1, rootMargin: '50px' }
      )

      observer.observe(ref)
      return observer
    })

    return () => {
      observers.forEach(observer => observer?.disconnect())
    }
  }, [])

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl mx-auto">
      {features.map((feature, index) => {
        const Icon = feature.icon
        const isEven = index % 2 === 0
        const isVisible = visibleCards.has(index)

        return (
          <div 
            key={index}
            ref={(el) => {
              cardRefs.current[index] = el
            }}
            className={`bg-black border border-white/20 rounded-2xl p-5 hover:border-blue-500/50 transition-all duration-500 backdrop-blur-sm hover:scale-105 ${
              isVisible 
                ? isEven 
                  ? 'animate-slide-in-left' 
                  : 'animate-slide-in-right'
                : 'opacity-0'
            }`}
            style={{ 
              animationDelay: `${(index % 2) * 100}ms`,
              animationFillMode: 'forwards'
            }}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center hover:bg-blue-500/10 transition-colors">
                <Icon className="w-6 h-6 text-blue-400" strokeWidth={1.5} />
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-white">{feature.stat}</div>
                <div className="text-xs text-gray-600 uppercase tracking-wider">{feature.statLabel}</div>
              </div>
            </div>
            <h3 className="text-base font-bold mb-2 leading-tight">{feature.title}</h3>
            <p className="text-sm text-gray-400 leading-relaxed">{feature.description}</p>
          </div>
        )
      })}
    </div>
  )
}
