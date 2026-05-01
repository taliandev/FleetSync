'use client'

interface AnimatedGridProps {
  className?: string
  lineColor?: string
  opacity?: number
}

export default function AnimatedGrid({ 
  className = '', 
  lineColor = 'rgba(59, 130, 246, 0.6)', // Cyan/blue neon
  opacity = 0.7
}: AnimatedGridProps) {
  const glowColor = lineColor.replace('0.6', '1')
  
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none z-0 ${className}`}>
      {/* Circuit Board Base Pattern */}
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `
            linear-gradient(${lineColor} 0.5px, transparent 0.5px),
            linear-gradient(90deg, ${lineColor} 0.5px, transparent 0.5px)
          `,
          backgroundSize: '50px 50px',
        }}
      />

      {/* Horizontal Circuit Lines with Corners */}
      {[...Array(4)].map((_, i) => (
        <div key={`circuit-h-${i}`} className="absolute" style={{ top: `${20 + i * 20}%` }}>
          {/* Main horizontal line */}
          <div 
            className="absolute h-[2px] animate-circuit-flow-h"
            style={{
              width: '60%',
              left: '5%',
              background: `linear-gradient(90deg, transparent, ${lineColor}, ${lineColor}, transparent)`,
              boxShadow: `0 0 10px ${glowColor}, 0 0 20px ${glowColor}`,
              animationDelay: `${i * 1.5}s`,
              opacity: opacity,
            }}
          />
          {/* Corner connectors */}
          <div 
            className="absolute w-[20px] h-[20px] border-l-2 border-b-2 animate-pulse-glow"
            style={{
              left: '25%',
              top: '-10px',
              borderColor: lineColor,
              boxShadow: `0 0 10px ${glowColor}`,
              animationDelay: `${i * 1.5 + 0.5}s`,
              opacity: opacity,
            }}
          />
          <div 
            className="absolute w-[20px] h-[20px] border-r-2 border-t-2 animate-pulse-glow"
            style={{
              left: '50%',
              top: '-10px',
              borderColor: lineColor,
              boxShadow: `0 0 10px ${glowColor}`,
              animationDelay: `${i * 1.5 + 1}s`,
              opacity: opacity,
            }}
          />
        </div>
      ))}

      {/* Vertical Circuit Lines */}
      {[...Array(5)].map((_, i) => (
        <div 
          key={`circuit-v-${i}`}
          className="absolute w-[2px] animate-circuit-flow-v"
          style={{
            height: '40%',
            left: `${15 + i * 18}%`,
            top: '10%',
            background: `linear-gradient(180deg, transparent, ${lineColor}, ${lineColor}, transparent)`,
            boxShadow: `0 0 10px ${glowColor}, 0 0 20px ${glowColor}`,
            animationDelay: `${i * 1.2}s`,
            opacity: opacity,
          }}
        />
      ))}

      {/* Circuit Nodes/Dots */}
      {[...Array(12)].map((_, i) => (
        <div
          key={`node-${i}`}
          className="absolute animate-node-pulse"
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: glowColor,
            left: `${10 + (i % 4) * 25}%`,
            top: `${15 + Math.floor(i / 4) * 30}%`,
            boxShadow: `0 0 15px ${glowColor}, 0 0 30px ${glowColor}`,
            animationDelay: `${i * 0.3}s`,
            opacity: opacity,
          }}
        >
          {/* Outer ring */}
          <div 
            className="absolute inset-0 rounded-full border-2 animate-ring-expand"
            style={{
              borderColor: lineColor,
              animationDelay: `${i * 0.3}s`,
            }}
          />
        </div>
      ))}

      {/* Diagonal Tech Lines */}
      {[...Array(3)].map((_, i) => (
        <div
          key={`diag-${i}`}
          className="absolute animate-diagonal-scan"
          style={{
            width: '200px',
            height: '2px',
            background: `linear-gradient(90deg, transparent, ${lineColor}, transparent)`,
            transform: `rotate(${-30 + i * 15}deg)`,
            left: `${20 + i * 30}%`,
            top: `${25 + i * 20}%`,
            boxShadow: `0 0 10px ${glowColor}`,
            animationDelay: `${i * 2}s`,
            opacity: opacity * 0.8,
          }}
        />
      ))}

      {/* Corner Brackets - Tech Frame */}
      {[
        { top: '10%', left: '10%', rotate: '0deg' },
        { top: '10%', right: '10%', rotate: '90deg' },
        { bottom: '10%', left: '10%', rotate: '-90deg' },
        { bottom: '10%', right: '10%', rotate: '180deg' },
      ].map((pos, i) => (
        <div
          key={`bracket-${i}`}
          className="absolute w-[40px] h-[40px] animate-bracket-glow"
          style={{
            ...pos,
            transform: `rotate(${pos.rotate})`,
            borderTop: `2px solid ${lineColor}`,
            borderLeft: `2px solid ${lineColor}`,
            boxShadow: `0 0 15px ${glowColor}`,
            animationDelay: `${i * 0.5}s`,
            opacity: opacity,
          }}
        />
      ))}

      {/* Data Flow Particles */}
      {[...Array(8)].map((_, i) => (
        <div
          key={`particle-${i}`}
          className="absolute w-[4px] h-[4px] rounded-full animate-data-flow"
          style={{
            background: glowColor,
            left: `${10 + i * 12}%`,
            top: `${20 + (i % 3) * 25}%`,
            boxShadow: `0 0 10px ${glowColor}, 0 0 20px ${glowColor}`,
            animationDelay: `${i * 0.6}s`,
            opacity: opacity,
          }}
        />
      ))}

      {/* Scanning Line Effect */}
      <div 
        className="absolute w-full h-[2px] animate-scan-line"
        style={{
          background: `linear-gradient(90deg, transparent, ${glowColor}, transparent)`,
          boxShadow: `0 0 20px ${glowColor}, 0 0 40px ${glowColor}`,
          opacity: opacity * 0.6,
        }}
      />

      {/* Tech Grid Overlay with Fade */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: `
            repeating-linear-gradient(0deg, ${lineColor} 0px, transparent 1px, transparent 100px),
            repeating-linear-gradient(90deg, ${lineColor} 0px, transparent 1px, transparent 100px)
          `,
          opacity: opacity * 0.2,
          maskImage: 'radial-gradient(ellipse 70% 70% at 50% 50%, black 30%, transparent 100%)',
        }}
      />
    </div>
  )
}
