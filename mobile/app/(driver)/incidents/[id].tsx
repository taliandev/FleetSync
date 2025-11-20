import { useEffect, useState } from 'react'
import { View, Text, ScrollView, ActivityIndicator, RefreshControl, TouchableOpacity } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { api } from '@/lib/api'
import { ThemedView } from '@/components/themed-view'
import { ThemedText } from '@/components/themed-text'

export default function IncidentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [incident, setIncident] = useState<any>(null)
  const [actions, setActions] = useState<any[]>([])
  const [resources, setResources] = useState<any[]>([])
  const [communications, setCommunications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    if (id) loadData()
  }, [id])

  const loadData = async () => {
    try {
      const [incidentData, actionsData, resourcesData, commsData] = await Promise.all([
        api.getIncident(id!),
        api.getIncidentActions(id!),
        api.getIncidentResources(id!),
        api.getIncidentCommunications(id!),
      ])
      setIncident(incidentData)
      setActions(actionsData)
      setResources(resourcesData)
      setCommunications(commsData)
    } catch (error) {
      console.error('Failed to load incident:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const onRefresh = () => {
    setRefreshing(true)
    loadData()
  }

  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      low: 'bg-blue-500',
      medium: 'bg-yellow-500',
      high: 'bg-orange-500',
      critical: 'bg-red-500',
    }
    return colors[severity] || 'bg-gray-500'
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      reported: 'bg-yellow-500',
      acknowledged: 'bg-blue-500',
      in_progress: 'bg-purple-500',
      resolved: 'bg-green-500',
      closed: 'bg-gray-500',
    }
    return colors[status] || 'bg-gray-500'
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      reported: 'Đã báo cáo',
      acknowledged: 'Đã xác nhận',
      in_progress: 'Đang xử lý',
      resolved: 'Đã giải quyết',
      closed: 'Đã đóng',
    }
    return labels[status] || status
  }

  const getIncidentTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      accident: '🚗 Tai nạn',
      breakdown: '🔧 Xe hỏng',
      traffic: '🚦 Tắc đường',
      weather: '🌧️ Thời tiết xấu',
      landslide: '⛰️ Sạt lở',
      flood: '🌊 Ngập lụt',
      road_closed: '🚧 Đường bị chặn',
      other: '📝 Khác',
    }
    return labels[type] || type
  }

  const getResourceTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      tow_truck: '🚛 Xe cứu hộ',
      replacement_vehicle: '🚐 Xe thay thế',
      mechanic: '🔧 Thợ sửa xe',
      medical: '🏥 Y tế',
      police: '👮 Công an',
      other: '📦 Khác',
    }
    return labels[type] || type
  }

  if (loading) {
    return (
      <ThemedView className="flex-1 items-center justify-center bg-gray-950">
        <ActivityIndicator size="large" color="#F2C94C" />
      </ThemedView>
    )
  }

  if (!incident) {
    return (
      <ThemedView className="flex-1 items-center justify-center bg-gray-950">
        <ThemedText className="text-white">Không tìm thấy sự cố</ThemedText>
      </ThemedView>
    )
  }

  return (
    <ThemedView className="flex-1 bg-gray-950">
      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F2C94C" />}
      >
        {/* Header */}
        <View className="p-6 border-b border-white/10">
          <TouchableOpacity onPress={() => router.back()} className="mb-4">
            <Text className="text-blue-400">← Quay lại</Text>
          </TouchableOpacity>
          <ThemedText className="text-2xl font-bold text-white mb-2">{incident.incident_code}</ThemedText>
          <View className="flex-row gap-2">
            <View className={`px-3 py-1 rounded-full ${getSeverityColor(incident.severity)}`}>
              <Text className="text-white text-xs font-semibold">{incident.severity?.toUpperCase()}</Text>
            </View>
            <View className={`px-3 py-1 rounded-full ${getStatusColor(incident.status)}`}>
              <Text className="text-white text-xs font-semibold">{getStatusLabel(incident.status)}</Text>
            </View>
          </View>
        </View>

        {/* Status Message */}
        {incident.status === 'acknowledged' && (
          <View className="mx-6 mt-4 p-4 bg-blue-900/20 border border-blue-600/30 rounded-lg">
            <Text className="text-blue-400 text-sm">
              ✓ Manager đã xác nhận và đang xử lý sự cố của bạn
            </Text>
          </View>
        )}

        {incident.status === 'in_progress' && (
          <View className="mx-6 mt-4 p-4 bg-purple-900/20 border border-purple-600/30 rounded-lg">
            <Text className="text-purple-400 text-sm">
              🔄 Sự cố đang được xử lý
            </Text>
          </View>
        )}

        {incident.status === 'resolved' && (
          <View className="mx-6 mt-4 p-4 bg-green-900/20 border border-green-600/30 rounded-lg">
            <Text className="text-green-400 text-sm">
              ✓ Sự cố đã được giải quyết
            </Text>
          </View>
        )}

        {/* Incident Info */}
        <View className="m-6 p-4 bg-gray-900 rounded-xl border border-white/10">
          <ThemedText className="text-lg font-semibold text-white mb-4">Thông tin sự cố</ThemedText>
          <View className="space-y-3">
            <View>
              <Text className="text-gray-400 text-sm mb-1">Loại sự cố</Text>
              <Text className="text-white text-base">{getIncidentTypeLabel(incident.incident_type)}</Text>
            </View>
            {incident.description && (
              <View>
                <Text className="text-gray-400 text-sm mb-1">Mô tả</Text>
                <Text className="text-white text-base">{incident.description}</Text>
              </View>
            )}
            <View>
              <Text className="text-gray-400 text-sm mb-1">Thời gian báo cáo</Text>
              <Text className="text-white text-base">
                {new Date(incident.created_at).toLocaleString('vi-VN')}
              </Text>
            </View>
          </View>
        </View>

        {/* Resources */}
        {resources.length > 0 && (
          <View className="mx-6 mb-6 p-4 bg-gray-900 rounded-xl border border-white/10">
            <ThemedText className="text-lg font-semibold text-white mb-4">Hỗ trợ đang đến</ThemedText>
            {resources.map((resource) => (
              <View key={resource.id} className="mb-3 p-3 bg-gray-800 rounded-lg">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-white font-semibold">{getResourceTypeLabel(resource.resource_type)}</Text>
                  <View className={`px-2 py-1 rounded ${
                    resource.status === 'completed' ? 'bg-green-600' :
                    resource.status === 'arrived' ? 'bg-blue-600' :
                    'bg-yellow-600'
                  }`}>
                    <Text className="text-white text-xs">{resource.status}</Text>
                  </View>
                </View>
                {resource.provider && (
                  <Text className="text-gray-400 text-sm">{resource.provider}</Text>
                )}
                {resource.contact_phone && (
                  <Text className="text-gray-400 text-sm">📞 {resource.contact_phone}</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Timeline */}
        <View className="mx-6 mb-6 p-4 bg-gray-900 rounded-xl border border-white/10">
          <ThemedText className="text-lg font-semibold text-white mb-4">Timeline</ThemedText>
          {actions.map((action, index) => (
            <View key={action.id} className="flex-row mb-4">
              <View className="items-center mr-3">
                <View className="w-3 h-3 rounded-full bg-blue-500" />
                {index < actions.length - 1 && (
                  <View className="w-0.5 flex-1 bg-gray-700 mt-1" />
                )}
              </View>
              <View className="flex-1 pb-2">
                <Text className="text-white font-medium mb-1">{action.description}</Text>
                <Text className="text-gray-400 text-xs">
                  {action.user?.full_name || 'System'} • {new Date(action.created_at).toLocaleString('vi-VN')}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Communications */}
        {communications.length > 0 && (
          <View className="mx-6 mb-6 p-4 bg-gray-900 rounded-xl border border-white/10">
            <ThemedText className="text-lg font-semibold text-white mb-4">Lịch sử liên lạc</ThemedText>
            {communications.map((comm) => (
              <View key={comm.id} className="mb-3 border-l-4 border-blue-500 pl-3 py-2">
                <View className="flex-row items-center gap-2 mb-1">
                  <View className="px-2 py-1 bg-gray-800 rounded">
                    <Text className="text-gray-300 text-xs">{comm.communication_type}</Text>
                  </View>
                  <Text className="text-gray-500 text-xs">
                    {new Date(comm.created_at).toLocaleString('vi-VN')}
                  </Text>
                </View>
                <Text className="text-gray-300 text-sm">{comm.message}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Resolution Notes */}
        {incident.resolution_notes && (
          <View className="mx-6 mb-6 p-4 bg-green-900/20 border border-green-600/30 rounded-xl">
            <ThemedText className="text-lg font-semibold text-green-400 mb-2">Giải pháp</ThemedText>
            <Text className="text-green-300">{incident.resolution_notes}</Text>
            {incident.actual_delay_minutes && (
              <Text className="text-green-400 text-sm mt-2">
                Delay: {incident.actual_delay_minutes} phút
              </Text>
            )}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  )
}
