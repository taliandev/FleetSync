'use client'

import dynamic from 'next/dynamic'
import { Header, HeroSection, Footer } from '@/components/landing'
import { SectionSkeleton, MapSkeleton } from '@/components/landing/LoadingSkeleton'
import LazySection from '@/components/landing/LazySection'
import SectionTransition from '@/components/landing/SectionTransition'

// Lazy load heavy components với proper loading states
const PainPoints = dynamic(() => import('@/components/landing/PainPoints'), {
  loading: () => <SectionSkeleton isDark />
})

const SolutionOverview = dynamic(() => import('@/components/landing/SolutionOverview'), {
  loading: () => <SectionSkeleton isDark />
})

const LiveMapDemo = dynamic(() => import('@/components/landing/LiveMapDemo'), {
  ssr: false, // Critical: Leaflet không support SSR
  loading: () => <MapSkeleton />
})

const DashboardManager = dynamic(() => import('@/components/landing/DashboardManager'), {
  loading: () => <SectionSkeleton isDark />
})

const DriverApp = dynamic(() => import('@/components/landing/DriverApp'), {
  loading: () => <SectionSkeleton isDark />
})

const FeatureGrid = dynamic(() => import('@/components/landing/FeatureGrid'), {
  loading: () => <SectionSkeleton />
})

const Benefits = dynamic(() => import('@/components/landing/Benefits'), {
  loading: () => <SectionSkeleton />
})

const TargetCustomers = dynamic(() => import('@/components/landing/TargetCustomers'), {
  loading: () => <SectionSkeleton isDark />
})

const Pricing = dynamic(() => import('@/components/landing/Pricing'), {
  loading: () => <SectionSkeleton />
})

const FinalCTA = dynamic(() => import('@/components/landing/FinalCTA'), {
  loading: () => <SectionSkeleton isDark />
})

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Skip to content for keyboard navigation */}
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      
      <Header />
      <main id="main-content">
        <HeroSection />
        
        <LazySection fallback={<SectionSkeleton isDark />}>
          <PainPoints />
        </LazySection>

        <LazySection fallback={<SectionSkeleton isDark />}>
          <SolutionOverview />
        </LazySection>

        <LazySection fallback={<MapSkeleton />} rootMargin="300px">
          <LiveMapDemo />
        </LazySection>

        <LazySection fallback={<SectionSkeleton isDark />}>
          <DashboardManager />
        </LazySection>

        <LazySection fallback={<SectionSkeleton isDark />}>
          <DriverApp />
        </LazySection>

        <SectionTransition fromColor="black" toColor="white" />

        <LazySection fallback={<SectionSkeleton />}>
          <FeatureGrid />
        </LazySection>

        <LazySection fallback={<SectionSkeleton />}>
          <Benefits />
        </LazySection>


        <LazySection fallback={<SectionSkeleton isDark />}>
          <TargetCustomers />
        </LazySection>

        <SectionTransition fromColor="black" toColor="white" />

        <LazySection fallback={<SectionSkeleton />}>
          <Pricing />
        </LazySection>

        <SectionTransition fromColor="white" toColor="black" />

        <LazySection fallback={<SectionSkeleton isDark />}>
          <FinalCTA />
        </LazySection>
      </main>
      <Footer />
    </div>
  )
}
