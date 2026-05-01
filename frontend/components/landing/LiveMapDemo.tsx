'use client'

import { useLanguage } from '@/contexts/LanguageContext'
import dynamic from 'next/dynamic'
import { DEMO_STATS } from '@/lib/constants/demo-data'
import AnimatedGrid from './AnimatedGrid'

// Dynamically import to avoid SSR issues
const MapComponent = dynamic(() => import('./DemoMap'), { ssr: false })

export default function LiveMapDemo() {
  const { t } = useLanguage()
  const { activeVehicles, idleVehicles } = DEMO_STATS
  
  return (
    <section id="demo" className="py-32 bg-black text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <AnimatedGrid lineColor="rgba(59, 130, 246, 0.6)" opacity={0.7} />
      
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
                    <span className="text-gray-400">{t('demo.active')}: {activeVehicles}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
                    <span className="text-gray-400">{t('demo.idle')}: {idleVehicles}</span>
                  </div>
                </div>
              </div>

              {/* Map area */}
              <div className="relative h-[600px] bg-zinc-900">
                <MapComponent />
                
                {/* Center info card overlay */}
                {/* <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[1000]">
                  <div className="bg-black/90 backdrop-blur-xl border border-white/20 rounded-2xl p-8 min-w-[300px] shadow-2xl">
                    <div className="text-center">
                      <div className="text-5xl font-bold mb-2">{activeVehicles + idleVehicles}</div>
                      <div className="text-sm text-gray-400 uppercase tracking-wider">{t('demo.total')}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-6">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-400">{activeVehicles}</div>
                        <div className="text-xs text-gray-500">{t('demo.moving')}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-gray-400">{idleVehicles}</div>
                        <div className="text-xs text-gray-500">{t('demo.stopped')}</div>
                      </div>
                    </div>
                  </div>
                </div> */}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
