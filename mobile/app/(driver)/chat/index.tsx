import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useChatStore } from '@/store/chat';


export default function ChatListScreen() {
  const { rooms, isLoading, fetchRooms } = useChatStore();

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleRefresh = () => {
    fetchRooms();
  };

  const handleRoomPress = (room: any) => {
    router.push(`/(driver)/chat/${room.id}` as any);
  };

  const getMessageIcon = (preview?: string) => {
    if (!preview) return 'chatbubble-outline';
    if (preview.startsWith('📷')) return 'image-outline';
    if (preview.startsWith('🎥')) return 'videocam-outline';
    if (preview.startsWith('📍')) return 'location-outline';
    if (preview.startsWith('📎')) return 'attach-outline';
    return 'chatbubble-outline';
  };

  const renderRoom = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.roomCard}
      onPress={() => handleRoomPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.roomHeader}>
        <View style={styles.roomInfo}>
          <Text style={styles.roomName} numberOfLines={1}>
            {item.name || `${item.origin} → ${item.destination}`}
          </Text>
          <View style={styles.tripStatus}>
            <View style={[
              styles.statusDot,
              { backgroundColor: getTripStatusColor(item.trip_status) }
            ]} />
            <Text style={styles.tripStatusText}>{getTripStatusText(item.trip_status)}</Text>
          </View>
        </View>
        {item.unread_count > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>
              {item.unread_count > 99 ? '99+' : item.unread_count}
            </Text>
          </View>
        )}
      </View>

      {item.last_message_preview && (
        <View style={styles.lastMessage}>
          <Ionicons
            name={getMessageIcon(item.last_message_preview)}
            size={14}
            color="#666"
            style={styles.messageIcon}
          />
          <Text style={styles.messagePreview} numberOfLines={1}>
            {item.last_message_preview}
          </Text>
        </View>
      )}

      <View style={styles.roomFooter}>
        <Text style={styles.timestamp}>
          {item.last_message_at
            ? new Date(item.last_message_at).toLocaleString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
                day: '2-digit',
                month: '2-digit',
              })
            : 'Chưa có tin nhắn'}
        </Text>
        <Ionicons name="chevron-forward" size={16} color="#999" />
      </View>
    </TouchableOpacity>
  );

  if (isLoading && rooms.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tin nhắn</Text>
        <Text style={styles.headerSubtitle}>
          Chat với quản lý và điều phối viên
        </Text>
      </View>

      {rooms.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={64} color="#ccc" />
          <Text style={styles.emptyText}>Chưa có cuộc trò chuyện</Text>
          <Text style={styles.emptySubtext}>
            Tin nhắn sẽ xuất hiện khi bạn có chuyến đi
          </Text>
        </View>
      ) : (
        <FlatList
          data={rooms}
          renderItem={renderRoom}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={handleRefresh} />
          }
        />
      )}
    </View>
  );
}

function getTripStatusColor(status: string): string {
  switch (status) {
    case 'pending': return '#f59e0b';
    case 'accepted': return '#3b82f6';
    case 'in_progress': return '#10b981';
    case 'completed': return '#6b7280';
    case 'cancelled': return '#ef4444';
    default: return '#9ca3af';
  }
}

function getTripStatusText(status: string): string {
  switch (status) {
    case 'pending': return 'Chờ xác nhận';
    case 'accepted': return 'Đã nhận';
    case 'in_progress': return 'Đang chạy';
    case 'completed': return 'Hoàn thành';
    case 'cancelled': return 'Đã hủy';
    default: return status;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  listContent: {
    padding: 16,
  },
  roomCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  roomInfo: {
    flex: 1,
    marginRight: 12,
  },
  roomName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  tripStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  tripStatusText: {
    fontSize: 12,
    color: '#6b7280',
  },
  unreadBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  unreadText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  lastMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  messageIcon: {
    marginRight: 6,
  },
  messagePreview: {
    flex: 1,
    fontSize: 14,
    color: '#6b7280',
  },
  roomFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timestamp: {
    fontSize: 12,
    color: '#9ca3af',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9ca3af',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
    textAlign: 'center',
  },
});
