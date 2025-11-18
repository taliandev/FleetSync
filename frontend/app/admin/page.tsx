'use client'

export default function AdminDashboard() {
  const stats = [
    { label: 'Total Users', value: '156', change: '+12%', icon: '👥', color: 'blue' },
    { label: 'Active Vehicles', value: '45', change: '+5%', icon: '🚛', color: 'green' },
    { label: 'Warehouses', value: '8', change: '0%', icon: '🏭', color: 'purple' },
    { label: 'Active Trips', value: '24', change: '+18%', icon: '📍', color: 'yellow' }
  ]

  const recentActivities = [
    { action: 'New user created', user: 'Admin', time: '5 minutes ago', type: 'user' },
    { action: 'Vehicle added', user: 'Admin', time: '1 hour ago', type: 'vehicle' },
    { action: 'Trip completed', user: 'Manager', time: '2 hours ago', type: 'trip' },
    { action: 'Warehouse updated', user: 'Admin', time: '3 hours ago', type: 'warehouse' }
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">System Overview</h2>
        <p className="text-gray-400">Monitor and manage your entire logistics system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="bg-zinc-900 border border-white/10 rounded-2xl p-6 hover:border-white/20 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-4xl">{stat.icon}</span>
              <span className={`text-sm font-semibold ${
                stat.change.startsWith('+') ? 'text-green-400' : 'text-gray-500'
              }`}>
                {stat.change}
              </span>
            </div>
            <div className="text-4xl font-bold text-white mb-2">{stat.value}</div>
            <div className="text-sm text-gray-500">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Chart */}
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-6">System Activity</h3>
          <div className="h-64 flex items-end justify-between gap-2">
            {[65, 45, 80, 55, 70, 90, 75].map((height, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <div
                  className="w-full bg-gradient-to-t from-white to-gray-400 rounded-t"
                  style={{ height: `${height}%` }}
                ></div>
                <span className="text-xs text-gray-600">Day {i + 1}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-6">Recent Activities</h3>
          <div className="space-y-4">
            {recentActivities.map((activity, i) => (
              <div key={i} className="flex items-start gap-3 pb-4 border-b border-white/10 last:border-0">
                <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium">{activity.action}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    by {activity.user} • {activity.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Add User', icon: '👤', path: '/admin/users' },
            { label: 'Add Vehicle', icon: '🚛', path: '/admin/vehicles' },
            { label: 'Add Warehouse', icon: '🏭', path: '/admin/warehouses' },
            { label: 'View Reports', icon: '📊', path: '/admin/reports' }
          ].map((action, i) => (
            <button
              key={i}
              className="p-6 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all text-center group"
            >
              <div className="text-4xl mb-3">{action.icon}</div>
              <div className="text-sm text-gray-400 group-hover:text-white transition-colors">
                {action.label}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
