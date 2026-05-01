'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import Image from 'next/image'

export default function Header() {
  const router = useRouter()
  const { language, setLanguage, t } = useLanguage()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false)

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
      setMobileMenuOpen(false)
    }
  }

  const servicesItems = [
    { 
      label: 'TMS', 
      sublabel: 'Transportation Management System',
      description: 'Fleet tracking, route optimization & dispatch',
      href: '/services/tms' 
    },
    { 
      label: 'WMS', 
      sublabel: 'Warehouse Management System',
      description: 'Inventory tracking, barcode scanning & fulfillment',
      href: '/services/wms' 
    }
  ]

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-xl shadow-lg border-b border-gray-200'
          : 'bg-transparent'
      }`}
    >
      <div className="container mx-auto px-6">
        <div className="flex items-center h-20 relative">
          {/* Logo */}
          <a
            href="/landing"
            className="flex items-center gap-3 transition-opacity hover:opacity-80"
          >
            <Image
              src="/asset/Logo-main.jpeg"
              alt="FleetSync Logo"
              width={40}
              height={40}
              className="rounded-lg"
            />
            <span className={`text-xl font-bold transition-colors ${
              scrolled ? 'text-black' : 'text-white'
            }`}>
              FleetSync
            </span>
          </a>

          {/* Desktop Navigation - Centered */}
          <nav className="hidden md:flex items-center gap-1 absolute left-1/2 transform -translate-x-1/2">
            {/* Services Dropdown */}
            <div className="relative">
              <button
                onClick={() => setServicesDropdownOpen(!servicesDropdownOpen)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1 ${
                  scrolled
                    ? 'text-gray-700 hover:text-black hover:bg-gray-100'
                    : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {t('header.services')}
                <svg 
                  className={`w-4 h-4 transition-transform ${servicesDropdownOpen ? 'rotate-180' : ''}`} 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown Menu */}
              {servicesDropdownOpen && (
                <>
                  {/* Backdrop to close dropdown when clicking outside */}
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setServicesDropdownOpen(false)}
                  />
                  
                  <div className={`absolute top-full left-1/2 -translate-x-1/2 mt-2 w-80 rounded-xl shadow-2xl border overflow-hidden z-50 ${
                    scrolled 
                      ? 'bg-white border-gray-200' 
                      : 'bg-black/95 backdrop-blur-xl border-white/20'
                  }`}>
                    {servicesItems.map((item, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          router.push(item.href)
                          setServicesDropdownOpen(false)
                        }}
                        className={`w-full text-left px-5 py-4 transition-all border-b last:border-b-0 group ${
                          scrolled
                            ? 'hover:bg-blue-50 border-gray-100'
                            : 'hover:bg-white/10 border-white/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className={`font-bold text-base mb-1 ${scrolled ? 'text-black group-hover:text-blue-600' : 'text-white'}`}>
                              {item.label}
                            </div>
                            <div className={`text-xs font-medium mb-1 ${scrolled ? 'text-gray-700' : 'text-gray-300'}`}>
                              {item.sublabel}
                            </div>
                            <div className={`text-xs ${scrolled ? 'text-gray-500' : 'text-gray-400'}`}>
                              {item.description}
                            </div>
                          </div>
                          <svg 
                            className={`w-5 h-5 flex-shrink-0 mt-1 transition-transform group-hover:translate-x-1 ${
                              scrolled ? 'text-gray-400 group-hover:text-blue-600' : 'text-gray-500'
                            }`} 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Pricing */}
            <button
              onClick={() => scrollToSection('pricing')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                scrolled
                  ? 'text-gray-700 hover:text-black hover:bg-gray-100'
                  : 'text-gray-300 hover:text-white hover:bg-white/10'
              }`}
            >
              {t('header.pricing')}
            </button>
          </nav>

          {/* Right Side */}
          <div className="flex items-center gap-3 ml-auto">
              {/* Phone */}
            <a
              href={`tel:${t('header.phone')}`}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                scrolled
                  ? 'text-gray-700 hover:text-black hover:bg-gray-100'
                  : 'text-gray-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
              <span className="hidden lg:inline">{t('header.phone')}</span>
            </a>
            {/* Language Switcher */}
            <div
              className={`hidden md:flex items-center gap-1 rounded-full p-1 ${
                scrolled ? 'bg-gray-100' : 'bg-white/10'
              }`}
              role="group"
              aria-label="Language selector"
            >
              <button
                onClick={() => setLanguage('en')}
                aria-label="Switch to English"
                aria-pressed={language === 'en'}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  language === 'en'
                    ? scrolled
                      ? 'bg-black text-white shadow-sm'
                      : 'bg-white text-black'
                    : scrolled
                    ? 'text-gray-600 hover:text-black'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLanguage('vi')}
                aria-label="Chuyển sang Tiếng Việt"
                aria-pressed={language === 'vi'}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  language === 'vi'
                    ? scrolled
                      ? 'bg-black text-white shadow-sm'
                      : 'bg-white text-black'
                    : scrolled
                    ? 'text-gray-600 hover:text-black'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                VI
              </button>
            </div>

            {/* Login Button */}
            <button
              onClick={() => router.push('/login')}
              aria-label={t('header.login')}
              className={`hidden md:flex items-center gap-2 px-6 py-2.5 rounded-full font-semibold text-sm transition-all ${
                scrolled
                  ? 'bg-black text-white hover:bg-gray-900 shadow-sm hover:shadow-md'
                  : 'bg-white text-black hover:bg-gray-100'
              }`}
            >
              <span>{t('header.login')}</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                />
              </svg>
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className={`md:hidden p-2 rounded-lg transition-colors ${
                scrolled
                  ? 'text-black hover:bg-gray-100'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div
            className={`md:hidden py-6 border-t ${
              scrolled ? 'border-gray-200' : 'border-white/10'
            }`}
          >
            <nav className="flex flex-col gap-2">
              {/* Services - Mobile */}
              <div>
                <div className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider ${
                  scrolled ? 'text-gray-500' : 'text-gray-600'
                }`}>
                  {t('header.services')}
                </div>
                {servicesItems.map((item, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      router.push(item.href)
                      setMobileMenuOpen(false)
                    }}
                    className={`w-full text-left px-6 py-3 rounded-lg transition-colors ${
                      scrolled
                        ? 'text-gray-700 hover:bg-gray-100'
                        : 'text-gray-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-bold text-base mb-1">{item.label}</div>
                    <div className={`text-xs font-medium mb-1 ${scrolled ? 'text-gray-600' : 'text-gray-400'}`}>
                      {item.sublabel}
                    </div>
                    <div className={`text-xs ${scrolled ? 'text-gray-500' : 'text-gray-500'}`}>
                      {item.description}
                    </div>
                  </button>
                ))}
              </div>

              {/* Pricing - Mobile */}
              <button
                onClick={() => scrollToSection('pricing')}
                className={`text-left px-4 py-3 rounded-lg font-medium transition-colors ${
                  scrolled
                    ? 'text-gray-700 hover:bg-gray-100'
                    : 'text-gray-300 hover:bg-white/10'
                }`}
              >
                {t('header.pricing')}
              </button>

              {/* Phone */}
              <a
                href={`tel:${t('header.phone')}`}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
                  scrolled
                    ? 'text-gray-700 hover:bg-gray-100'
                    : 'text-gray-300 hover:bg-white/10'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                {t('header.phone')}
              </a>

              {/* Language Switcher Mobile */}
              <div className="flex items-center gap-2 px-4 py-3">
                <span
                  className={`text-sm font-medium ${
                    scrolled ? 'text-gray-600' : 'text-gray-400'
                  }`}
                >
                  Language:
                </span>
                <div
                  className={`flex items-center gap-1 rounded-full p-1 ${
                    scrolled ? 'bg-gray-100' : 'bg-white/10'
                  }`}
                >
                  <button
                    onClick={() => setLanguage('en')}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      language === 'en'
                        ? scrolled
                          ? 'bg-black text-white'
                          : 'bg-white text-black'
                        : scrolled
                        ? 'text-gray-600'
                        : 'text-gray-400'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => setLanguage('vi')}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      language === 'vi'
                        ? scrolled
                          ? 'bg-black text-white'
                          : 'bg-white text-black'
                        : scrolled
                        ? 'text-gray-600'
                        : 'text-gray-400'
                    }`}
                  >
                    VI
                  </button>
                </div>
              </div>

              {/* Login Button Mobile */}
              <button
                onClick={() => {
                  router.push('/login')
                  setMobileMenuOpen(false)
                }}
                className={`mt-4 mx-4 px-6 py-3 rounded-full font-semibold text-center transition-all ${
                  scrolled
                    ? 'bg-black text-white hover:bg-gray-900'
                    : 'bg-white text-black hover:bg-gray-100'
                }`}
              >
                {t('header.login')}
              </button>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
