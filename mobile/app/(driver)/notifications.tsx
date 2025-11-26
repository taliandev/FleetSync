import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api } from '@/lib/api';
import { router } from 'expo-router';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useFocusEffect } from '@react-navigation/native';
import { useNotifications } from '@/store/notifications';

type Notification = {
	id: string;
	type: string;
	title: string;
	message: string;
	data?: string;
	read: boolean;
	created_at: string;
};

export default function NotificationsScreen() {
	const [notifications, setNotifications] = useState<Notification[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const { setUnreadCount, decrementUnread, markAllAsRead: markAllAsReadStore } = useNotifications();

	useFocusEffect(
		React.useCallback(() => {
			loadNotifications();
			return () => {};
		}, [])
	);

	const loadNotifications = async () => {
		try {
			const data = await api.getNotifications();
			setNotifications(data);
			// Update unread count in store
			const count = data.filter((n: Notification) => !n.read).length;
			setUnreadCount(count);
		} catch (error) {
			console.error('Failed to load notifications:', error);
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	};

	const handleNotificationPress = async (notif: Notification) => {
		// Mark as read
		if (!notif.read) {
			try {
				await api.markNotificationAsRead(notif.id);
				setNotifications((prev) =>
					prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
				);
				// Decrement unread count in store
				decrementUnread();
			} catch (error) {
				console.error('Failed to mark as read:', error);
			}
		}

		// Navigate based on notification type
		if (notif.type === 'trip_assigned' && notif.data) {
			try {
				const data = JSON.parse(notif.data);
				if (data.trip_id) {
					router.push(`/(driver)/trips/${data.trip_id}`);
				}
			} catch (error) {
				console.error('Failed to parse notification data:', error);
			}
		}
	};

	const handleMarkAllAsRead = async () => {
		try {
			await api.markAllNotificationsAsRead();
			setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
			// Reset unread count in store
			markAllAsReadStore();
		} catch (error) {
			console.error('Failed to mark all as read:', error);
		}
	};

	const formatTime = (dateStr: string) => {
		const date = new Date(dateStr);
		const now = new Date();
		const diff = now.getTime() - date.getTime();
		const minutes = Math.floor(diff / 60000);
		const hours = Math.floor(minutes / 60);
		const days = Math.floor(hours / 24);

		if (minutes < 1) return 'Vừa xong';
		if (minutes < 60) return `${minutes} phút trước`;
		if (hours < 24) return `${hours} giờ trước`;
		if (days < 7) return `${days} ngày trước`;
		return date.toLocaleDateString('vi-VN');
	};

	if (loading) {
		return (
			<ThemedView style={styles.container}>
				<ActivityIndicator size="large" color="#F2C94C" />
			</ThemedView>
		);
	}

	const unreadCount = notifications.filter((n) => !n.read).length;

	return (
		<ThemedView style={styles.container}>
			<View style={styles.header}>
				<View>
					<ThemedText type="title" style={styles.headerTitle}>Thông báo</ThemedText>
					{unreadCount > 0 && (
						<ThemedText style={styles.unreadText}>{unreadCount} chưa đọc</ThemedText>
					)}
				</View>
				{unreadCount > 0 && (
					<Pressable onPress={handleMarkAllAsRead} style={styles.markAllBtn}>
						<ThemedText style={styles.markAllText}>Đánh dấu tất cả</ThemedText>
					</Pressable>
				)}
			</View>

			<FlatList
				data={notifications}
				keyExtractor={(item) => item.id}
				contentContainerStyle={styles.list}
				refreshControl={
					<RefreshControl refreshing={refreshing} onRefresh={() => {
						setRefreshing(true);
						loadNotifications();
					}} />
				}
				ListEmptyComponent={
					<View style={styles.empty}>
						<IconSymbol name="notifications" size={48} color="#5C5C5C" />
						<ThemedText style={styles.emptyText}>Chưa có thông báo nào</ThemedText>
					</View>
				}
				renderItem={({ item }) => (
					<Pressable
						onPress={() => handleNotificationPress(item)}
						style={[styles.item, !item.read && styles.itemUnread]}
					>
						<View style={styles.itemHeader}>
							<View style={[styles.iconWrap, !item.read && styles.iconWrapUnread]}>
								<IconSymbol
									name={item.type === 'trip_assigned' ? 'trips' : 'notifications'}
									size={20}
									color={!item.read ? '#0A0A0A' : '#F2C94C'}
								/>
							</View>
							<View style={{ flex: 1 }}>
								<ThemedText type="defaultSemiBold" style={styles.itemTitle}>
									{item.title}
								</ThemedText>
								<ThemedText style={styles.itemMessage}>{item.message}</ThemedText>
								<ThemedText style={styles.itemTime}>{formatTime(item.created_at)}</ThemedText>
							</View>
							{!item.read && <View style={styles.unreadDot} />}
						</View>
					</Pressable>
				)}
			/>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	container: {
		marginTop:35,
		paddingTop:20,
		flex: 1,
		backgroundColor: '#0A0A0A',
	},
	header: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		padding: 20,
		paddingBottom: 12,
	},
	headerTitle: {
		color: '#FFFFFF',
	},
	unreadText: {
		color: '#F2C94C',
		fontSize: 14,
		marginTop: 4,
	},
	markAllBtn: {
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 8,
		backgroundColor: '#1E2430',
	},
	markAllText: {
		color: '#F2C94C',
		fontSize: 13,
		fontWeight: '600',
	},
	list: {
		padding: 20,
		paddingTop: 8,
		gap: 12,
	},
	item: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: '#333333',
	},
	itemUnread: {
		borderColor: '#F2C94C',
		borderWidth: 2,
		backgroundColor: '#1A1A1A',
	},
	itemHeader: {
		flexDirection: 'row',
		gap: 12,
		alignItems: 'flex-start',
	},
	iconWrap: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: '#1E2430',
		alignItems: 'center',
		justifyContent: 'center',
	},
	iconWrapUnread: {
		backgroundColor: '#F2C94C',
	},
	itemTitle: {
		fontSize: 15,
		marginBottom: 4,
		color: '#FFFFFF',
	},
	itemMessage: {
		fontSize: 14,
		color: '#D1D5DB',
		marginBottom: 6,
		lineHeight: 20,
	},
	itemTime: {
		fontSize: 12,
		color: '#9CA3AF',
	},
	unreadDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: '#F2C94C',
		marginTop: 4,
	},
	empty: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 60,
	},
	emptyText: {
		marginTop: 16,
		color: '#9CA3AF',
		fontSize: 16,
	},
});
