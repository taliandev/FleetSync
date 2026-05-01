'use client'

import {
  Truck,
  MapPin,
  Shield,
  MessageSquare,
  Package,
  Fuel,
} from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'

export default function FeatureGrid() {
  const { t } = useLanguage()
  
  const features = [
    {
      icon: Truck,
      category: t('features.1.category'),
      title: t('features.1.title'),
      description: t('features.1.desc'),
      highlights: [t('features.1.h1'), t('features.1.h2'), t('features.1.h3')],
    },
    {
      icon: MapPin,
      category: t('features.2.category'),
      title: t('features.2.title'),
      description: t('features.2.desc'),
      highlights: [t('features.2.h1'), t('features.2.h2'), t('features.2.h3')],
    },
    {
      icon: Package,
      category: t('features.3.category'),
      title: t('features.3.title'),
      description: t('features.3.desc'),
      highlights: [t('features.3.h1'), t('features.3.h2'), t('features.3.h3')],
    },
    {
      icon: Fuel,
      category: t('features.4.category'),
      title: t('features.4.title'),
      description: t('features.4.desc'),
      highlights: [t('features.4.h1'), t('features.4.h2'), t('features.4.h3')],
    },
    {
      icon: Shield,
      category: t('features.5.category'),
      title: t('features.5.title'),
      description: t('features.5.desc'),
      highlights: [t('features.5.h1'), t('features.5.h2'), t('features.5.h3')],
    },
    {
      icon: MessageSquare,
      category: t('features.6.category'),
      title: t('features.6.title'),
      description: t('features.6.desc'),
      highlights: [t('features.6.h1'), t('features.6.h2'), t('features.6.h3')],
    },
  ]

  return (
    <section className="relative py-32 md:py-40 bg-gradient-to-b from-white via-gray-50 to-white overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(0,0,0,0.03),transparent_50%)]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(0,0,0,0.02),transparent_50%)]"></div>

      <div className="container relative z-10 mx-auto px-6">
        <div className="mx-auto max-w-7xl">
          {/* Header */}
          <div className="mb-20 text-center md:mb-24">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 shadow-sm">
              <div className="h-2 w-2 animate-pulse rounded-full bg-black"></div>
              <span className="text-xs font-medium uppercase tracking-wider text-black">
                {t('features.badge')}
              </span>
            </div>

            <h2 className="mb-6 text-4xl font-bold leading-tight text-black md:text-5xl lg:text-6xl">
              {t('features.title1')}
              <br />
              <span className="bg-gradient-to-r from-black via-gray-700 to-black bg-clip-text text-transparent">
                {t('features.title2')}
              </span>
            </h2>

            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-gray-600 md:text-xl">
              {t('features.subtitle')}
            </p>
          </div>

          {/* Staggered Grid - 3 columns with offset */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Row 1 - Normal position */}
            {features.slice(0, 3).map((feature, index) => {
              const Icon = feature.icon

              return (
                <div
                  key={index}
                  className="group relative overflow-hidden rounded-3xl border border-black/10 bg-white p-8 shadow-sm transition-all duration-500 hover:border-black hover:shadow-2xl hover:-translate-y-1"
                >
                  {/* Category badge */}
                  <div className="mb-4">
                    <span className="inline-block rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 uppercase tracking-wider">
                      {feature.category}
                    </span>
                  </div>

                  {/* Icon */}
                  <div className="mb-6">
                    <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-black transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                      <Icon className="h-7 w-7 text-white" />
                    </div>
                  </div>

                  {/* Content */}
                  <h3 className="mb-3 text-xl font-bold leading-tight text-black">
                    {feature.title}
                  </h3>

                  <p className="mb-6 text-sm leading-relaxed text-gray-600">
                    {feature.description}
                  </p>

                  {/* Highlights */}
                  <div className="space-y-2">
                    {feature.highlights.map((highlight, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="h-1 w-1 rounded-full bg-black"></div>
                        <span className="text-xs font-medium text-black/70">
                          {highlight}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Hover gradient overlay */}
                  <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                    <div className="absolute inset-0 bg-gradient-to-br from-black/[0.02] to-transparent"></div>
                  </div>
                </div>
              )
            })}

            {/* Row 2 - Offset down with translate-y */}
            {features.slice(3, 6).map((feature, index) => {
              const Icon = feature.icon

              return (
                <div
                  key={index + 3}
                  className="group relative overflow-hidden rounded-3xl border border-black/10 bg-white p-8 shadow-sm transition-all duration-500 hover:border-black hover:shadow-2xl hover:-translate-y-1 lg:translate-y-8"
                >
                  {/* Category badge */}
                  <div className="mb-4">
                    <span className="inline-block rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 uppercase tracking-wider">
                      {feature.category}
                    </span>
                  </div>

                  {/* Icon */}
                  <div className="mb-6">
                    <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-black transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                      <Icon className="h-7 w-7 text-white" />
                    </div>
                  </div>

                  {/* Content */}
                  <h3 className="mb-3 text-xl font-bold leading-tight text-black">
                    {feature.title}
                  </h3>

                  <p className="mb-6 text-sm leading-relaxed text-gray-600">
                    {feature.description}
                  </p>

                  {/* Highlights */}
                  <div className="space-y-2">
                    {feature.highlights.map((highlight, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="h-1 w-1 rounded-full bg-black"></div>
                        <span className="text-xs font-medium text-black/70">
                          {highlight}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Hover gradient overlay */}
                  <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                    <div className="absolute inset-0 bg-gradient-to-br from-black/[0.02] to-transparent"></div>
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
