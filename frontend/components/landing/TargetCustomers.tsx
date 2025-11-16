export default function TargetCustomers() {
  const customers = [
    { title: 'Long-Haul Transport', subtitle: 'North-South routes' },
    { title: 'Container Logistics', subtitle: 'Heavy cargo specialists' },
    { title: 'Fleet Operators', subtitle: '10+ vehicles' },
    { title: '3PL & Forwarders', subtitle: 'Full-service logistics' }
  ]

  return (
    <section className="py-32 bg-white relative">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <div className="inline-block px-4 py-2 bg-black text-white text-sm font-mono mb-6">
              WHO WE SERVE
            </div>
            <h2 className="text-5xl md:text-6xl font-bold text-black mb-6">
              Built for professionals
            </h2>
          </div>

          <div className="grid md:grid-cols-4 gap-6 mb-20">
            {customers.map((customer, i) => (
              <div
                key={i}
                className="group p-8 bg-black text-white rounded-3xl hover:scale-105 transition-all cursor-pointer"
              >
                <div className="text-5xl mb-6">
                  {['🚛', '📦', '🏢', '🌐'][i]}
                </div>
                <h3 className="text-xl font-bold mb-2">{customer.title}</h3>
                <p className="text-sm text-gray-400">{customer.subtitle}</p>
              </div>
            ))}
          </div>

          {/* Testimonial */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-black/5 via-transparent to-black/5 rounded-3xl blur-2xl"></div>
            
            <div className="relative bg-black text-white rounded-3xl p-12 md:p-16">
              <div className="max-w-4xl mx-auto">
                <div className="text-6xl mb-8">"</div>
                <blockquote className="text-3xl md:text-4xl font-bold mb-8 leading-tight">
                  After implementing SLog, our 45-truck fleet reduced fuel costs by 28% and management became incredibly simple.
                </blockquote>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-white/10 rounded-full"></div>
                  <div>
                    <div className="font-semibold">Nguyen Van A</div>
                    <div className="text-sm text-gray-400">Operations Director, ABC Transport</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
