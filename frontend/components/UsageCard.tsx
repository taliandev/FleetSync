'use client'

import { LucideIcon } from 'lucide-react'

interface UsageCardProps {
  title: string
  current: number
  max: number
  icon: LucideIcon
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red'
  unit?: string
}

export default function UsageCard({
  title,
  current,
  max,
  icon: Icon,
  color = 'blue',
  unit = ''
}: UsageCardProps) {
  const isUnlimited = max === -1
  const safeMax = max ?? 0
  const safeCurrent = current ?? 0
  const percentage = isUnlimited ? 0 : safeMax > 0 ? (safeCurrent / safeMax) * 100 : 0

  const getColor = () => {
    if (isUnlimited) return 'blue'
    if (percentage >= 100) return 'red'
    if (percentage >= 80) return 'orange'
    return color
  }

  const activeColor = getColor()

  const colorClasses = {
    blue: {
      bg: 'bg-blue-500/10 dark:bg-blue-500/20',
      text: 'text-blue-600 dark:text-blue-400',
      progress: 'bg-blue-500'
    },
    green: {
      bg: 'bg-green-500/10 dark:bg-green-500/20',
      text: 'text-green-600 dark:text-green-400',
      progress: 'bg-green-500'
    },
    purple: {
      bg: 'bg-purple-500/10 dark:bg-purple-500/20',
      text: 'text-purple-600 dark:text-purple-400',
      progress: 'bg-purple-500'
    },
    orange: {
      bg: 'bg-orange-500/10 dark:bg-orange-500/20',
      text: 'text-orange-600 dark:text-orange-400',
      progress: 'bg-orange-500'
    },
    red: {
      bg: 'bg-red-500/10 dark:bg-red-500/20',
      text: 'text-red-600 dark:text-red-400',
      progress: 'bg-red-500'
    }
  }

  const colors = colorClasses[activeColor]

  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 hover:shadow-lg transition-all">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${colors.bg}`}>
          <Icon className={`w-6 h-6 ${colors.text}`} />
        </div>
        {!isUnlimited && (
          <span
            className={`text-2xl font-bold ${
              percentage >= 100
                ? 'text-red-600 dark:text-red-400'
                : percentage >= 80
                ? 'text-orange-600 dark:text-orange-400'
                : 'text-black dark:text-white'
            }`}
          >
            {percentage.toFixed(0)}%
          </span>
        )}
      </div>

      <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
        {title}
      </h3>

      <div className="flex items-baseline gap-2 mb-3">
        <span className="text-3xl font-bold text-black dark:text-white">
          {(current ?? 0).toLocaleString()}
        </span>
        <span className="text-lg text-gray-500 dark:text-gray-400">
          / {isUnlimited ? '∞' : (max ?? 0).toLocaleString()} {unit}
        </span>
      </div>

      {!isUnlimited && (
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${colors.progress}`}
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>
      )}

      {isUnlimited && (
        <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400">
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
          Unlimited
        </div>
      )}
    </div>
  )
}
