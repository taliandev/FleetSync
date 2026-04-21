'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import { Globe } from 'lucide-react'

export default function SimpleHeader() {
  const router = useRouter()
  const { language, setLanguage, t } = useLanguage()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl shadow-lg border-b border-gray-200 dark:border-white/10'
          : 'bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-white/10'
      }`}
    >
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link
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
            <span className="text-xl font-bold text-black dark:text-white">
              FleetSync
            </span>
          </Link>

          {/* Right Side */}
          <div className="flex items-center gap-4">
            {/* Language Switcher */}
            <button
              onClick={() => setLanguage(language === 'en' ? 'vi' : 'en')}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 transition-all"
            >
              <Globe className="w-4 h-4" />
              <span className="font-medium">{language === 'en' ? 'EN' : 'VI'}</span>
            </button>

            {/* Login Link */}
            <Link
              href="/login"
              className="text-sm text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              {t('signup.header.login')} <span className="font-semibold">{t('signup.header.login.link')}</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
