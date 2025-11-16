export default function FeatureGrid() {
  const features = [
    { title: 'Fleet Management', description: 'Complete vehicle and driver database' },
    { title: 'Route Playback', description: 'Replay any trip, anytime' },
    { title: 'Export Reports', description: 'PDF, Excel, CSV - your choice' },
    { title: 'Smart Alerts', description: 'Speed, route deviation, idle time' },
    { title: 'API Integration', description: 'Connect with your ERP system' },
    { title: 'Route Optimization', description: 'AI-powered route suggestions' }
  ]

  return (
    <section className="py-32 bg-white relative">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <div className="inline-block px-4 py-2 bg-black text-white text-sm font-mono mb-6">
              FEATURES
            </div>
            <h2 className="text-5xl md:text-6xl font-bold text-black mb-6">
              Everything you need.
              <br />
              <span className="text-gray-400">Nothing you don't.</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px bg-black">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white p-12 hover:bg-black group transition-all duration-500 cursor-pointer"
              >
                <div className="text-sm font-mono text-gray-400 group-hover:text-gray-600 mb-4">
                  {String(index + 1).padStart(2, '0')}
                </div>
                <h3 className="text-2xl font-bold text-black group-hover:text-white mb-3 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-gray-600 group-hover:text-gray-300 transition-colors">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
