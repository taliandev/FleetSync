'use client'

import { useRouter } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import { Header, Footer } from '@/components/landing'
import AnimatedGrid from '@/components/landing/AnimatedGrid'
import { 
  MapPin, 
  Route, 
  TrendingDown, 
  Clock, 
  BarChart3, 
  Smartphone,
  CheckCircle2,
  ArrowRight,
  Package,
  Truck
} from 'lucide-react'
import { useState, useEffect, useRef } from 'react'

export default function TMSPage() {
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

        {/* Workflow Visualization */}
        <WorkflowSection />

        {/* Benefits with Data */}
        <BenefitsSection />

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
    <section className="relative min-h-screen flex items-center bg-black text-white overflow-hidden">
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
              <span className="text-sm text-gray-400">Giải Pháp Quản Lý Vận Tải Toàn Diện</span>
            </div>
          </div>

          {/* Main heading */}
          <div className="text-center mb-12 animate-fade-in-up animation-delay-200">
            <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold text-white mb-6 tracking-tight">
              Quản Lý Vận Tải
              <br />
              <span className="bg-gradient-to-r from-white via-gray-300 to-gray-500 bg-clip-text text-transparent">
                Thông Minh & Tối Ưu
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
              Tự động hóa điều phối, giám sát real-time và tối ưu chi phí vận hành đội xe với AI
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap justify-center gap-4 mb-20 animate-fade-in-up animation-delay-400">
            <button className="group relative px-8 py-4 bg-white text-black font-semibold rounded-full overflow-hidden transition-all hover:scale-105">
              <span className="relative z-10">Dùng Thử Miễn Phí</span>
              <div className="absolute inset-0 bg-gradient-to-r from-gray-100 to-white opacity-0 group-hover:opacity-100 transition-opacity"></div>
            </button>
            <button className="px-8 py-4 bg-white/5 backdrop-blur-sm text-white font-semibold rounded-full border border-white/10 hover:bg-white/10 transition-all">
              Xem Demo
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-3xl mx-auto">
            <div className="text-center transform transition-all duration-700">
              <div className="text-4xl md:text-5xl font-bold text-white mb-2">30%</div>
              <div className="text-sm text-gray-500 uppercase tracking-wider">Giảm Chi Phí</div>
            </div>
            <div className="text-center transform transition-all duration-700">
              <div className="text-4xl md:text-5xl font-bold text-white mb-2">5s</div>
              <div className="text-sm text-gray-500 uppercase tracking-wider">GPS Real-time</div>
            </div>
            <div className="text-center transform transition-all duration-700">
              <div className="text-4xl md:text-5xl font-bold text-white mb-2">99.9%</div>
              <div className="text-sm text-gray-500 uppercase tracking-wider">Uptime</div>
            </div>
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

function FeaturesSection() {
  const features = [
    {
      icon: Route,
      title: 'Tự Động Hóa Điều Phối',
      description: 'AI tự động đề xuất kế hoạch vận tải tối ưu chỉ từ 5-15 phút. Giảm 80% thao tác thủ công.'
    },
    {
      icon: MapPin,
      title: 'Giám Sát Real-time',
      description: 'GPS cập nhật vị trí mỗi 5 giây. Cảnh báo tức thì khi trễ giờ, lệch tuyến, dừng sai điểm.'
    },
    {
      icon: TrendingDown,
      title: 'Tối Ưu Chi Phí',
      description: 'Giảm 30% chi phí vận hành: nhiên liệu, quãng đường, thời gian giao hàng, chi phí nhà thầu.'
    },
    {
      icon: Clock,
      title: 'Quản Lý Đội Xe',
      description: 'Quản lý toàn diện: xăng dầu, sửa chữa, bảo dưỡng, lương tài xế, chấm công, KPI.'
    },
    {
      icon: BarChart3,
      title: 'Báo Cáo KPI',
      description: 'Dashboard real-time với biểu đồ trực quan. Dễ dàng ra quyết định kinh doanh nhanh chóng.'
    },
    {
      icon: Smartphone,
      title: 'App Di Động',
      description: 'Tài xế cập nhật tình trạng đơn hàng, chụp POD, báo cáo sự cố. Hoạt động offline.'
    }
  ]

  return (
    <section className="py-24 bg-white">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-2 bg-black text-white text-xs md:text-sm font-mono mb-6 rounded">
              Tính Năng Nổi Bật
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-black">
              Quản Lý Vận Tải
              <br />
              <span className="text-gray-500">Dễ Dàng & Thông Minh</span>
            </h2>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div
                  key={index}
                  className="group bg-white border border-black/10 rounded-2xl p-8 hover:border-black hover:shadow-xl transition-all"
                >
                  <div className="w-12 h-12 rounded-xl bg-black flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-black">{feature.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

function WorkflowSection() {
  return (
    <section className="py-16 md:py-24 lg:py-32 bg-black text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <AnimatedGrid lineColor="rgba(255, 255, 255, 0.1)" opacity={0.5} />
      
      {/* Gradient orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse-slow"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse-slow animation-delay-2000"></div>
      
      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12 md:mb-16 lg:mb-20">
            <div className="inline-block px-4 py-2 bg-white text-black text-xs md:text-sm font-mono mb-4 md:mb-6 rounded">
              Quy Trình Vận Hành
            </div>
            <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-4 md:mb-6 px-4">
              4 Bước Đơn Giản
              <br />
              <span className="text-gray-500">Tự Động & Tối Ưu</span>
            </h2>
          </div>

          {/* Workflow Steps */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            {[
              {
                step: '01',
                title: 'Lập Kế Hoạch',
                desc: 'AI tự động đề xuất tuyến đường tối ưu trong 5-15 phút',
                icon: Route
              },
              {
                step: '02',
                title: 'Thực Hiện',
                desc: 'Tài xế nhận lệnh, GPS gửi vị trí mỗi 5 giây',
                icon: MapPin
              },
              {
                step: '03',
                title: 'Giám Sát',
                desc: 'Theo dõi bản đồ real-time, cảnh báo tức thì',
                icon: BarChart3
              },
              {
                step: '04',
                title: 'Hoàn Thành',
                desc: 'POD điện tử, đối chiếu chứng từ tự động',
                icon: CheckCircle2
              }
            ].map((item, index) => {
              const Icon = item.icon
              return (
                <div key={index} className="group relative">
                  {/* Connecting line */}
                  {index < 3 && (
                    <div className="hidden md:block absolute top-8 left-1/2 w-full h-0.5 bg-white/10"></div>
                  )}
                  
                  {/* Card */}
                  <div className="relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 hover:border-white/20 transition-all hover:scale-105">
                    {/* Step number */}
                    <div className="absolute -top-3 left-6 w-10 h-10 rounded-full bg-white text-black flex items-center justify-center font-bold text-sm">
                      {item.step}
                    </div>
                    
                    {/* Icon */}
                    <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mb-4 mt-4 group-hover:bg-white/20 transition-colors">
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    
                    <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Bottom Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { label: 'Tự động hóa', value: '80%', desc: 'Giảm thao tác thủ công' },
              { label: 'Minh bạch', value: '100%', desc: 'Giám sát chặt chẽ' },
              { label: 'Tiết kiệm', value: '30%', desc: 'Chi phí vận hành' }
            ].map((stat, i) => (
              <div key={i} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 text-center hover:bg-white/10 transition-all">
                <div className="text-4xl font-bold text-white mb-2">{stat.value}</div>
                <div className="text-sm font-semibold text-white mb-1">{stat.label}</div>
                <div className="text-xs text-gray-400">{stat.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.1); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 8s ease-in-out infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
    </section>
  )
}

function BenefitsSection() {
  const [isVisible, setIsVisible] = useState(false)
  const statsRef = useRef<HTMLDivElement>(null)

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

  const stats = [
    { value: 30, suffix: '%', label: 'Giảm Chi Phí', sublabel: 'Vận hành tối ưu' },
    { value: 45, suffix: '%', label: 'Tăng Hiệu Suất', sublabel: 'Năng suất cao hơn' },
    { value: 99, suffix: '%', label: 'Độ Chính Xác', sublabel: 'Dữ liệu real-time' }
  ]

  const benefits = [
    'Tối ưu tuyến đường với AI',
    'Giám sát GPS real-time 5s',
    'Tự động hóa điều phối',
    'Quản lý đội xe toàn diện',
    'Báo cáo phân tích chi tiết',
    'App di động offline'
  ]

  return (
    <section className="py-16 md:py-24 lg:py-32 bg-black text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <AnimatedGrid lineColor="rgba(255, 255, 255, 0.1)" opacity={0.5} />
      
      {/* Gradient orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse-slow"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse-slow animation-delay-2000"></div>
      
      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12 md:mb-16 lg:mb-20">
            <div className="inline-block px-4 py-2 bg-white text-black text-xs md:text-sm font-mono mb-4 md:mb-6 rounded">
              Lợi Ích Vượt Trội
            </div>
            <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-4 md:mb-6 px-4">
              Số Liệu Thực Tế
              <br />
              <span className="text-gray-500">Từ Khách Hàng</span>
            </h2>
          </div>

          {/* Big stats with counter animation */}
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

          {/* Benefits grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {benefits.map((benefit, i) => (
              <div
                key={i}
                className="group flex items-center gap-4 p-5 md:p-6 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl hover:bg-white/10 hover:border-white/20 hover:scale-105 transition-all duration-300"
              >
                <div className="flex-shrink-0 w-6 h-6 bg-white rounded-full flex items-center justify-center group-hover:scale-110 transition-all duration-300">
                  <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-base md:text-lg">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.1); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 8s ease-in-out infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
    </section>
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
        <span className="bg-gradient-to-b from-white via-white to-gray-600 bg-clip-text text-transparent">
          {Math.round(count)}{suffix}
        </span>
      </div>
      <div className="text-lg md:text-xl font-semibold mb-2">
        {label}
      </div>
      <div className="text-sm text-gray-500">
        {sublabel}
      </div>
    </div>
  )
}

function ArchitectureSection() {
  return (
    <section className="py-24 bg-black text-white relative overflow-hidden">
      <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Kiến Trúc Công Nghệ</h2>
            <p className="text-xl text-gray-400">Nền tảng điện toán đám mây hiện đại, bảo mật cao</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
              <h3 className="text-2xl font-bold mb-6">Backend Infrastructure</h3>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">Golang + Gin Framework</div>
                    <div className="text-sm text-gray-400">API hiệu suất cao, xử lý 10,000+ requests/giây</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">PostgreSQL + PostGIS</div>
                    <div className="text-sm text-gray-400">Database địa lý, tính toán tuyến đường tối ưu</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">Redis Cache</div>
                    <div className="text-sm text-gray-400">Cache GPS real-time, phản hồi dưới 100ms</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">AI Route Engine (Python)</div>
                    <div className="text-sm text-gray-400">Thuật toán ML tối ưu tuyến đường, OCR hóa đơn</div>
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
                    <div className="font-semibold">Next.js 14 Dashboard</div>
                    <div className="text-sm text-gray-400">Giao diện quản trị responsive, hỗ trợ đa ngôn ngữ</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">React Native + Expo</div>
                    <div className="text-sm text-gray-400">App tài xế iOS/Android, hoạt động offline</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">WebSocket Real-time</div>
                    <div className="text-sm text-gray-400">Cập nhật vị trí xe tức thì, không cần refresh</div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">Google Maps / Leaflet</div>
                    <div className="text-sm text-gray-400">Bản đồ tương tác, vẽ tuyến đường, geofencing</div>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="bg-white/5 border border-white/10 rounded-xl p-6 text-center backdrop-blur-sm">
              <div className="text-3xl font-bold text-blue-400 mb-2">99.9%</div>
              <div className="text-sm text-gray-400">Uptime</div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-6 text-center backdrop-blur-sm">
              <div className="text-3xl font-bold text-green-400 mb-2">&lt;100ms</div>
              <div className="text-sm text-gray-400">API Response</div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-6 text-center backdrop-blur-sm">
              <div className="text-3xl font-bold text-purple-400 mb-2">1M+</div>
              <div className="text-sm text-gray-400">GPS Points/Day</div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-6 text-center backdrop-blur-sm">
              <div className="text-3xl font-bold text-orange-400 mb-2">10K+</div>
              <div className="text-sm text-gray-400">Concurrent Users</div>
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
      title: 'Vận Tải Hàng Hóa (3PL)',
      description: 'Quản lý đội xe vận chuyển hàng hóa liên tỉnh, giao hàng đa điểm. Tối ưu chi phí nhiên liệu và thời gian giao hàng.',
      benefits: ['Tối ưu tuyến đường', 'Quản lý nhiều khách hàng', 'Đối chiếu chứng từ tự động'],
      icon: Truck
    },
    {
      title: 'Giao Hàng Nội Thành (Last-Mile)',
      description: 'Phù hợp với e-commerce, giao đồ ăn, chuyển phát nhanh. Xử lý 100+ đơn hàng/tài xế/ngày với tối ưu tuyến đường.',
      benefits: ['Giao hàng đa điểm', 'Thông báo khách hàng', 'POD điện tử'],
      icon: MapPin
    },
    {
      title: 'Nhà Sản Xuất & Phân Phối',
      description: 'Quản lý vận chuyển từ nhà máy đến đại lý, cửa hàng. Tích hợp với hệ thống ERP/WMS để đồng bộ đơn hàng.',
      benefits: ['Tích hợp ERP/WMS', 'Quản lý kho xe', 'Báo cáo chi tiết'],
      icon: Package
    },
    {
      title: 'Vận Chuyển Lạnh (Cold Chain)',
      description: 'Giám sát nhiệt độ hàng hóa trong quá trình vận chuyển. Cảnh báo tự động khi nhiệt độ vượt ngưỡng cho phép.',
      benefits: ['Giám sát nhiệt độ', 'Cảnh báo real-time', 'Báo cáo tuân thủ'],
      icon: Clock
    }
  ]

  return (
    <section className="py-24 bg-gray-50">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Ứng Dụng Thực Tế</h2>
            <p className="text-xl text-gray-600">Phù hợp với đặc thù doanh nghiệp vận tải tại Việt Nam</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {useCases.map((useCase, index) => {
              const Icon = useCase.icon
              return (
                <div key={index} className="bg-white border border-gray-200 rounded-2xl p-8 hover:shadow-xl transition-all group">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors">
                    <Icon className="w-6 h-6 text-blue-600" />
                  </div>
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
              )
            })}
          </div>

          <div className="mt-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-8 text-white">
            <div className="text-center">
              <h3 className="text-2xl font-bold mb-3">Linh Hoạt & Tùy Biến</h3>
              <p className="text-blue-100 mb-6 max-w-3xl mx-auto">
                Mỗi doanh nghiệp có yêu cầu khác nhau: ưu tiên đơn hàng trả trước, lựa chọn nhà thầu chi phí thấp, 
                giao hàng trong giờ mở/đóng cửa. FleetSync cung cấp giải pháp tùy biến phù hợp với từng doanh nghiệp.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <div className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full text-sm">
                  Tùy chỉnh quy trình
                </div>
                <div className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full text-sm">
                  Tích hợp linh hoạt
                </div>
                <div className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full text-sm">
                  Mô hình SaaS
                </div>
              </div>
            </div>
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
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Tích Hợp Liền Mạch</h2>
          <p className="text-xl text-gray-600 mb-12">Kết nối với các hệ thống và công cụ hiện có của doanh nghiệp</p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              'Hệ thống ERP', 
              'Phần mềm WMS', 
              'Kế toán', 
              'CRM',
              'Cổng thanh toán', 
              'SMS/Email', 
              'Cảm biến IoT',
              'Thiết bị định vị'
            ].map((integration, index) => (
              <div key={index} className="bg-gray-50 border border-gray-200 rounded-xl p-6 hover:border-blue-500 hover:shadow-lg transition-all">
                <div className="text-sm font-semibold text-gray-700">{integration}</div>
              </div>
            ))}
          </div>

          <div className="mt-12 p-8 bg-blue-50 border border-blue-200 rounded-2xl">
            <h3 className="text-xl font-bold mb-3">RESTful API & Webhooks</h3>
            <p className="text-gray-600 mb-4">
              API đầy đủ cho tích hợp tùy chỉnh. Webhooks real-time cho các sự kiện: hoàn thành giao hàng, 
              xe đến điểm, phát sinh ngoại lệ.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <span className="px-4 py-2 bg-white rounded-lg text-sm font-mono text-gray-700">
                POST /api/trips
              </span>
              <span className="px-4 py-2 bg-white rounded-lg text-sm font-mono text-gray-700">
                GET /api/gps/locations
              </span>
              <span className="px-4 py-2 bg-white rounded-lg text-sm font-mono text-gray-700">
                WebSocket /ws/tracking
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function CTASection({ router }: { router: any; t: any }) {
  return (
    <section className="relative py-32 bg-black text-white overflow-hidden">
      {/* Animated grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a1a_1px,transparent_1px),linear-gradient(to_bottom,#1a1a1a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)] opacity-30"></div>
      
      {/* Gradient orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse-slow"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse-slow animation-delay-2000"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-5xl mx-auto">
          {/* Main CTA */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/5 backdrop-blur-sm border border-white/10 rounded-full mb-8">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium">Dùng Thử Miễn Phí 30 Ngày</span>
            </div>
            
            <h2 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Sẵn Sàng
              <br />
              <span className="bg-gradient-to-r from-white via-gray-300 to-gray-500 bg-clip-text text-transparent">
                Chuyển Đổi Số?
              </span>
            </h2>
            
            <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto">
              Không cần thẻ tín dụng. Triển khai trong 1-2 tuần. Hỗ trợ 24/7.
            </p>
            
            {/* CTA Buttons */}
            <div className="flex flex-wrap justify-center gap-4 mb-16">
              <button
                onClick={() => router.push('/register')}
                className="group relative px-10 py-5 bg-white text-black font-bold text-lg rounded-full overflow-hidden transition-all hover:scale-105"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Dùng Thử Miễn Phí
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-gray-100 to-white opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </button>
              <button
                onClick={() => router.push('/landing#pricing')}
                className="px-10 py-5 bg-white/5 backdrop-blur-sm border border-white/10 text-white font-bold text-lg rounded-full hover:bg-white/10 transition-all"
              >
                Xem Bảng Giá
              </button>
            </div>
          </div>
          
          {/* Benefits Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {[
              {
                icon: CheckCircle2,
                title: 'Triển Khai Nhanh',
                desc: 'Chỉ 1-2 tuần để đưa hệ thống vào vận hành'
              },
              {
                icon: CheckCircle2,
                title: 'Hỗ Trợ 24/7',
                desc: 'Đội ngũ kỹ thuật sẵn sàng hỗ trợ mọi lúc'
              },
              {
                icon: CheckCircle2,
                title: 'Đào Tạo Miễn Phí',
                desc: 'Đào tạo toàn bộ nhân viên sử dụng hệ thống'
              }
            ].map((item, index) => {
              const Icon = item.icon
              return (
                <div
                  key={index}
                  className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 hover:bg-white/10 hover:border-white/20 transition-all"
                >
                  <Icon className="w-12 h-12 text-white mb-4" />
                  <h4 className="text-xl font-bold mb-3">{item.title}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed">{item.desc}</p>
                </div>
              )
            })}
          </div>
          
          {/* Trust badges */}
          <div className="flex flex-wrap justify-center items-center gap-8 opacity-60">
            {['99.9% Uptime', 'ISO 27001', 'GDPR Compliant', 'SSL Encrypted'].map((badge, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-gray-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>{badge}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.1); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 8s ease-in-out infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
    </section>
  )
}
