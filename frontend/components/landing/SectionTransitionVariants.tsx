interface SectionTransitionProps {
  fromColor?: 'white' | 'black'
  toColor?: 'white' | 'black'
  variant?: 'original' | 'shorter' | 'less-gray' | 'direct-fade' | 'with-blur'
}

export default function SectionTransition({
  fromColor = 'white',
  toColor = 'black',
  variant = 'original',
}: SectionTransitionProps) {
  const from = fromColor === 'white' ? '255, 255, 255' : '10, 10, 10'
  const to = toColor === 'white' ? '255, 255, 255' : '10, 10, 10'
  const midGray = '128, 128, 128'

  // OPTION 1: Original (hiện tại)
  if (variant === 'original') {
    return (
      <div 
        className="w-full h-32 md:h-48 relative z-0"
        style={{ 
          background: `linear-gradient(to bottom, 
            rgba(${from}, 1) 0%, 
            rgba(${from}, 0.9) 15%, 
            rgba(${midGray}, 0.3) 50%, 
            rgba(${to}, 0.9) 85%, 
            rgba(${to}, 1) 100%
          )`,
        }}
      />
    )
  }

  // OPTION 2: Shorter - Giảm chiều cao
  if (variant === 'shorter') {
    return (
      <div 
        className="w-full h-16 md:h-24 relative z-0"
        style={{ 
          background: `linear-gradient(to bottom, 
            rgba(${from}, 1) 0%, 
            rgba(${from}, 0.9) 15%, 
            rgba(${midGray}, 0.3) 50%, 
            rgba(${to}, 0.9) 85%, 
            rgba(${to}, 1) 100%
          )`,
        }}
      />
    )
  }

  // OPTION 3: Less Gray - Giảm opacity màu xám
  if (variant === 'less-gray') {
    return (
      <div 
        className="w-full h-32 md:h-48 relative z-0"
        style={{ 
          background: `linear-gradient(to bottom, 
            rgba(${from}, 1) 0%, 
            rgba(${from}, 0.9) 15%, 
            rgba(${midGray}, 0.15) 50%, 
            rgba(${to}, 0.9) 85%, 
            rgba(${to}, 1) 100%
          )`,
        }}
      />
    )
  }

  // OPTION 4: Direct Fade - Không dùng midGray, fade trực tiếp
  if (variant === 'direct-fade') {
    return (
      <div 
        className="w-full h-32 md:h-48 relative z-0"
        style={{ 
          background: `linear-gradient(to bottom, 
            rgba(${from}, 1) 0%, 
            rgba(${from}, 0.7) 30%, 
            rgba(${to}, 0.7) 70%, 
            rgba(${to}, 1) 100%
          )`,
        }}
      />
    )
  }

  // OPTION 5: With Blur - Thêm backdrop blur
  if (variant === 'with-blur') {
    return (
      <div 
        className="w-full h-16 md:h-24 relative z-0 backdrop-blur-sm"
        style={{ 
          background: `linear-gradient(to bottom, 
            rgba(${from}, 1) 0%, 
            rgba(${from}, 0.8) 20%, 
            rgba(${midGray}, 0.2) 50%, 
            rgba(${to}, 0.8) 80%, 
            rgba(${to}, 1) 100%
          )`,
        }}
      />
    )
  }

  return null
}
