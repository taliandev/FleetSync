'use client'

import { useRouter } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import { Header, Footer } from '@/components/landing'
import AnimatedGrid from '@/components/landing/AnimatedGrid'
import { 
  Package, 
  Scan, 
  TrendingUp, 
  Users, 
  BarChart2, 
  Truck,
  CheckCircle2,
  ArrowRight,
  Warehouse
} from 'lucide-react'
import { useState, useEffect, useRef } from 'react'

export default function WMSPage() {
  const router = useRouter()
  const { t } = useLanguage()

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      <main className="pt-20">
        {/* Hero Section */}
        <HeroSection />

        {/* Features Section */}
        <FeaturesSection />

        {/* Architecture Section */}
        <ArchitectureSection />

        {/* Use Cases Section */}
        <UseCasesSection />

        {/* Integration Section */}
        <IntegrationSection />

        {/* CTA Section */}
        <CTASection router={router} t={t} />
      </main>

      <Footer />
    </div>
  )
}

function HeroSection() {
  return (
    <section className="relative bg-black text-white py-24 md:py-32 overflow-hidden">
      <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-block px-4 py-2 border border-white/20 text-xs font-mono mb-6 rounded">
            WAREHOUSE MANAGEMENT SYSTEM
          </div>
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            Smart Warehousing,<br />
            <span className="text-gray-600">Zero Errors</span>
          </h1>
          <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
            End-to-end inventory management with real-time tracking, automated workflows, and intelligent space optimization.
          </p>
          
          <div className="flex flex-wrap justify-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full border border-white/20">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
              <span className="text-sm">99.9% Accuracy</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full border border-white/20">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
              <span className="text-sm">Real-time Inventory</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full border border-white/20">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
              <span className="text-sm">Barcode/RFID Support</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function FeaturesSection() {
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

  const features = [
    {
      icon: Package,
      title: 'Inventory Management',
      description: 'Track every item in real-time with batch/serial number tracking. Automated stock level alerts and reorder points.',
      metrics: ['Real-time sync', 'Multi-location', 'Lot tracking']
    },
    {
      icon: Scan,
      title: 'Barcode & RFID',
      description: 'Mobile scanning for receiving, picking, and shipping. Support for 1D/2D barcodes and RFID tags.',
      metrics: ['Mobile scanning', 'Bulk operations', 'Error prevention']
    },
    {
      icon: TrendingUp,
      title: 'Space Optimization',
      description: 'Intelligent bin allocation and slotting recommendations. Maximize warehouse capacity and picking efficiency.',
      metrics: ['Auto-slotting', 'Heat maps', 'Capacity planning']
    },
    {
      icon: Users,
      title: 'Workforce Management',
      description: 'Task assignment, productivity tracking, and performance analytics for warehouse staff.',
      metrics: ['Task routing', 'Time tracking', 'KPI dashboards']
    },
    {
      icon: BarChart2,
      title: 'Analytics & Reporting',
      description: 'Comprehensive insights on inventory turnover, order accuracy, and operational efficiency.',
      metrics: ['Custom reports', 'Forecasting', 'Trend analysis']
    },
    {
      icon: Truck,
      title: 'Inbound/Outbound',
      description: 'Streamlined receiving, put-away, picking, packing, and shipping workflows with quality checks.',
      metrics: ['Wave picking', 'Cross-docking', 'QC checkpoints']
    }
  ]

  return (
    <section className="py-24 bg-white">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Core Features</h2>
            <p className="text-xl text-gray-600">Complete warehouse operations in one platform</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon
              const isVisible = visibleCards.has(index)

              return (
                <div
                  key={index}
                  ref={(el) => {
                    cardRefs.current[index] = el
                  }}
                  className={`bg-white border border-gray-200 rounded-2xl p-6 hover:border-blue-500 hover:shadow-xl transition-all duration-500 group ${
                    isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                  }`}
                  style={{ 
                    transitionDelay: `${(index % 3) * 100}ms`
                  }}
                >
                  <div className="w-14 h-14 rounded-xl bg-blue-50 flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors">
                    <Icon className="w-7 h-7 text-blue-600" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-gray-600 mb-4 leading-relaxed">{feature.description}</p>
                  <div className="flex flex-wrap gap-2">
                    {feature.metrics.map((metric, i) => (
                      <span key={i} className="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full font-medium">
                        {metric}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

function ArchitectureSection() {
  return (
    <section className="py-24 bg-black text-white relative overflow-hidden">
      <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Technical Architecture</h2>
            <p className="text-xl text-gray-400">Enterprise-grade infrastructure for mission-critical operations</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
              <h3 className="text-2xl font-bold mb-6">Backend Infrastructure</h3>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">Node.js + Express</div>
                    <div className="text-sm text-gray-400">RESTful API with transaction management and audit logging</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">PostgreSQL Database</div>
                    <div className="text-sm text-gray-400">ACID-compliant storage with complex inventory relationships</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">Redis Cache</div>
                    <div className="text-sm text-gray-400">High-speed inventory lookups and session management</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">WebSocket Server</div>
                    <div className="text-sm text-gray-400">Real-time inventory updates across all connected clients</div>
                  </div>
                </li>
              </ul>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
              <h3 className="text-2xl font-bold mb-6">Frontend & Mobile</h3>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">Next.js Dashboard</div>
                    <div className="text-sm text-gray-400">Responsive admin panel with real-time inventory views</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">React Native Apps</div>
                    <div className="text-sm text-gray-400">Native mobile apps for warehouse staff with offline mode</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">Barcode Scanner SDK</div>
                    <div className="text-sm text-gray-400">Camera-based and hardware scanner integration</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">Print Service</div>
                    <div className="text-sm text-gray-400">Label printing for thermal printers and standard printers</div>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function UseCasesSection() {
  const useCases = [
    {
      title: 'E-commerce Fulfillment',
      description: 'High-volume order processing with pick-pack-ship workflows. Handle thousands of SKUs with multi-channel integration.',
      benefits: ['Wave picking', 'Batch processing', 'Shipping integration']
    },
    {
      title: '3PL Operations',
      description: 'Multi-client warehouse management with separate inventory pools and billing. Client portals for visibility.',
      benefits: ['Client isolation', 'Custom billing', 'Portal access']
    },
    {
      title: 'Manufacturing',
      description: 'Raw material tracking, work-in-progress management, and finished goods storage with lot traceability.',
      benefits: ['BOM tracking', 'Production sync', 'Quality control']
    },
    {
      title: 'Cold Storage',
      description: 'Temperature-controlled inventory with FIFO/FEFO enforcement and compliance documentation.',
      benefits: ['Temp monitoring', 'Expiry tracking', 'Compliance logs']
    }
  ]

  return (
    <section className="py-24 bg-gray-50">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Use Cases</h2>
            <p className="text-xl text-gray-600">Flexible solutions for diverse warehouse needs</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {useCases.map((useCase, index) => (
              <div key={index} className="bg-white border border-gray-200 rounded-2xl p-8 hover:shadow-xl transition-all group">
                <h3 className="text-2xl font-bold mb-3 group-hover:text-blue-600 transition-colors">{useCase.title}</h3>
                <p className="text-gray-600 mb-6 leading-relaxed">{useCase.description}</p>
                <div className="space-y-2">
                  {useCase.benefits.map((benefit, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                      <span className="text-sm text-gray-700">{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function IntegrationSection() {
  return (
    <section className="py-24 bg-white">
      <div className="container mx-auto px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Seamless Integration</h2>
          <p className="text-xl text-gray-600 mb-12">Connect with your existing business systems</p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {['ERP Systems', 'E-commerce', 'Accounting', 'Shipping Carriers', 'Barcode Printers', 'RFID Readers', 'EDI Systems', 'IoT Sensors'].map((integration, index) => (
              <div key={index} className="bg-gray-50 border border-gray-200 rounded-xl p-6 hover:border-blue-500 hover:shadow-lg transition-all">
                <div className="text-sm font-semibold text-gray-700">{integration}</div>
              </div>
            ))}
          </div>

          <div className="mt-12 p-8 bg-blue-50 border border-blue-200 rounded-2xl">
            <h3 className="text-xl font-bold mb-3">RESTful API & Webhooks</h3>
            <p className="text-gray-600">
              Complete API documentation for custom integrations. Real-time webhooks for inventory changes, order updates, and stock alerts.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

function CTASection({ router, t }: { router: any, t: any }) {
  return (
    <section className="py-24 bg-black text-white relative overflow-hidden">
      <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl md:text-6xl font-bold mb-6">
            Ready to Optimize Your Warehouse?
          </h2>
          <p className="text-xl text-gray-400 mb-8">
            Start your 30-day free trial. No credit card required.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={() => router.push('/register')}
              className="px-8 py-4 bg-white text-black font-semibold rounded-full hover:bg-gray-100 transition-all flex items-center gap-2 group"
            >
              Start Free Trial
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => router.push('/landing#pricing')}
              className="px-8 py-4 bg-white/10 backdrop-blur-sm text-white font-semibold rounded-full border border-white/20 hover:bg-white/20 transition-all"
            >
              View Pricing
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
