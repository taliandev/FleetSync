import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuth } from '@/store/auth'
import { getTrips, updateTripStatus } from '@/lib/api'
import { Ionicons } from '@expo/vector-icons'

export default function TripsScreen() {
  const router = useRouter()
  const { user } = useAuth()
  const [trips, setTrips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadTrips()
  }, [])

  const loadTrips = async () => {
    try {
      const data = await getTrips({ status: 'assigned,in_progress' })
      setTrips(data)
    } catch (error) {
      console.error('Failed to load trips:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const onRefresh = () => {
    setRefreshing(true)
    loadTrips()
  }

  const handleStartTrip = async (tripId: string) => {
    try {
      await updateTripStatus(tripId, 'in_progress')
      loadTrips()
    } catch (error) {
      console.error('Failed to start trip:', error)
    }
  }

  const handleEndTrip = async (tripId: string) => {
    try {
      await updateTripStatus(tripId, 'completed')
      loadTrips()
    } catch (error) {
      console.error('Failed to end trip:', error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned':
        return '#f59e0b'
      case 'in_progress':
        return '#10b981'
      case 'completed':
        return '#6b7280'
      default:
        return '#6b7280'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'assigned':
        return 'Đã gán'
      case 'in_progress':
        return 'Đang thực hiện'
      case 'completed':
        return 'Hoàn thành'
      default:
        return status
    }
  }

  const renderTrip = ({ item }: { item: any }) => (
    <View style={styles.tripCard}>
      <View style={styles.tripHeader}>
        <Text style={styles.tripCode}>{item.trip_code}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>

      <View style={styles.tripInfo}>
        <Ionicons name="location" size={16} color="#666" />
        <Text style={styles.tripInfoText}>Kho A → Kho B</Text>
      </View>

      {item.status === 'assigned' && (
        <TouchableOpacity
          style={styles.startButton}
          onPress={() => handleStartTrip(item.id)}
        >
          <Text style={styles.buttonText}>Bắt đầu chuyến</Text>
        </TouchableOpacity>
      )}

      {item.status === 'in_progress' && (
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.incidentButton]}
            onPress={() => router.push(`/incident?tripId=${item.id}`)}
          >
            <Text style={styles.buttonText}>Báo sự cố</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.endButton]}
            onPress={() => handleEndTrip(item.id)}
          >
            <Text style={styles.buttonText}>Kết thúc</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )

  if (loading && trips.length === 0) {
    return (
      <View style={styles.container}>
        <Text>Đang tải...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Danh sách chuyến</Text>
        <Text style={styles.headerSubtitle}>Xin chào, {user?.full_name}</Text>
      </View>

      <FlatList
        data={trips}
        renderItem={renderTrip}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Chưa có chuyến nào được gán</Text>
          </View>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0369a1',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  list: {
    padding: 16,
  },
  tripCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tripCode: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0369a1',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  tripInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tripInfoText: {
    marginLeft: 8,
    color: '#666',
    fontSize: 14,
  },
  startButton: {
    backgroundColor: '#10b981',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  incidentButton: {
    backgroundColor: '#f59e0b',
  },
  endButton: {
    backgroundColor: '#ef4444',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
  },
})

