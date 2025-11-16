export default function DriverApp() {
  return (
    <section className="py-32 bg-black text-white relative overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left: Phone mockups */}
            <div className="relative flex justify-center lg:justify-start">
              <div className="relative">
                {/* Main phone */}
                <div className="relative z-10 w-72 bg-zinc-900 rounded-[3rem] p-4 border-4 border-zinc-800 shadow-2xl">
                  <div className="bg-black rounded-[2.5rem] overflow-hidden">
                    {/* Notch */}
                    <div className="h-8 bg-black flex items-center justify-center">
                      <div className="w-32 h-6 bg-zinc-900 rounded-full"></div>
                    </div>
                    
                    {/* Screen content */}
                    <div className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-mono text-gray-500">ACTIVE TRIP</div>
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                      </div>
                      
                      <div className="bg-zinc-900 rounded-2xl p-6 space-y-3">
                        <div className="h-3 bg-zinc-800 rounded w-3/4"></div>
                        <div className="h-3 bg-zinc-800 rounded w-1/2"></div>
                      </div>

                      <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 rounded-2xl h-48 flex items-center justify-center">
                        <div className="text-4xl">🗺️</div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white text-black rounded-xl p-4 text-center font-semibold">
                          Start
                        </div>
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
                          Report
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Background phone */}
                <div className="absolute -right-12 top-12 w-64 bg-zinc-900 rounded-[3rem] p-4 border-4 border-zinc-800 opacity-30 blur-sm">
                  <div className="bg-black rounded-[2.5rem] h-[500px]"></div>
                </div>
              </div>
            </div>

            {/* Right: Content */}
            <div>
              <div className="inline-block px-4 py-2 bg-white text-black text-sm font-mono mb-6">
                FOR DRIVERS
              </div>
              <h2 className="text-5xl md:text-6xl font-bold mb-8">
                Mobile-first
                <br />
                <span className="text-gray-500">experience</span>
              </h2>
              
              <div className="space-y-6">
                {[
                  {
                    title: 'Accept & Start',
                    description: 'Get trip notifications. Accept and start with one tap.'
                  },
                  {
                    title: 'Auto GPS Tracking',
                    description: 'Location updates every 5 seconds. Completely automatic.'
                  },
                  {
                    title: 'Instant Reporting',
                    description: 'Report issues with photos. Managers notified immediately.'
                  }
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <div className="flex-shrink-0 w-8 h-8 bg-white text-black rounded-full flex items-center justify-center font-mono text-xs font-bold">
                      {i + 1}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                      <p className="text-gray-400">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-12 flex items-center gap-4">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="w-10 h-10 rounded-full bg-zinc-800 border-2 border-black"></div>
                  ))}
                </div>
                <div className="text-sm text-gray-400">
                  <span className="text-white font-semibold">500+</span> drivers using daily
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
