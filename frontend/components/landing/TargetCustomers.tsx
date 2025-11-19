export default function TargetCustomers() {
  const customers = [
    {
      title: 'Long-Haul Transport',
      subtitle: 'Inter-city & cross-country routes',
      description: 'Optimize fuel costs and driver schedules for long-distance operations',
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      stats: '500+ km routes'
    },
    {
      title: 'Container Logistics',
      subtitle: 'Heavy cargo & specialized freight',
      description: 'Track high-value shipments with real-time visibility and security',
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      stats: '20+ ton capacity'
    },
    {
      title: 'Fleet Operators',
      subtitle: 'Multi-vehicle management',
      description: 'Centralized control for fleets of 10 to 100+ vehicles',
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      stats: '10-100+ vehicles'
    },
    {
      title: '3PL & Forwarders',
      subtitle: 'Full-service logistics providers',
      description: 'End-to-end visibility for complex multi-client operations',
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      stats: 'Multi-client ops'
    }
  ]

  const testimonials = [
    {
      quote: "SLog transformed our operations. We cut fuel costs by 28% and reduced paperwork by 90%. The ROI was immediate.",
      author: "Nguyen Van Minh",
      role: "Operations Director",
      company: "VietTrans Logistics",
      fleet: "45 trucks",
      image: "NVM"
    },
    {
      quote: "Real-time tracking changed everything. Our customers love the transparency, and we can finally manage our fleet efficiently.",
      author: "Tran Thi Lan",
      role: "Fleet Manager",
      company: "Saigon Express",
      fleet: "32 vehicles",
      image: "TTL"
    }
  ]

  return (
    <section className="py-24 md:py-32 bg-black text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_50%,#000_70%,transparent_100%)]" />

      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 text-white text-sm font-semibold rounded-full mb-8">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
              </svg>
              <span>WHO WE SERVE</span>
            </div>

            <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Built for{' '}
              <span className="relative inline-block">
                <span className="relative z-10">professionals</span>
                <span className="absolute bottom-2 left-0 w-full h-3 bg-white/20 -rotate-1" />
              </span>
            </h2>

            <p className="text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto">
              Trusted by Vietnam's leading logistics companies
            </p>
          </div>

          {/* Customer Cards */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-24">
            {customers.map((customer, i) => (
              <div
                key={i}
                className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 hover:bg-white hover:text-black transition-all duration-500 cursor-pointer overflow-hidden"
              >
                {/* Hover Gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/0 to-white/0 group-hover:from-white group-hover:to-gray-100 transition-all duration-500 -z-10" />

                {/* Icon */}
                <div className="mb-6 text-white group-hover:text-black transition-colors">
                  {customer.icon}
                </div>

                {/* Stats Badge */}
                <div className="inline-block px-3 py-1 bg-white/10 group-hover:bg-black/10 rounded-full text-xs font-mono mb-4 transition-colors">
                  {customer.stats}
                </div>

                {/* Content */}
                <h3 className="text-2xl font-bold mb-2 group-hover:text-black transition-colors">
                  {customer.title}
                </h3>
                <p className="text-sm text-gray-400 group-hover:text-gray-600 mb-3 transition-colors">
                  {customer.subtitle}
                </p>
                <p className="text-sm text-gray-500 group-hover:text-gray-700 leading-relaxed transition-colors">
                  {customer.description}
                </p>

                {/* Arrow */}
                <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-gray-500 group-hover:text-black transition-all">
                  <span>Learn more</span>
                  <svg className="w-4 h-4 transform group-hover:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>

                {/* Corner Accent */}
                <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-white/10 to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            ))}
          </div>

          {/* Testimonials */}
          <div className="grid md:grid-cols-2 gap-8">
            {testimonials.map((testimonial, i) => (
              <div
                key={i}
                className="relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 md:p-10 hover:border-white/30 transition-all"
              >
                {/* Quote Mark */}
                <div className="text-6xl text-white/20 font-serif mb-4">"</div>

                {/* Quote */}
                <blockquote className="text-xl md:text-2xl font-medium mb-8 leading-relaxed">
                  {testimonial.quote}
                </blockquote>

                {/* Author */}
                <div className="flex items-start gap-4 pt-6 border-t border-white/10">
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <div className="w-16 h-16 bg-gradient-to-br from-white via-gray-200 to-gray-300 rounded-2xl flex items-center justify-center text-xl font-bold text-black shadow-lg">
                      {testimonial.image}
                    </div>
                    {/* Verified Badge on Avatar */}
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-black">
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="text-lg font-bold text-white">{testimonial.author}</div>
                      <div className="px-2 py-0.5 bg-white/10 rounded text-xs font-semibold text-gray-300">
                        {testimonial.fleet}
                      </div>
                    </div>
                    <div className="text-sm text-gray-400 mb-1">{testimonial.role}</div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                      <span className="font-medium">{testimonial.company}</span>
                    </div>
                  </div>
                </div>

                {/* Verified Badge */}
                <div className="absolute top-8 right-8 flex items-center gap-1 px-3 py-1 bg-green-500/20 border border-green-500/30 rounded-full text-xs text-green-400">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Verified</span>
                </div>
              </div>
            ))}
          </div>

         
        </div>
      </div>
    </section>
  )
}
