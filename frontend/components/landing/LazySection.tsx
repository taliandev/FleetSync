'use client'

import { ReactNode } from 'react'
import { useInView } from '@/hooks/useInView'

interface LazySectionProps {
  children: ReactNode
  fallback?: ReactNode
  threshold?: number
  rootMargin?: string
  className?: string
}

export default function LazySection({
  children,
  fallback = null,
  threshold = 0.1,
  rootMargin = '200px',
  className = '',
}: LazySectionProps) {
  const { ref, isInView } = useInView({ threshold, rootMargin, triggerOnce: true })

  return (
    <div ref={ref} className={className}>
      {isInView ? children : fallback}
    </div>
  )
}
