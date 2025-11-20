import Image from 'next/image'

interface UserAvatarProps {
  name: string
  avatarUrl?: string | null
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const sizeClasses = {
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-2xl',
}

export default function UserAvatar({ name, avatarUrl, size = 'md', className = '' }: UserAvatarProps) {
  const initial = name?.charAt(0).toUpperCase() || 'U'
  const sizeClass = sizeClasses[size]

  if (avatarUrl) {
    return (
      <div className={`${sizeClass} rounded-full overflow-hidden bg-gray-200 dark:bg-zinc-800 ${className}`}>
        <Image
          src={`http://localhost:8080${avatarUrl}`}
          alt={name}
          width={size === 'xl' ? 64 : size === 'lg' ? 48 : size === 'md' ? 40 : 32}
          height={size === 'xl' ? 64 : size === 'lg' ? 48 : size === 'md' ? 40 : 32}
          className="w-full h-full object-cover"
        />
      </div>
    )
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center font-bold text-black ${className}`}
    >
      {initial}
    </div>
  )
}
