import { useRouter } from 'next/navigation'
import { Truck, Eye, Weight, Package } from 'lucide-react'

interface Vehicle {
  id: string
  license_plate: string
  vehicle_type: string
  payload_capacity: number
  status: string
  current_driver_id?: string
  created_at: string
}

interface VehicleGridViewProps {
  vehicles: Vehicle[]
  getStatusBadge: (status: string) => JSX.Element
}

export default function VehicleGridView({ vehicles, getStatusBadge }: VehicleGridViewProps) {
  const router = useRouter()

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {vehicles.map((vehicle) => (
        <div
          key={vehicle.id}
          onClick={() => router.push(`/company/vehicles/${vehicle.id}`)}
          className="group bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 hover:border-blue-500 dark:hover:border-blue-400 hover:shadow-lg transition-all cursor-pointer"
        >
          {/* Header */}
          <div className="flex items-start gap-4 mb-4">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-blue-50 dark:from-blue-900/30 dark:to-blue-900/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <Truck className="w-7 h-7 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-xl text-black dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                {vehicle.license_plate}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{vehicle.vehicle_type}</p>
            </div>
          </div>

          {/* Status Badge */}
          <div className="mb-4">
            {getStatusBadge(vehicle.status)}
          </div>

          {/* Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-black/50 rounded-lg">
              <div className="w-8 h-8 bg-white dark:bg-zinc-800 rounded-lg flex items-center justify-center flex-shrink-0">
                <Weight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-gray-500 dark:text-gray-500">Tải trọng</p>
                <p className="font-semibold text-black dark:text-white">
                  {vehicle.payload_capacity} tấn
                </p>
              </div>
            </div>

            {vehicle.current_driver_id && (
              <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400">
                <Package className="w-3 h-3" />
                <span>Đang có tài xế</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10 flex items-center justify-between">
            <span className="text-xs text-gray-500 dark:text-gray-500">
              {new Date(vehicle.created_at).toLocaleDateString('vi-VN')}
            </span>
            <button className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 font-medium opacity-0 group-hover:opacity-100 transition">
              <Eye className="w-4 h-4" />
              Xem chi tiết
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
