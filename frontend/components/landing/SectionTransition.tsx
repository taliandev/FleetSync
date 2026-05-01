interface SectionTransitionProps {
  fromColor?: 'white' | 'black'
  toColor?: 'white' | 'black'
}

export default function SectionTransition({
  fromColor = 'white',
  toColor = 'black',
}: SectionTransitionProps) {
  // Sử dụng màu "Off-Black" (10, 10, 10) để nhìn sang hơn đen tuyệt đối
  const from = fromColor === 'white' ? '255, 255, 255' : '10, 10, 10'
  const to = toColor === 'white' ? '255, 255, 255' : '10, 10, 10'

  return (
    <div 
      className="w-full h-16 md:h-24 relative z-0"
      style={{ 
        background: `linear-gradient(to bottom, 
          rgba(${from}, 1) 0%, 
          rgba(${from}, 0.6) 40%, 
          rgba(${to}, 0.6) 60%, 
          rgba(${to}, 1) 100%
        )`,
      }}
    />
  )
}