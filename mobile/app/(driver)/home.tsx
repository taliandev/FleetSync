import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
	ActivityIndicator,
	ScrollView,
	StyleSheet,
	View,
	TouchableOpacity,
	RefreshControl,
} from 'react-native';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { pathDistanceKm } from '@/utils/geo';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '@/store/auth';

type TracePoint = { latitude: number; longitude: number; timestamp?: string };

export default function DriverHome() {
	const { user } = useAuth();
	const [trip, setTrip] = useState<any | null>(null);
	const [points, setPoints] = useState<TracePoint[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);



	const lastUpdate = useMemo(() => {
		const latest = points[points.length - 1];
		return latest?.timestamp ? new Date(latest.timestamp) : undefined;
	}, [points]);

	const distanceKm = useMemo(() => pathDistanceKm(points), [points]);

	async function loadCurrentTrip() {
		try {
			const list = await api.getMyTrips({ status: 'in_progress' });
			const t = (list as any[])[0] ?? null;
			if (!t) {
				setTrip(null);
				setPoints([]);
				setLoading(false);
				return;
			}
			setTrip(t);
			const gps = await api.getTripLocations(t.id);
			setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude, timestamp: g.created_at })));
		} catch (error) {
			console.error('Failed to load trip:', error);
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	}

	useEffect(() => {
		setLoading(true);
		loadCurrentTrip();
		return () => {
			if (timerRef.current) clearInterval(timerRef.current as any);
		};
	}, []);

	useFocusEffect(
		React.useCallback(() => {
			loadCurrentTrip();
			return () => {};
		}, [])
	);

	useEffect(() => {
		if (!trip) return;
		timerRef.current = setInterval(async () => {
			const gps = await api.getTripLocations(trip.id);
			setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude, timestamp: g.created_at })));
		}, 15000);
		return () => {
			if (timerRef.current) clearInterval(timerRef.current as any);
		};
	}, [trip]);

	const onRefresh = () => {
		setRefreshing(true);
		loadCurrentTrip();
	};

	if (loading) {
		return (
			<ThemedView style={styles.center}>
				<ActivityIndicator color="#F2C94C" size="large" />
			</ThemedView>
		);
	}

	// No active trip
	if (!trip) {
		return (
			<ThemedView style={styles.container}>
				<ScrollView 
					contentContainerStyle={styles.scroll}
					refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F2C94C" />}
				>
					<View style={styles.header}>
						<ThemedText style={styles.greeting}>Xin chào, {user?.full_name || 'Driver'}</ThemedText>
						<ThemedText style={styles.subtitle}>Chưa có chuyến đi nào đang thực hiện</ThemedText>
					</View>

					<View style={styles.emptyCard}>
						<ThemedText style={styles.emptyIcon}>📦</ThemedText>
						<ThemedText style={styles.emptyTitle}>Không có chuyến đang chạy</ThemedText>
						<ThemedText style={styles.emptyText}>
							Bạn sẽ nhận được thông báo khi có chuyến đi mới được giao
						</ThemedText>
						<TouchableOpacity 
							style={styles.emptyBtn}
							onPress={() => router.push('/(driver)/trips' as any)}
						>
							<ThemedText style={styles.emptyBtnText}>Xem tất cả chuyến đi</ThemedText>
						</TouchableOpacity>
					</View>
				</ScrollView>
			</ThemedView>
		);
	}

	// Active trip
	return (
		<ThemedView style={styles.container}>
			<ScrollView 
				contentContainerStyle={styles.scroll}
				refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F2C94C" />}
			>
				{/* Header */}
				<View style={styles.header}>
					<ThemedText style={styles.greeting}>Xin chào, {user?.full_name || 'Driver'}</ThemedText>
					<View style={styles.statusBadge}>
						<View style={styles.statusDot} />
						<ThemedText style={styles.statusText}>Đang vận chuyển</ThemedText>
					</View>
				</View>

				{/* Trip Overview Card */}
				<View style={styles.tripCard}>
					<View style={styles.tripHeader}>
						<ThemedText style={styles.tripCode}>{trip.trip_code || trip.id}</ThemedText>
						<View style={styles.liveIndicator}>
							<View style={styles.liveDot} />
							<ThemedText style={styles.liveText}>LIVE</ThemedText>
						</View>
					</View>

					{/* Route */}
					<View style={styles.routeSection}>
						<View style={styles.routePoint}>
							<View style={[styles.routeDot, { backgroundColor: '#F2C94C' }]} />
							<View style={styles.routeInfo}>
								<ThemedText style={styles.routeLabel}>Điểm đi</ThemedText>
								<ThemedText style={styles.routeName}>{trip.origin_warehouse?.name || '—'}</ThemedText>
							</View>
						</View>
						<View style={styles.routeLine} />
						<View style={styles.routePoint}>
							<View style={[styles.routeDot, { backgroundColor: '#1ED760' }]} />
							<View style={styles.routeInfo}>
								<ThemedText style={styles.routeLabel}>Điểm đến</ThemedText>
								<ThemedText style={styles.routeName}>{trip.destination_warehouse?.name || '—'}</ThemedText>
							</View>
						</View>
					</View>

					{/* Time Info */}
					{trip.scheduled_start_time && (
						<View style={styles.timeInfo}>
							<ThemedText style={styles.timeLabel}>Thời gian dự kiến</ThemedText>
							<ThemedText style={styles.timeValue}>
								{new Date(trip.scheduled_start_time).toLocaleString('vi-VN', {
									day: '2-digit',
									month: '2-digit',
									hour: '2-digit',
									minute: '2-digit',
								})}
							</ThemedText>
						</View>
					)}
				</View>

				{/* Stats Grid */}
				<View style={styles.statsGrid}>
					<View style={styles.statCard}>
						<ThemedText style={styles.statLabel}>Quãng đường</ThemedText>
						<ThemedText style={styles.statValue}>{distanceKm.toFixed(1)} km</ThemedText>
					</View>
					<View style={styles.statCard}>
						<ThemedText style={styles.statLabel}>Điểm GPS</ThemedText>
						<ThemedText style={styles.statValue}>{points.length}</ThemedText>
					</View>
					<View style={styles.statCard}>
						<ThemedText style={styles.statLabel}>Cập nhật lúc</ThemedText>
						<ThemedText style={styles.statValue}>
							{lastUpdate ? `${lastUpdate.getHours()}:${lastUpdate.getMinutes().toString().padStart(2, '0')}` : '—'}
						</ThemedText>
					</View>
					<View style={styles.statCard}>
						<ThemedText style={styles.statLabel}>Trạng thái</ThemedText>
						<ThemedText style={[styles.statValue, { fontSize: 16 }]}>Đang chạy</ThemedText>
					</View>
				</View>

				{/* Quick Actions */}
				<View style={styles.quickActions}>
					<ThemedText style={styles.sectionTitle}>Thao tác nhanh</ThemedText>
					<View style={styles.actionGrid}>
						<TouchableOpacity 
							style={styles.actionCard}
							onPress={() => router.push('/(driver)/track')}
						>
							<ThemedText style={styles.actionIcon}>🗺️</ThemedText>
							<ThemedText style={styles.actionText}>Xem bản đồ</ThemedText>
						</TouchableOpacity>
						<TouchableOpacity 
							style={styles.actionCard}
							onPress={() => router.push(`/(driver)/trips/${trip.id}`)}
						>
							<ThemedText style={styles.actionIcon}>📋</ThemedText>
							<ThemedText style={styles.actionText}>Chi tiết</ThemedText>
						</TouchableOpacity>
						<TouchableOpacity 
							style={styles.actionCard}
							onPress={() => router.push(`/(driver)/incidents/new?trip_id=${trip.id}`)}
						>
							<ThemedText style={styles.actionIcon}>⚠️</ThemedText>
							<ThemedText style={styles.actionText}>Báo sự cố</ThemedText>
						</TouchableOpacity>
						<TouchableOpacity 
							style={styles.actionCard}
							onPress={() => router.push('/(driver)/trips' as any)}
						>
							<ThemedText style={styles.actionIcon}>📦</ThemedText>
							<ThemedText style={styles.actionText}>Tất cả chuyến</ThemedText>
						</TouchableOpacity>
					</View>
				</View>

				{/* Notes if any */}
				{trip.notes && (
					<View style={styles.notesCard}>
						<ThemedText style={styles.notesTitle}>Ghi chú</ThemedText>
						<ThemedText style={styles.notesText}>{trip.notes}</ThemedText>
					</View>
				)}
			</ScrollView>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#0A0A0A',
	},
	center: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#0A0A0A',
	},
	scroll: {
		padding: 20,
		paddingTop: 60,
		gap: 20,
	},
	header: {
		gap: 8,
	},
	greeting: {
		fontSize: 28,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	subtitle: {
		fontSize: 15,
		color: '#9CA3AF',
	},
	statusBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		alignSelf: 'flex-start',
		paddingHorizontal: 12,
		paddingVertical: 6,
		backgroundColor: 'rgba(74, 222, 128, 0.1)',
		borderRadius: 20,
		marginTop: 4,
	},
	statusDot: {
		width: 6,
		height: 6,
		borderRadius: 3,
		backgroundColor: '#4ADE80',
	},
	statusText: {
		fontSize: 13,
		fontWeight: '600',
		color: '#4ADE80',
	},
	tripCard: {
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 16,
		padding: 20,
		gap: 20,
	},
	tripHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	tripCode: {
		fontSize: 16,
		fontWeight: '700',
		color: '#F2C94C',
	},
	liveIndicator: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: 'rgba(245, 85, 85, 0.1)',
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 12,
	},
	liveDot: {
		width: 6,
		height: 6,
		borderRadius: 3,
		backgroundColor: '#F55555',
	},
	liveText: {
		fontSize: 11,
		fontWeight: '700',
		color: '#F55555',
		letterSpacing: 1,
	},
	routeSection: {
		gap: 12,
	},
	timeInfo: {
		paddingTop: 16,
		borderTopWidth: 1,
		borderTopColor: '#2D2D2D',
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	timeLabel: {
		fontSize: 13,
		color: '#9CA3AF',
	},
	timeValue: {
		fontSize: 14,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	statsGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 12,
	},
	statCard: {
		width: '48%',
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 12,
		padding: 16,
		gap: 8,
	},
	statLabel: {
		fontSize: 12,
		color: '#9CA3AF',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
		fontWeight: '600',
	},
	statValue: {
		fontSize: 24,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#FFFFFF',
		marginBottom: 12,
	},
	quickActions: {
		gap: 12,
	},
	actionGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 12,
	},
	actionCard: {
		width: '48%',
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 12,
		padding: 20,
		alignItems: 'center',
		gap: 8,
	},
	actionIcon: {
		fontSize: 32,
	},
	actionText: {
		fontSize: 13,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	routePoint: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	routeDot: {
		width: 12,
		height: 12,
		borderRadius: 6,
	},
	routeInfo: {
		flex: 1,
		gap: 4,
	},
	routeLabel: {
		fontSize: 12,
		color: '#9CA3AF',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
		fontWeight: '600',
	},
	routeName: {
		fontSize: 15,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	routeLine: {
		width: 2,
		height: 20,
		backgroundColor: '#2D2D2D',
		marginLeft: 5,
	},
	notesCard: {
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#F2C94C',
		borderRadius: 12,
		padding: 16,
		gap: 8,
	},
	notesTitle: {
		fontSize: 13,
		fontWeight: '700',
		color: '#F2C94C',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	notesText: {
		fontSize: 14,
		color: '#D1D5DB',
		lineHeight: 22,
	},
	emptyCard: {
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 16,
		padding: 40,
		alignItems: 'center',
		gap: 16,
	},
	emptyIcon: {
		fontSize: 64,
	},
	emptyTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	emptyText: {
		fontSize: 14,
		color: '#9CA3AF',
		textAlign: 'center',
		lineHeight: 22,
	},
	emptyBtn: {
		backgroundColor: '#F2C94C',
		paddingHorizontal: 24,
		paddingVertical: 12,
		borderRadius: 20,
		marginTop: 8,
	},
	emptyBtnText: {
		fontSize: 14,
		fontWeight: '700',
		color: '#1A1A1A',
	},
});
