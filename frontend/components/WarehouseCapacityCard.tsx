interface WarehouseCapacityCardProps {
  warehouse: {
    name: string
    code: string
    total_capacity: number | null
  } | null
  zones: Array<{
    zone_type: string
    capacity: number | null
    current_usage: number | null
  }>
  zoneTypes: Array<{
    value: string
    label: string
    icon: string
    color: string
  }>
}

export default function WarehouseCapacityCard({ warehouse, zones, zoneTypes }: WarehouseCapacityCardProps) {
  const calculateTotalCapacity = () => {
    return zones.reduce((sum, zone) => sum + (zone.capacity || 0), 0)
  }

  const calculateTotalUsage = () => {
    return zones.reduce((sum, zone) => sum + (zone.current_usage || 0), 0)
  }

  const getCapacityUtilization = () => {
    const allocated = calculateTotalCapacity()
    const used = calculateTotalUsage()
    if (allocated === 0) return { allocated: 0, used: 0, available: 0 }
    return {
      allocated: (warehouse?.total_capacity || 0) > 0 ? (allocated / (warehouse?.total_capacity || 1)) * 100 : 0,
      used: allocated > 0 ? (used / allocated) * 100 : 0,
      available: (warehouse?.total_capacity || 0) - allocated
    }
  }

  const getZonesByType = () => {
    const byType: Record<string, { count: number; capacity: number; usage: number }> = {}
    zones.forEach(zone => {
      if (!byType[zone.zone_type]) {
        byType[zone.zone_type] = { count: 0, capacity: 0, usage: 0 }
      }
      byType[zone.zone_type].count++
      byType[zone.zone_type].capacity += zone.capacity || 0
      byType[zone.zone_type].usage += zone.current_usage || 0
    })
    return byType
  }

  const getZoneTypeInfo = (type: string) => {
    return zoneTypes.find(t => t.value === type) || zoneTypes[0]
  }

  const getCapacityStatus = () => {
    const utilization = getCapacityUtilization()
    if (utilization.allocated >= 95) return { color: 'red', label: 'Gần đầy', icon: '⚠️', bgClass: 'from-red-500 to-red-600' }
    if (utilization.allocated >= 80) return { color: 'yellow', label: 'Cao', icon: '⚡', bgClass: 'from-yellow-500 to-orange-600' }
    if (utilization.allocated >= 50) return { color: 'blue', label: 'Tốt', icon: '✓', bgClass: 'from-blue-500 to-blue-600' }
    return { color: 'green', label: 'Dư thừa', icon: '✓', bgClass: 'from-green-500 to-green-600' }
  }

  const status = getCapacityStatus()
  const utilization = getCapacityUtilization()

  return (
    <div className={`bg-gradient-to-br ${status.bgClass} rounded-xl p-6 text-white shadow-lg relative overflow-hidden`}>
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-32 translate-x-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full translate-y-24 -translate-x-24"></div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold">Tổng quan dung lượng kho</h3>
              {warehouse?.total_capacity && warehouse.total_capacity > 0 && (
                <span className="px-2.5 py-1 bg-white/20 backdrop-blur-sm rounded-md text-xs font-medium flex items-center gap-1">
                  <span>{status.icon}</span>
                  <span>{status.label}</span>
                </span>
              )}
            </div>
            <p className="text-sm opacity-90">
              {warehouse?.total_capacity ? `Tổng: ${warehouse.total_capacity.toFixed(0)} m³` : 'Chưa thiết lập'}
            </p>
          </div>
          <div className="text-right bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3">
            <div className="text-3xl font-bold">{zones.length}</div>
            <div className="text-xs opacity-90 mt-0.5">Khu vực</div>
          </div>
        </div>
        
        {warehouse?.total_capacity && warehouse.total_capacity > 0 ? (
          <div className="space-y-5">
            {/* Capacity Allocation Progress */}
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Đã phân bổ</span>
                <span className="text-sm font-bold">{calculateTotalCapacity().toFixed(0)} m³</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-4 overflow-hidden mb-2">
                <div
                  className={`rounded-full h-4 transition-all duration-500 ${
                    utilization.allocated >= 95 ? 'bg-red-400' :
                    utilization.allocated >= 80 ? 'bg-yellow-400' :
                    'bg-white'
                  }`}
                  style={{ width: `${Math.min(utilization.allocated, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs opacity-90">
                <span>Còn lại: {utilization.available.toFixed(0)} m³</span>
                <span className="font-semibold">{utilization.allocated.toFixed(1)}%</span>
              </div>
            </div>

            {/* Usage Progress */}
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Đang sử dụng</span>
                <span className="text-sm font-bold">{calculateTotalUsage().toFixed(0)} m³</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-4 overflow-hidden mb-2">
                <div
                  className="bg-green-400 rounded-full h-4 transition-all duration-500"
                  style={{ width: `${Math.min(utilization.used, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs opacity-90">
                <span>Trống: {(calculateTotalCapacity() - calculateTotalUsage()).toFixed(0)} m³</span>
                <span className="font-semibold">{utilization.used.toFixed(1)}%</span>
              </div>
            </div>

            {/* Zone Type Breakdown */}
            {Object.keys(getZonesByType()).length > 0 && (
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                <p className="text-sm font-medium mb-3">Phân bổ theo loại khu vực</p>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(getZonesByType()).map(([type, data]) => {
                    const typeInfo = getZoneTypeInfo(type)
                    const typeUtilization = data.capacity > 0 ? (data.usage / data.capacity) * 100 : 0
                    return (
                      <div key={type} className="bg-white/10 rounded-lg p-3 hover:bg-white/20 transition-colors">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-lg">{typeInfo.icon}</span>
                          <span className="text-xs font-medium">{typeInfo.label}</span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="opacity-90">{data.count} khu vực</span>
                            <span className="font-semibold">{data.capacity.toFixed(0)} m³</span>
                          </div>
                          <div className="w-full bg-white/20 rounded-full h-1.5">
                            <div
                              className="bg-white rounded-full h-1.5 transition-all"
                              style={{ width: `${Math.min(typeUtilization, 100)}%` }}
                            />
                          </div>
                          <div className="text-xs opacity-75">
                            Sử dụng: {typeUtilization.toFixed(0)}%
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Warning Message */}
            {utilization.allocated >= 90 && (
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                <div className="flex items-start gap-2">
                  <span className="text-lg">💡</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1">Gợi ý tối ưu</p>
                    <p className="text-xs opacity-90">
                      Dung lượng kho đã phân bổ {utilization.allocated.toFixed(0)}%. 
                      Cân nhắc mở rộng kho hoặc tối ưu hóa không gian hiện tại.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 bg-white/10 backdrop-blur-sm rounded-lg">
            <div className="w-16 h-16 mx-auto mb-3 bg-white/20 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <p className="text-sm font-medium mb-1">Chưa thiết lập dung lượng kho</p>
            <p className="text-xs opacity-75">Liên hệ quản trị viên để cấu hình</p>
          </div>
        )}
      </div>
    </div>
  )
}
