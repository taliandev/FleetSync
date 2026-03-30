import { useRouter } from 'next/navigation'
import UserAvatar from '@/components/UserAvatar'
import { Eye, Mail, Phone, CreditCard, Truck } from 'lucide-react'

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

interface DriverTableViewProps {
  drivers: Driver[]
  getStatusBadge: (status: string) => JSX.Element
}

export default function DriverTableView({ drivers, getStatusBadge }: DriverTableViewProps) {
  const router = useRouter()

  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-white/10">
          <thead className="bg-gray-50 dark:bg-black/50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                Tài xế
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                Liên hệ
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                GPLX
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                Xe được giao
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                Trạng thái
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-white/10">
            {drivers.map((driver) => (
              <tr 
                key={driver.id}
                className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                onClick={() => router.push(`/company/drivers/${driver.id}`)}
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <UserAvatar
                        name={driver.full_name}
                        avatarUrl={driver.avatar_url}
                        size="md"
                      />
                      {driver.status === 'available' && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-zinc-900 animate-pulse" />
                      )}
                      {driver.status === 'assigned' && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-blue-500 rounded-full border-2 border-white dark:border-zinc-900" />
                      )}
                    </div>
                    <div>
                      <div className="font-semibold text-black dark:text-white">
                        {driver.full_name}
                      </div>
                      {driver.has_account && (
                        <div className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1 mt-0.5">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Có tài khoản
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <Phone className="w-3 h-3" />
                      <span>{driver.phone}</span>
                    </div>
                    {driver.user_email && (
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-500">
                        <Mail className="w-3 h-3" />
                        <span className="truncate max-w-[200px]">{driver.user_email}</span>
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-gray-400" />
                    <div>
                      <div className="text-sm font-medium text-black dark:text-white">
                        {driver.license_number}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-500">
                        Hạng {driver.license_type}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {driver.vehicle_id && driver.license_plate ? (
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-black dark:text-white">
                        {driver.license_plate}
                      </span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400 dark:text-gray-600">-</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getStatusBadge(driver.status)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      router.push(`/company/drivers/${driver.id}`)
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition"
                  >
                    <Eye className="w-4 h-4" />
                    Xem
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
