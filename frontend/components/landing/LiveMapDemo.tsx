'use client'

import { useLanguage } from '@/contexts/LanguageContext'

export default function LiveMapDemo() {
  const { t } = useLanguage()
  
  return (
    <section id="demo" className="py-32 bg-black text-white relative overflow-hidden">
      {/* Gradient orb */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-white/5 rounded-full blur-3xl"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-2 bg-white text-black text-sm font-mono mb-6">
              {t('demo.badge')}
            </div>
            <h2 className="text-5xl md:text-6xl font-bold mb-6">
              {t('demo.title')}
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              {t('demo.subtitle')}
            </p>
          </div>

          {/* Map container */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-white/10 via-transparent to-white/10 rounded-3xl blur-xl"></div>
            
            <div className="relative bg-zinc-900 border border-white/10 rounded-3xl overflow-hidden">
              {/* Map header */}
              <div className="flex items-center justify-between p-6 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-sm font-mono">{t('demo.live')}</span>
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    <span className="text-gray-400">{t('demo.active')}: 24</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
                    <span className="text-gray-400">{t('demo.idle')}: 8</span>
                  </div>
                </div>
              </div>

              {/* Map area */}
              <div className="relative h-[600px] bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900">
                {/* Grid overlay */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:3rem_3rem]"></div>
                
                {/* Animated routes */}
                <svg className="absolute inset-0 w-full h-full opacity-30">
                  <path
                    d="M 100 300 Q 300 100, 500 300 T 900 300"
                    stroke="url(#gradient1)"
                    strokeWidth="2"
                    fill="none"
                    className="animate-pulse"
                  />
                  <defs>
                    <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                      <stop offset="50%" stopColor="#ffffff" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>

                {/* Vehicle markers */}
                {[
                  { top: '20%', left: '25%', delay: '0s' },
                  { top: '40%', left: '60%', delay: '0.5s' },
                  { top: '60%', left: '35%', delay: '1s' },
                  { top: '30%', left: '75%', delay: '1.5s' },
                  { top: '70%', left: '55%', delay: '2s' }
                ].map((pos, i) => (
                  <div
                    key={i}
                    className="absolute w-3 h-3 bg-white rounded-full shadow-lg shadow-white/50"
                    style={{
                      top: pos.top,
                      left: pos.left,
                      animation: `ping 2s cubic-bezier(0, 0, 0.2, 1) infinite`,
                      animationDelay: pos.delay
                    }}
                  >
                    <div className="absolute inset-0 bg-white rounded-full animate-ping"></div>
                  </div>
                ))}

                {/* Center info card */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="bg-black/80 backdrop-blur-xl border border-white/20 rounded-2xl p-8 min-w-[300px]">
                    <div className="text-center">
                      <div className="text-5xl font-bold mb-2">32</div>
                      <div className="text-sm text-gray-400 uppercase tracking-wider">{t('demo.total')}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-6">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-400">24</div>
                        <div className="text-xs text-gray-500">{t('demo.moving')}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-gray-400">8</div>
                        <div className="text-xs text-gray-500">{t('demo.stopped')}</div>
                      </div>
                    </div>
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
