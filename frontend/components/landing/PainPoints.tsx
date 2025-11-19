export default function PainPoints() {
  const painPoints = [
    {
      number: '01',
      title: 'Where Are My Vehicles?',
      description: 'Your fleet is a black box. No GPS tracking, no real-time updates. Just endless phone calls asking "Where are you?" while customers wait and competitors win.',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    },
    {
      number: '02',
      title: 'Drowning in Paperwork',
      description: 'Spreadsheets, sticky notes, and manual logs eating your day. Your team spends hours on data entry instead of growing the business. One mistake costs thousands.',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      )
    },
    {
      number: '03',
      title: 'Burning Money on Fuel',
      description: 'Drivers taking scenic routes. No fuel tracking. No route optimization. Watch your profit margins evaporate with every unnecessary kilometer and wasted liter.',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    {
      number: '04',
      title: 'Communication Chaos',
      description: 'Drivers unreachable. Managers guessing. Customers calling angry. Your logistics operation runs on hope and prayer instead of data and coordination.',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      )
    },
    {
      number: '05',
      title: 'Incidents Go Unnoticed',
      description: 'Accidents, breakdowns, delays - you find out too late. No incident tracking means no prevention, no accountability, and mounting insurance costs.',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      )
    },
    {
      number: '06',
      title: 'Zero Accountability',
      description: 'Who drove what? When? Where? No audit trail means no answers when things go wrong. Your business runs blind without historical data or insights.',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      )
    }
  ]

  return (
    <section className="py-24 md:py-32 bg-gradient-to-b from-gray-50 to-white relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, black 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-100 text-red-600 text-sm font-semibold rounded-full mb-6">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span>THE PROBLEM</span>
            </div>
            
            <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold text-gray-900 mb-6 leading-tight">
              Your logistics is{' '}
              <span className="relative inline-block">
                <span className="relative z-10 bg-gradient-to-r from-red-600 via-orange-600 to-red-600 bg-clip-text text-transparent">
                  bleeding money
                </span>
                <svg className="absolute -bottom-2 left-0 w-full" height="12" viewBox="0 0 300 12" fill="none">
                  <path d="M2 10C50 5 100 2 150 5C200 8 250 5 298 10" stroke="#EF4444" strokeWidth="3" strokeLinecap="round"/>
                </svg>
              </span>
            </h2>
            
            <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Every day without modern fleet management costs you{' '}
              <span className="font-bold text-gray-900">thousands</span> in wasted fuel, lost time, and missed opportunities.
            </p>
          </div>

          {/* Scroll Hint */}
          <div className="flex items-center justify-center gap-2 mb-8 text-sm text-gray-500">
            <svg className="w-5 h-5 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
            <span className="font-medium">Scroll horizontally to explore</span>
          </div>

          {/* Scrollable Cards */}
          <div className="overflow-x-auto overflow-y-hidden pb-8 -mx-6 px-6 snap-x snap-mandatory">
            <div className="flex gap-6 w-max">
              {painPoints.map((point, index) => (
                <div
                  key={index}
                  className="group relative bg-white border border-gray-200 rounded-2xl p-8 hover:border-black hover:shadow-2xl transition-all duration-500 cursor-pointer w-[380px] flex-shrink-0 snap-start overflow-hidden"
                >
                  {/* Gradient Background on Hover */}
                  <div className="absolute inset-0 bg-gradient-to-br from-black to-gray-900 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  {/* Content */}
                  <div className="relative z-10">
                    {/* Number & Icon */}
                    <div className="flex items-start justify-between mb-6">
                      <div className="text-5xl font-bold text-gray-200 group-hover:text-white/20 transition-colors">
                        {point.number}
                      </div>
                      <div className="p-3 bg-gray-100 group-hover:bg-white/10 rounded-xl text-gray-600 group-hover:text-white transition-all">
                        {point.icon}
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-2xl font-bold text-gray-900 group-hover:text-white mb-4 transition-colors">
                      {point.title}
                    </h3>

                    {/* Description */}
                    <p className="text-gray-600 group-hover:text-gray-300 leading-relaxed transition-colors">
                      {point.description}
                    </p>

                    {/* Hover Arrow */}
                    <div className="mt-6 flex items-center gap-2 text-black group-hover:text-white opacity-0 group-hover:opacity-100 transition-all transform translate-x-0 group-hover:translate-x-2">
                      <span className="text-sm font-semibold">Learn more</span>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>

                  {/* Corner Accent */}
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-red-500/10 to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="text-center mt-16">
            <p className="text-gray-600 mb-6">Sound familiar? You're not alone.</p>
            <button className="px-8 py-4 bg-black text-white font-semibold rounded-full hover:bg-gray-900 transition-all hover:scale-105 shadow-lg hover:shadow-xl">
              See How We Fix This →
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .overflow-x-auto::-webkit-scrollbar {
          display: none;
        }
        .overflow-x-auto {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </section>
  )
}
