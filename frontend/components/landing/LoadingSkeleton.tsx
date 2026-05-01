export function SectionSkeleton({ isDark = false }: { isDark?: boolean }) {
  const bgClass = isDark ? 'bg-zinc-900' : 'bg-gray-200'
  const containerBg = isDark ? 'bg-black' : 'bg-white'
  
  return (
    <div className={`py-32 ${containerBg} animate-pulse`}>
      <div className="container mx-auto px-6">
        <div className="max-w-4xl mx-auto">
          {/* Title skeleton */}
          <div className={`h-12 ${bgClass} rounded-lg mb-6 w-3/4 mx-auto`}></div>
          <div className={`h-6 ${bgClass} rounded-lg mb-12 w-1/2 mx-auto`}></div>
          
          {/* Content skeleton */}
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`${bgClass} rounded-2xl p-6 h-64`}>
                <div className={`h-4 ${isDark ? 'bg-zinc-800' : 'bg-gray-300'} rounded mb-4 w-3/4`}></div>
                <div className={`h-3 ${isDark ? 'bg-zinc-800' : 'bg-gray-300'} rounded mb-2`}></div>
                <div className={`h-3 ${isDark ? 'bg-zinc-800' : 'bg-gray-300'} rounded mb-2 w-5/6`}></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function MapSkeleton() {
  return (
    <div className="py-32 bg-black animate-pulse">
      <div className="container mx-auto px-6">
        <div className="max-w-7xl mx-auto">
          <div className="h-12 bg-zinc-900 rounded-lg mb-6 w-1/2 mx-auto"></div>
          <div className="h-6 bg-zinc-900 rounded-lg mb-12 w-1/3 mx-auto"></div>
          
          <div className="bg-zinc-900 border border-white/10 rounded-3xl overflow-hidden">
            <div className="h-16 bg-zinc-800 border-b border-white/10"></div>
            <div className="h-[600px] bg-zinc-800 flex items-center justify-center">
              <div className="text-white text-lg">Loading map...</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
