import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { useAuth } from '@/store/auth'
import { router } from 'expo-router'
import { useState, useEffect } from 'react'
import { 
  MOCK_ROUTES, 
  playMockGPS, 
  pauseMockGPS, 
  resetMockGPS, 
  setMockRoute, 
  setMockPlaybackSpeed,
  getMockRouteInfo,
  getNextMockLocation
} from '@/utils/mock-gps'

type Tab = 'gps' | 'auth'

export default function DevToolsScreen() {
  const { token, user } = useAuth()
  const [activeTab, setActiveTab] = useState<Tab>('gps')
  const [mockGPSInfo, setMockGPSInfo] = useState(getMockRouteInfo())
  const [currentLocation, setCurrentLocation] = useState(getNextMockLocation())

  // Update mock GPS info every second
  useEffect(() => {
    const interval = setInterval(() => {
      setMockGPSInfo(getMockRouteInfo())
      setCurrentLocation(getNextMockLocation())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const copyToken = async () => {
    if (token) {
      try {
        await Clipboard.setStringAsync(token)
        Alert.alert('Thành công', 'Đã copy token vào clipboard!')
      } catch (err) {
        console.error('Copy error:', err)
        Alert.alert('Lỗi', 'Không thể copy. Vui lòng copy thủ công.')
      }
    }
  }

  const copyUserId = async () => {
    if (user?.id) {
      try {
        await Clipboard.setStringAsync(user.id)
        Alert.alert('Thành công', 'Đã copy user ID vào clipboard!')
      } catch (err) {
        console.error('Copy error:', err)
        Alert.alert('Lỗi', 'Không thể copy. Vui lòng copy thủ công.')
      }
    }
  }

  const handlePlayPause = () => {
    if (mockGPSInfo.isPlaying) {
      pauseMockGPS()
    } else {
      playMockGPS()
    }
    setMockGPSInfo(getMockRouteInfo())
  }

  const handleReset = () => {
    resetMockGPS()
    setMockGPSInfo(getMockRouteInfo())
  }

  const handleRouteChange = (routeKey: keyof typeof MOCK_ROUTES) => {
    setMockRoute(routeKey)
    resetMockGPS()
    setMockGPSInfo(getMockRouteInfo())
  }

  const handleSpeedChange = (speed: number) => {
    setMockPlaybackSpeed(speed)
    setMockGPSInfo(getMockRouteInfo())
  }

  return (
    <View className="flex-1 bg-gray-950">
      {/* Header */}
      <View className="bg-gray-900 border-b border-white/10">
        <View className="px-6 pt-6 pb-4">
          <TouchableOpacity 
            onPress={() => router.back()}
            className="mb-3"
          >
            <Text className="text-blue-400 text-base">← Quay lại</Text>
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-white">🛠️ Dev Tools</Text>
        </View>

        {/* Tabs */}
        <View className="flex-row px-6">
          <TouchableOpacity
            onPress={() => setActiveTab('gps')}
            className={`flex-1 pb-3 border-b-2 ${
              activeTab === 'gps' ? 'border-blue-500' : 'border-transparent'
            }`}
          >
            <Text className={`text-center font-semibold ${
              activeTab === 'gps' ? 'text-blue-400' : 'text-gray-500'
            }`}>
              🗺️ Mock GPS
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={() => setActiveTab('auth')}
            className={`flex-1 pb-3 border-b-2 ${
              activeTab === 'auth' ? 'border-blue-500' : 'border-transparent'
            }`}
          >
            <Text className={`text-center font-semibold ${
              activeTab === 'auth' ? 'text-blue-400' : 'text-gray-500'
            }`}>
              🔑 Auth & API
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1">
        {activeTab === 'gps' ? (
          <View className="p-6 space-y-5">
            {/* Status Card */}
            <View className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-5 shadow-lg">
              <View className="flex-row items-start justify-between mb-4">
                <View className="flex-1">
                  <Text className="text-blue-100 text-xs font-semibold mb-1">ĐANG CHẠY</Text>
                  <Text className="text-white font-bold text-lg mb-1">{mockGPSInfo.name}</Text>
                  <Text className="text-blue-200 text-sm">
                    {currentLocation.speed.toFixed(0)} m/s • {(mockGPSInfo.progress * 100).toFixed(0)}%
                  </Text>
                </View>
                <View className={`px-4 py-2 rounded-full ${
                  mockGPSInfo.isPlaying ? 'bg-green-500' : 'bg-gray-600'
                }`}>
                  <Text className="text-white font-bold text-sm">
                    {mockGPSInfo.isPlaying ? '● LIVE' : '⏸'}
                  </Text>
                </View>
              </View>
              
              {/* Progress Bar */}
              <View className="bg-blue-800/50 h-2 rounded-full overflow-hidden">
                <View 
                  className="bg-white h-full rounded-full"
                  style={{ width: `${mockGPSInfo.progress * 100}%` }}
                />
              </View>
            </View>

            {/* Route Selection */}
            <View>
              <Text className="text-white font-bold text-base mb-3">Chọn tuyến đường</Text>
              <View className="space-y-3">
                <TouchableOpacity
                  onPress={() => handleRouteChange('cityTour')}
                  className={`rounded-xl overflow-hidden border-2 ${
                    mockGPSInfo.name === MOCK_ROUTES.cityTour.name
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-gray-800 bg-gray-900'
                  }`}
                >
                  <View className="p-4">
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-white font-bold text-base">🏙️ City Tour</Text>
                      {mockGPSInfo.name === MOCK_ROUTES.cityTour.name && (
                        <View className="bg-blue-500 w-6 h-6 rounded-full items-center justify-center">
                          <Text className="text-white font-bold text-xs">✓</Text>
                        </View>
                      )}
                    </View>
                    <Text className="text-gray-400 text-sm">TPHCM • ~3 phút • Demo nhanh</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleRouteChange('hanoiHaiphong')}
                  className={`rounded-xl overflow-hidden border-2 ${
                    mockGPSInfo.name === MOCK_ROUTES.hanoiHaiphong.name
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-gray-800 bg-gray-900'
                  }`}
                >
                  <View className="p-4">
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-white font-bold text-base">🛣️ Cao tốc</Text>
                      {mockGPSInfo.name === MOCK_ROUTES.hanoiHaiphong.name && (
                        <View className="bg-blue-500 w-6 h-6 rounded-full items-center justify-center">
                          <Text className="text-white font-bold text-xs">✓</Text>
                        </View>
                      )}
                    </View>
                    <Text className="text-gray-400 text-sm">Hà Nội → Hải Phòng • ~15 phút</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleRouteChange('danangHanoi')}
                  className={`rounded-xl overflow-hidden border-2 ${
                    mockGPSInfo.name === MOCK_ROUTES.danangHanoi.name
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-gray-800 bg-gray-900'
                  }`}
                >
                  <View className="p-4">
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-white font-bold text-base">🏖️ Miền Trung</Text>
                      {mockGPSInfo.name === MOCK_ROUTES.danangHanoi.name && (
                        <View className="bg-blue-500 w-6 h-6 rounded-full items-center justify-center">
                          <Text className="text-white font-bold text-xs">✓</Text>
                        </View>
                      )}
                    </View>
                    <Text className="text-gray-400 text-sm">Đà Nẵng → Hà Nội • ~38 phút</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleRouteChange('northSouth')}
                  className={`rounded-xl overflow-hidden border-2 ${
                    mockGPSInfo.name === MOCK_ROUTES.northSouth.name
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-gray-800 bg-gray-900'
                  }`}
                >
                  <View className="p-4">
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-white font-bold text-base">🚛 Xuyên Việt</Text>
                      {mockGPSInfo.name === MOCK_ROUTES.northSouth.name && (
                        <View className="bg-blue-500 w-6 h-6 rounded-full items-center justify-center">
                          <Text className="text-white font-bold text-xs">✓</Text>
                        </View>
                      )}
                    </View>
                    <Text className="text-gray-400 text-sm">TPHCM → Hà Nội • ~38 phút</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Playback Speed */}
            <View>
              <Text className="text-white font-bold text-base mb-3">
                Tốc độ phát: {mockGPSInfo.playbackSpeed}x
              </Text>
              <View className="flex-row gap-2">
                {[0.5, 1, 2, 5, 10].map((speed) => (
                  <TouchableOpacity
                    key={speed}
                    onPress={() => handleSpeedChange(speed)}
                    className={`flex-1 py-3 rounded-xl ${
                      mockGPSInfo.playbackSpeed === speed
                        ? 'bg-blue-600'
                        : 'bg-gray-800'
                    }`}
                  >
                    <Text className={`text-center font-bold ${
                      mockGPSInfo.playbackSpeed === speed ? 'text-white' : 'text-gray-400'
                    }`}>
                      {speed}x
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Control Buttons */}
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={handlePlayPause}
                className={`flex-1 py-4 rounded-xl items-center shadow-lg ${
                  mockGPSInfo.isPlaying ? 'bg-orange-600' : 'bg-green-600'
                }`}
              >
                <Text className="text-white font-bold text-lg">
                  {mockGPSInfo.isPlaying ? '⏸️ Dừng' : '▶️ Phát'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleReset}
                className="bg-gray-700 px-8 py-4 rounded-xl items-center justify-center shadow-lg"
              >
                <Text className="text-white font-bold text-lg">🔄</Text>
              </TouchableOpacity>
            </View>

            {/* Hint */}
            <View className="bg-blue-900/30 border border-blue-500/40 p-4 rounded-xl">
              <Text className="text-blue-300 text-sm leading-6">
                💡 Vào màn hình <Text className="font-bold text-blue-200">Theo dõi</Text>, nhấn nút 🎮 để bật Mock GPS
              </Text>
            </View>
          </View>
        ) : (
          <View className="p-6 space-y-5">
            {/* User Info Card */}
            <View className="bg-gray-900 rounded-2xl p-5 border border-white/10">
              <Text className="text-white font-bold text-lg mb-4">👤 Thông tin tài khoản</Text>
              
              <View className="space-y-3">
                <View className="bg-gray-800 p-3 rounded-xl">
                  <Text className="text-gray-400 text-xs mb-1">Họ tên</Text>
                  <Text className="text-white font-semibold">{user?.full_name || 'N/A'}</Text>
                </View>
                
                <View className="bg-gray-800 p-3 rounded-xl">
                  <Text className="text-gray-400 text-xs mb-1">Email</Text>
                  <Text className="text-white">{user?.email || 'N/A'}</Text>
                </View>
                
                <View className="bg-gray-800 p-3 rounded-xl">
                  <Text className="text-gray-400 text-xs mb-1">Role</Text>
                  <Text className="text-blue-400 font-semibold">{user?.role || 'N/A'}</Text>
                </View>
              </View>
            </View>

            {/* Token Actions */}
            <View className="bg-gray-900 rounded-2xl p-5 border border-white/10">
              <Text className="text-white font-bold text-lg mb-4">🔑 Authentication</Text>
              
              <View className="space-y-3">
                <TouchableOpacity 
                  onPress={copyToken}
                  className="bg-blue-600 py-4 rounded-xl items-center shadow-lg"
                >
                  <Text className="text-white font-bold text-base">📋 Copy Token</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  onPress={copyUserId}
                  className="bg-gray-700 py-4 rounded-xl items-center"
                >
                  <Text className="text-white font-bold text-base">🆔 Copy User ID</Text>
                </TouchableOpacity>
              </View>

              <View className="bg-yellow-900/20 border border-yellow-600/30 p-3 rounded-xl mt-4">
                <Text className="text-yellow-400 text-xs leading-5">
                  ⚠️ Không chia sẻ token với người khác
                </Text>
              </View>
            </View>

            {/* API Info */}
            <View className="bg-gray-900 rounded-2xl p-5 border border-white/10">
              <Text className="text-white font-bold text-lg mb-4">🌐 API Server</Text>
              
              <View className="bg-gray-800 p-4 rounded-xl">
                <Text className="text-gray-400 text-xs mb-2">Backend Endpoint</Text>
                <Text className="text-white font-mono text-sm">http://localhost:8080</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  )
}
