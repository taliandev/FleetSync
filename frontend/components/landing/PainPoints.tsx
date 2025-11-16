export default function PainPoints() {
  const painPoints = [
    {
      number: '01',
      title: 'No Real-Time Visibility',
      description: 'Lost vehicles, delayed deliveries, frustrated customers'
    },
    {
      number: '02',
      title: 'Manual Processes',
      description: 'Hours wasted on paperwork instead of strategic work'
    },
    {
      number: '03',
      title: 'Route Inefficiency',
      description: 'Fuel costs skyrocketing, drivers taking wrong routes'
    },
    {
      number: '04',
      title: 'Poor Communication',
      description: 'Drivers unreachable, managers in the dark'
    }
  ]

  return (
    <section className="py-32 bg-white relative">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          <div className="mb-20">
            <div className="inline-block px-4 py-2 bg-black text-white text-sm font-mono mb-6">
              THE PROBLEM
            </div>
            <h2 className="text-5xl md:text-6xl font-bold text-black mb-6">
              Traditional logistics
              <br />
              is <span className="italic">broken</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl">
              Outdated systems cost you time, money, and customers.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-px bg-black">
            {painPoints.map((point, index) => (
              <div
                key={index}
                className="group bg-white p-12 hover:bg-black transition-all duration-500 cursor-pointer"
              >
                <div className="text-6xl font-bold text-gray-200 group-hover:text-white/20 mb-6 transition-colors">
                  {point.number}
                </div>
                <h3 className="text-2xl font-bold text-black group-hover:text-white mb-4 transition-colors">
                  {point.title}
                </h3>
                <p className="text-gray-600 group-hover:text-gray-300 leading-relaxed transition-colors">
                  {point.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
