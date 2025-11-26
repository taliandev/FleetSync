import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

type Trip = {
	id: string;
	trip_code?: string;
	status: string;
	origin_warehouse?: { name: string };
	destination_warehouse?: { name: string };
	scheduled_start_time?: string;
	notes?: string;
};

type FilterStatus = 'all' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export default function TripsScreen() {
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [trips, setTrips] = useState<Trip[]>([]);
	const [filter, setFilter] = useState<FilterStatus>('all');

	const load = async () => {
		setLoading(true);
		try {
			const res = await api.getMyTrips();
			setTrips(res as any);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		load();
	}, []);

	const onRefresh = async () => {
		setRefreshing(true);
		await load();
		setRefreshing(false);
	};

	const getStatusBadge = (status: string) => {
		const statusMap: Record<string, { label: string; bg: string; text: string }> = {
			assigned: { label: 'Đã giao', bg: '#FEF3C7', text: '#92400E' },
			in_progress: { label: 'Đang chạy', bg: '#DBEAFE', text: '#1E40AF' },
			completed: { label: 'Hoàn thành', bg: '#D1FAE5', text: '#065F46' },
			cancelled: { label: 'Đã hủy', bg: '#FEE2E2', text: '#991B1B' },
		};
		return statusMap[status] || { label: status, bg: '#E5E7EB', text: '#374151' };
	};

	const filteredTrips = filter === 'all' 
		? trips 
		: trips.filter(t => t.status === filter);

	const filterOptions: { key: FilterStatus; label: string; count: number }[] = [
		{ key: 'all', label: 'Tất cả', count: trips.length },
		{ key: 'in_progress', label: 'Đang chạy', count: trips.filter(t => t.status === 'in_progress').length },
		{ key: 'assigned', label: 'Đã giao', count: trips.filter(t => t.status === 'assigned').length },
		{ key: 'completed', label: 'Hoàn thành', count: trips.filter(t => t.status === 'completed').length },
	];

	if (loading) {
		return (
			<ThemedView style={styles.center}>
				<ActivityIndicator color="#F2C94C" size="large" />
			</ThemedView>
		);
	}

	return (
		<ThemedView style={styles.container}>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
					<ThemedText style={styles.backText}>← Quay lại</ThemedText>
				</TouchableOpacity>
				<ThemedText type="title" style={styles.title}>Chuyến đi của tôi</ThemedText>
				<ThemedText style={styles.subtitle}>{filteredTrips.length} chuyến</ThemedText>
			</View>

			{/* Filter Tabs */}
			<ScrollView 
				horizontal 
				showsHorizontalScrollIndicator={false}
				contentContainerStyle={styles.filterScroll}
			>
				{filterOptions.map((option) => (
					<TouchableOpacity
						key={option.key}
						style={[
							styles.filterTab,
							filter === option.key && styles.filterTabActive,
						]}
						onPress={() => setFilter(option.key)}
					>
						<ThemedText
							style={[
								styles.filterText,
								filter === option.key && styles.filterTextActive,
							]}
						>
							{option.label}
						</ThemedText>
						{option.count > 0 && (
							<View style={[
								styles.filterBadge,
								filter === option.key && styles.filterBadgeActive,
							]}>
								<ThemedText style={[
									styles.filterBadgeText,
									filter === option.key && styles.filterBadgeTextActive,
								]}>
									{option.count}
								</ThemedText>
							</View>
						)}
					</TouchableOpacity>
				))}
			</ScrollView>

			{/* List */}
			<FlatList
				data={filteredTrips}
				keyExtractor={(i) => i.id}
				contentContainerStyle={styles.list}
				refreshControl={
					<RefreshControl 
						refreshing={refreshing} 
						onRefresh={onRefresh} 
						tintColor="#F2C94C" 
					/>
				}
				ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
				renderItem={({ item }) => {
					const statusInfo = getStatusBadge(item.status);
					return (
						<TouchableOpacity 
							style={styles.card} 
							onPress={() => router.push(`/(driver)/trips/${item.id}`)}
							activeOpacity={0.7}
						>
							{/* Trip Code */}
							<View style={styles.cardTop}>
								<ThemedText style={styles.tripCode}>
									{item.trip_code || `#${item.id.slice(0, 8)}`}
								</ThemedText>
								<View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
									<Text style={[styles.statusText, { color: statusInfo.text }]}>
										{statusInfo.label}
									</Text>
								</View>
							</View>

							{/* Route */}
							<View style={styles.route}>
								<View style={styles.routePoint}>
									<View style={[styles.routeDot, { backgroundColor: '#F2C94C' }]} />
									<ThemedText style={styles.routeName}>
										{item.origin_warehouse?.name ?? 'Kho đi'}
									</ThemedText>
								</View>
								<View style={styles.routeLine} />
								<View style={styles.routePoint}>
									<View style={[styles.routeDot, { backgroundColor: '#1ED760' }]} />
									<ThemedText style={styles.routeName}>
										{item.destination_warehouse?.name ?? 'Kho đến'}
									</ThemedText>
								</View>
							</View>

							{/* Time */}
							{item.scheduled_start_time && (
								<View style={styles.timeRow}>
									<ThemedText style={styles.timeLabel}>Dự kiến:</ThemedText>
									<ThemedText style={styles.timeValue}>
										{new Date(item.scheduled_start_time).toLocaleString('vi-VN', {
											day: '2-digit',
											month: '2-digit',
											hour: '2-digit',
											minute: '2-digit',
										})}
									</ThemedText>
								</View>
							)}

							{/* Notes */}
							{item.notes && (
								<ThemedText numberOfLines={2} style={styles.notes}>
									{item.notes}
								</ThemedText>
							)}
						</TouchableOpacity>
					);
				}}
				ListEmptyComponent={
					<View style={styles.empty}>
						<ThemedText style={styles.emptyIcon}>📦</ThemedText>
						<ThemedText style={styles.emptyText}>
							{filter === 'all' 
								? 'Chưa có chuyến đi nào' 
								: `Không có chuyến ${filterOptions.find(f => f.key === filter)?.label.toLowerCase()}`
							}
						</ThemedText>
					</View>
				}
			/>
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
	header: {
		padding: 20,
		paddingTop: 60,
		gap: 8,
	},
	backBtn: {
		alignSelf: 'flex-start',
		marginBottom: 8,
	},
	backText: {
		fontSize: 15,
		color: '#F2C94C',
		fontWeight: '600',
	},
	title: {
		color: '#FFFFFF',
	},
	subtitle: {
		color: '#D1D5DB',
		fontSize: 14,
	},
	filterScroll: {
		paddingHorizontal: 20,
		paddingBottom: 16,
		gap: 8,
	},
	filterTab: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		paddingHorizontal: 16,
		height: 36, // Fixed height
		borderRadius: 20,
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
	},
	filterTabActive: {
		backgroundColor: '#F2C94C',
		borderColor: '#F2C94C',
	},
	filterText: {
		fontSize: 13,
		fontWeight: '600',
		color: '#D1D5DB',
	},
	filterTextActive: {
		color: '#1A1A1A',
	},
	filterBadge: {
		backgroundColor: '#2D2D2D',
		paddingHorizontal: 6,
		height: 20, // Fixed height for badge
		borderRadius: 10,
		minWidth: 20,
		alignItems: 'center',
		justifyContent: 'center',
	},
	filterBadgeActive: {
		backgroundColor: '#1A1A1A',
	},
	filterBadgeText: {
		fontSize: 11,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	filterBadgeTextActive: {
		color: '#F2C94C',
	},
	list: {
		padding: 20,
		paddingTop: 0,
		marginTop:20
	},
	card: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 18,
		borderWidth: 1,
		borderColor: '#2D2D2D',
		gap: 14,
	},
	cardTop: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	tripCode: {
		fontSize: 15,
		fontWeight: '700',
		color: '#F2C94C',
		letterSpacing: 0.5,
	},
	statusBadge: {
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 12,
	},
	statusText: {
		fontSize: 11,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	route: {
		gap: 8,
	},
	routePoint: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
	},
	routeDot: {
		width: 10,
		height: 10,
		borderRadius: 5,
	},
	routeName: {
		fontSize: 16,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	routeLine: {
		width: 2,
		height: 16,
		backgroundColor: '#2D2D2D',
		marginLeft: 4,
	},
	timeRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopColor: '#2D2D2D',
	},
	timeLabel: {
		fontSize: 12,
		color: '#D1D5DB',
	},
	timeValue: {
		fontSize: 13,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	notes: {
		fontSize: 13,
		color: '#D1D5DB',
		lineHeight: 18,
		fontStyle: 'italic',
	},
	empty: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 80,
		gap: 16,
	},
	emptyIcon: {
		fontSize: 64,
	},
	emptyText: {
		color: '#D1D5DB',
		fontSize: 16,
	},
});
