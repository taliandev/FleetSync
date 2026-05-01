'use client'

import { ReactNode } from 'react'
import AnimatedGrid from './AnimatedGrid'

interface DarkSectionWrapperProps {
  children: ReactNode
  className?: string
  gridColor?: string
  gridOpacity?: number
}

export default function DarkSectionWrapper({
  children,
  className = '',
  gridColor = 'rgba(59, 130, 246, 0.5)', // blue-500 with higher opacity
  gridOpacity = 0.6, // Increased default opacity
}: DarkSectionWrapperProps) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <AnimatedGrid lineColor={gridColor} opacity={gridOpacity} />
      <div className="relative z-10">
        {children}
      </div>
    </div>
  )
}
