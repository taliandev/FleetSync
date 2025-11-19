'use client'

import { LanguageProvider } from '@/contexts/LanguageContext'
import {
  Header,
  HeroSection,
  PainPoints,
  SolutionOverview,
  LiveMapDemo,
  DashboardManager,
  DriverApp,
  FeatureGrid,
  Benefits,
  TargetCustomers,
  Pricing,
  FinalCTA,
  Footer
} from '@/components/landing'

export default function LandingPage() {
  return (
    <LanguageProvider>
      <div className="min-h-screen bg-white">
        <Header />
        <HeroSection />
        <PainPoints />
        <SolutionOverview />
        <LiveMapDemo />
        <DashboardManager />
        <DriverApp />
        <FeatureGrid />
        <Benefits />
        <TargetCustomers />
        <Pricing />
        <FinalCTA />
        <Footer/>
      </div>
    </LanguageProvider>
  )
}
