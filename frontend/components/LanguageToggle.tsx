'use client'

import { useLanguage } from '@/contexts/LanguageContext'

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage()

  return (
    <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 rounded-lg p-1">
      <button
        onClick={() => setLanguage('en')}
        className={`px-3 py-1.5 rounded text-sm font-medium transition-all ${
          language === 'en'
            ? 'bg-black dark:bg-white text-white dark:text-black'
            : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
        }`}
      >
        EN
      </button>
      <button
        onClick={() => setLanguage('vi')}
        className={`px-3 py-1.5 rounded text-sm font-medium transition-all ${
          language === 'vi'
            ? 'bg-black dark:bg-white text-white dark:text-black'
            : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
        }`}
      >
        VI
      </button>
    </div>
  )
}
