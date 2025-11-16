export default function DashboardManager() {
  return (
    <section className="py-32 bg-black relative overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left: Content */}
            <div>
              <div className="inline-block px-4 py-2 bg-white text-black text-sm font-mono mb-6">
                FOR MANAGERS
              </div>
              <h2 className="text-5xl md:text-6xl font-bold text-white mb-8">
                Command center
                <br />
                <span className="text-gray-500">for your fleet</span>
              </h2>
              
              <div className="space-y-8">
                {[
                  {
                    title: 'Real-Time Overview',
                    description: 'See every vehicle, every route, every driver. All in one glance.'
                  },
                  {
                    title: 'One-Click Dispatch',
                    description: 'Assign trips instantly. No phone calls, no confusion.'
                  },
                  {
                    title: 'Performance Analytics',
                    description: 'Track KPIs, fuel efficiency, and driver behavior automatically.'
                  }
                ].map((item, i) => (
                  <div key={i} className="flex gap-6">
                    <div className="flex-shrink-0 w-12 h-12 bg-white text-black rounded-full flex items-center justify-center font-mono text-sm font-bold">
                      {String(i + 1).padStart(2, '0')}
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-white mb-2">{item.title}</h3>
                      <p className="text-gray-400 leading-relaxed">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Dashboard mockup */}
            <div className="relative">
              <div className="absolute inset-0 bg-white/5 rounded-3xl blur-3xl"></div>
              
              <div className="relative bg-zinc-900 border border-white/10 rounded-3xl p-8 shadow-2xl">
                {/* Browser chrome */}
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  {[
                    { label: 'Active', value: '24', color: 'text-green-400' },
                    { label: 'Completed', value: '156', color: 'text-blue-400' },
                    { label: 'Idle', value: '8', color: 'text-yellow-400' },
                    { label: 'Alerts', value: '3', color: 'text-red-400' }
                  ].map((stat, i) => (
                    <div key={i} className="bg-black border border-white/10 rounded-xl p-4">
                      <div className={`text-3xl font-bold ${stat.color} mb-1`}>
                        {stat.value}
                      </div>
                      <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Chart placeholder */}
                <div className="bg-black border border-white/10 rounded-xl p-6 h-48 flex items-end justify-between gap-2">
                  {[40, 70, 45, 80, 60, 90, 55, 75].map((height, i) => (
                    <div
                      key={i}
                      className="flex-1 bg-gradient-to-t from-white to-gray-400 rounded-t"
                      style={{ height: `${height}%` }}
                    ></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
