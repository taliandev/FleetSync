/**
 * Design Tokens - Centralized design system
 * 
 * Usage:
 * import { tokens } from '@/lib/design-tokens'
 * <div className={tokens.bg.subtle}>
 */

export const tokens = {
  // Background opacities
  bg: {
    subtle: 'bg-white/5',      // Very light background
    default: 'bg-white/10',    // Standard background
    medium: 'bg-white/15',     // Medium emphasis
    strong: 'bg-white/20',     // Strong emphasis
  },
  
  // Border opacities
  border: {
    subtle: 'border-white/10',   // Subtle borders
    default: 'border-white/20',  // Standard borders
    strong: 'border-white/30',   // Emphasized borders
  },
  
  // Text colors
  text: {
    primary: 'text-white',
    secondary: 'text-gray-400',
    tertiary: 'text-gray-500',
    inverse: 'text-black',
  },
  
  // Spacing
  spacing: {
    section: 'py-24 md:py-32',           // Standard section padding
    sectionSmall: 'py-16 md:py-20',     // Smaller section padding
    container: 'container mx-auto px-6', // Container with padding
  },
  
  // Border radius
  radius: {
    sm: 'rounded-lg',
    md: 'rounded-xl',
    lg: 'rounded-2xl',
    xl: 'rounded-3xl',
    full: 'rounded-full',
  },
  
  // Shadows
  shadow: {
    sm: 'shadow-sm',
    md: 'shadow-md',
    lg: 'shadow-lg',
    xl: 'shadow-xl',
    '2xl': 'shadow-2xl',
  },
  
  // Transitions
  transition: {
    fast: 'transition-all duration-200',
    default: 'transition-all duration-300',
    slow: 'transition-all duration-500',
  },
  
  // Button variants
  button: {
    primary: 'bg-white text-black hover:bg-gray-100 font-semibold rounded-full transition-all',
    secondary: 'bg-white/10 text-white border border-white/20 hover:bg-white/20 font-semibold rounded-full transition-all',
    ghost: 'text-white hover:bg-white/10 font-semibold rounded-full transition-all',
    dark: 'bg-black text-white hover:bg-gray-900 font-semibold rounded-full transition-all',
  },
  
  // Card styles
  card: {
    default: 'bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl',
    hover: 'bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl hover:bg-white/10 hover:border-white/20 transition-all',
    elevated: 'bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl shadow-xl',
  },
  
  // Icon sizes
  icon: {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
    xl: 'w-8 h-8',
    '2xl': 'w-12 h-12',
  },
  
  // Typography
  typography: {
    h1: 'text-5xl md:text-6xl lg:text-7xl font-bold',
    h2: 'text-4xl md:text-5xl lg:text-6xl font-bold',
    h3: 'text-3xl md:text-4xl font-bold',
    h4: 'text-2xl md:text-3xl font-bold',
    body: 'text-base md:text-lg',
    small: 'text-sm',
    xs: 'text-xs',
  },
}

// Helper function to combine token classes
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

// Dark mode variants (for sections with light backgrounds)
export const darkTokens = {
  bg: {
    subtle: 'bg-black/5',
    default: 'bg-black/10',
    medium: 'bg-black/15',
    strong: 'bg-black/20',
  },
  border: {
    subtle: 'border-black/10',
    default: 'border-black/20',
    strong: 'border-black/30',
  },
  text: {
    primary: 'text-black',
    secondary: 'text-gray-600',
    tertiary: 'text-gray-500',
    inverse: 'text-white',
  },
}
