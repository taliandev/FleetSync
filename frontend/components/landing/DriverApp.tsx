'use client'

import { Smartphone, MapPin, MessageCircle, AlertCircle, Fuel, Navigation, Clock, Gauge } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import AnimatedGrid from './AnimatedGrid'

export default function DriverApp() {
  const { t } = useLanguage()
  
  return (
    <section className="py-32 bg-black text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left: Phone mockups */}
            <div className="relative flex justify-center lg:justify-start">
              <div className="relative">
                {/* Main phone - Trip Detail */}
                <div className="relative z-10 w-80 bg-zinc-900 rounded-[3rem] p-3 border-4 border-zinc-800 shadow-2xl">
                  <div className="bg-gradient-to-b from-gray-950 to-black rounded-[2.5rem] overflow-hidden">
                    {/* Status bar */}
                    <div className="h-11 bg-black flex items-center justify-between px-6 pt-2">
                      <div className="text-white text-xs font-semibold">9:41</div>
                      <div className="w-24 h-6 bg-zinc-900 rounded-full"></div>
                      <div className="flex gap-1 items-center">
                        <div className="text-white text-xs">100%</div>
                      </div>
                    </div>
                    
                    {/* Screen content */}
                    <div className="px-4 pb-6 space-y-3">
                      {/* Header */}
                      <div className="flex items-center justify-between py-2">
                        <div className="text-white text-base font-bold">Chi tiết chuyến đi</div>
                        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                          <MessageCircle className="w-4 h-4 text-white" />
                        </div>
                      </div>

                      {/* Status */}
                      <div className="px-3 py-1.5 bg-green-500/20 border border-green-500 rounded-full inline-block">
                        <span className="text-green-400 text-xs font-semibold">● IN PROGRESS</span>
                      </div>

                      {/* Route */}
                      <div className="bg-zinc-900 rounded-2xl p-3 space-y-2">
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 bg-blue-500/20 rounded-lg flex items-center justify-center">
                            <MapPin className="w-4 h-4 text-blue-400" />
                          </div>
                          <div className="flex-1">
                            <div className="text-gray-400 text-xs">Điểm đi</div>
                            <div className="text-white text-sm font-semibold">Hà Nội</div>
                          </div>
                        </div>
                        <div className="border-l-2 border-dashed border-gray-700 ml-3 h-4"></div>
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 bg-green-500/20 rounded-lg flex items-center justify-center">
                            <Navigation className="w-4 h-4 text-green-400" />
                          </div>
                          <div className="flex-1">
                            <div className="text-gray-400 text-xs">Điểm đến</div>
                            <div className="text-white text-sm font-semibold">Hải Phòng</div>
                          </div>
                        </div>
                      </div>

                      {/* Map */}
                      <div className="bg-gradient-to-br from-blue-900/30 to-indigo-900/30 rounded-2xl h-28 flex items-center justify-center border border-blue-500/20 relative overflow-hidden">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.1),transparent)]"></div>
                        <MapPin className="w-12 h-12 text-blue-400 z-10 animate-pulse" />
                        <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1">
                          <Gauge className="w-3 h-3 text-white" />
                          <span className="text-white text-xs font-mono">120</span>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-zinc-900 rounded-xl p-2 text-center">
                          <Navigation className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                          <div className="text-gray-400 text-xs">Khoảng cách</div>
                          <div className="text-white text-sm font-bold">102 km</div>
                        </div>
                        <div className="bg-zinc-900 rounded-xl p-2 text-center">
                          <Clock className="w-4 h-4 text-green-400 mx-auto mb-1" />
                          <div className="text-gray-400 text-xs">Thời gian</div>
                          <div className="text-white text-sm font-bold">1h 20m</div>
                        </div>
                        <div className="bg-zinc-900 rounded-xl p-2 text-center">
                          <Fuel className="w-4 h-4 text-orange-400 mx-auto mb-1" />
                          <div className="text-gray-400 text-xs">Nhiên liệu</div>
                          <div className="text-white text-sm font-bold">45L</div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button 
                          className="bg-gradient-to-r from-green-600 to-green-500 text-white rounded-xl py-2.5 text-sm font-semibold shadow-lg flex items-center justify-center gap-1"
                          aria-label="Hoàn thành chuyến đi"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Hoàn thành
                        </button>
                        <button 
                          className="bg-zinc-900 border border-zinc-700 text-white rounded-xl py-2.5 text-sm font-semibold flex items-center justify-center gap-1"
                          aria-label="Ghi nhận đổ xăng"
                        >
                          <Fuel className="w-4 h-4" aria-hidden="true" />
                          Đổ xăng
                        </button>
                      </div>

                      {/* SOS Button */}
                      <div className="absolute bottom-20 right-6">
                        <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center shadow-2xl animate-pulse">
                          <AlertCircle className="w-6 h-6 text-white" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Background phone - Home */}
                <div className="absolute -right-14 top-14 w-72 bg-zinc-900 rounded-[3rem] p-3 border-4 border-zinc-800 opacity-40 blur-sm">
                  <div className="bg-gradient-to-b from-gray-950 to-black rounded-[2.5rem] h-[580px]"></div>
                </div>
              </div>
            </div>

            {/* Right: Content */}
            <div>
              <div className="inline-block px-4 py-2 bg-white text-black text-sm font-mono mb-6">
                {t('driver.badge')}
              </div>
              <h2 className="text-5xl md:text-6xl font-bold mb-8">
                {t('driver.title1')}
                <br />
                <span className="text-gray-500">{t('driver.title2')}</span>
              </h2>
              
              <div className="space-y-6">
                {[
                  {
                    icon: Smartphone,
                    title: t('driver.1.title'),
                    description: t('driver.1.desc'),
                    color: 'from-blue-600 to-blue-500'
                  },
                  {
                    icon: MapPin,
                    title: t('driver.2.title'),
                    description: t('driver.2.desc'),
                    color: 'from-green-600 to-green-500'
                  },
                  {
                    icon: MessageCircle,
                    title: t('driver.3.title'),
                    description: t('driver.3.desc'),
                    color: 'from-purple-600 to-purple-500'
                  },
                  {
                    icon: AlertCircle,
                    title: 'SOS Khẩn Cấp',
                    description: 'Tự động phát hiện va chạm. Gửi cảnh báo ngay lập tức đến quản lý.',
                    color: 'from-red-600 to-red-500'
                  },
                  {
                    icon: Fuel,
                    title: 'Quản Lý Nhiên Liệu',
                    description: 'Ghi nhận đổ xăng với hóa đơn. Tự động tính chi phí chuyến đi.',
                    color: 'from-orange-600 to-orange-500'
                  }
                ].map((item, i) => {
                  const Icon = item.icon
                  return (
                    <div key={i} className="flex gap-4 items-start group">
                      <div className={`flex-shrink-0 w-12 h-12 bg-gradient-to-br ${item.color} text-white rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                        <p className="text-gray-400">{item.description}</p>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-12 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex -space-x-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 border-2 border-black flex items-center justify-center text-white text-xs font-bold">
                        {String.fromCharCode(64 + i)}
                      </div>
                    ))}
                  </div>
                  <div className="text-sm text-gray-400">
                    <span className="text-white font-semibold">500+</span> {t('driver.users')}
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3">
                    <div className="text-2xl font-bold text-white">4.8★</div>
                    <div className="text-xs text-gray-400">Rating</div>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3">
                    <div className="text-2xl font-bold text-white">iOS/Android</div>
                    <div className="text-xs text-gray-400">Cross-platform</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
