import { useRouter } from 'next/navigation'
import UserAvatar from '@/components/UserAvatar'
import { Eye, Mail, Phone, CreditCard, Truck, UserCheck, Coffee, UserX } from 'lucide-react'

interface Driver {
  id: string
  full_name: string
  phone: string
  license_number: string
  license_type: string
  status: string
  user_email?: string
  avatar_url?: string
  has_account: boolean
  vehicle_id?: string
  license_plate?: string
}

interface DriverGridViewProps {
  drivers: Driver[]
  getStatusBadge: (status: string) => JSX.Element
}

export default function DriverGridView({ drivers, getStatusBadge }: DriverGridViewProps) {
  const router = useRouter()

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {drivers.map((driver) => (
        <div
          key={driver.id}
          onClick={() => router.push(`/company/drivers/${driver.id}`)}
          className="group bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 hover:border-purple-500 dark:hover:border-purple-400 hover:shadow-lg transition-all cursor-pointer"
        >
          {/* Header */}
          <div className="flex items-start gap-4 mb-4">
            <div className="relative">
              <UserAvatar
                name={driver.full_name}
                avatarUrl={driver.avatar_url}
                size="lg"
              />
              {driver.status === 'available' && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-zinc-900 animate-pulse" />
              )}
              {driver.status === 'assigned' && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-blue-500 rounded-full border-2 border-white dark:border-zinc-900" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-lg text-black dark:text-white truncate group-hover:text-purple-600 dark:group-hover:text-purple-400 transition">
                {driver.full_name}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <Phone className="w-3 h-3 text-gray-400" />
                <p className="text-sm text-gray-600 dark:text-gray-400">{driver.phone}</p>
              </div>
            </div>
          </div>

          {/* Status Badge */}
          <div className="mb-4">
            {getStatusBadge(driver.status)}
          </div>

          {/* Info */}
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
              <div className="w-8 h-8 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                <CreditCard className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500 dark:text-gray-500">GPLX</p>
                <p className="font-medium text-black dark:text-white truncate">
                  {driver.license_number} <span className="text-gray-400">({driver.license_type})</span>
                </p>
              </div>
            </div>

            {driver.user_email && (
              <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                <div className="w-8 h-8 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 dark:text-gray-500">Email</p>
                  <p className="font-medium text-black dark:text-white truncate">{driver.user_email}</p>
                </div>
              </div>
            )}

            {driver.vehicle_id && driver.license_plate && (
              <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                <div className="w-8 h-8 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 dark:text-gray-500">Xe được giao</p>
                  <p className="font-medium text-black dark:text-white truncate">{driver.license_plate}</p>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10 flex items-center justify-between">
            {driver.has_account ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 font-medium">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Có tài khoản
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-600">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
                Chưa có tài khoản
              </span>
            )}
            <button className="inline-flex items-center gap-1.5 text-xs text-purple-600 dark:text-purple-400 font-medium opacity-0 group-hover:opacity-100 transition">
              <Eye className="w-4 h-4" />
              Xem chi tiết
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
