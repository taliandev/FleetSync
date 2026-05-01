'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { translations, type TranslationKey } from '@/lib/translations'

type Language = 'en' | 'vi'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Initialize with default, no localStorage read on mount (faster)
  const [language, setLanguage] = useState<Language>('vi')
  const [mounted, setMounted] = useState(false)

  // Load language from localStorage AFTER mount (non-blocking)
  useEffect(() => {
    setMounted(true)
    const savedLanguage = localStorage.getItem('fleetsync-language') as Language
    if (savedLanguage && (savedLanguage === 'en' || savedLanguage === 'vi')) {
      setLanguage(savedLanguage)
    }
  }, [])

  // Save language to localStorage when it changes
  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang)
    if (mounted) {
      localStorage.setItem('fleetsync-language', lang)
    }
  }

  const t = (key: string): string => {
    return translations[language][key as TranslationKey] || key
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
