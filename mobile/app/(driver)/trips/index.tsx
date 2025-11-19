import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';


type Trip = {
	id: string;
	status: string;
	origin_warehouse?: { name: string };
	destination_warehouse?: { name: string };
	notes?: string;
};

export default function TripsScreen() {
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [trips, setTrips] = useState<Trip[]>([]);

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

	if (loading) {
		return (
			<ThemedView style={styles.center}>
				<ActivityIndicator color="#F2C94C" size="large" />
			</ThemedView>
		);
	}

	return (
		<ThemedView style={styles.container}>
			<View style={styles.header}>
				<ThemedText type="title">Chuyến đi của tôi</ThemedText>
				<ThemedText style={styles.subtitle}>{trips.length} chuyến</ThemedText>
			</View>
			<FlatList
				data={trips}
				keyExtractor={(i) => i.id}
				contentContainerStyle={styles.list}
				refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F2C94C" />}
				ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
				renderItem={({ item }) => {
					const statusInfo = getStatusBadge(item.status);
					return (
						<TouchableOpacity 
							style={styles.card} 
							onPress={() => router.push(`/(driver)/trips/${item.id}`)}
							activeOpacity={0.7}
						>
							<View style={styles.cardHeader}>
								<View style={{ flex: 1 }}>
									<ThemedText type="defaultSemiBold" style={styles.cardTitle}>
										{item.origin_warehouse?.name ?? 'Kho đi'}
									</ThemedText>
									<ThemedText style={styles.arrow}>↓</ThemedText>
									<ThemedText type="defaultSemiBold" style={styles.cardTitle}>
										{item.destination_warehouse?.name ?? 'Kho đến'}
									</ThemedText>
								</View>
								<View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
									<ThemedText style={[styles.statusText, { color: statusInfo.text }]}>
										{statusInfo.label}
									</ThemedText>
								</View>
							</View>
							{item.notes ? (
								<ThemedText numberOfLines={2} style={styles.notes}>
									{item.notes}
								</ThemedText>
							) : null}
						</TouchableOpacity>
					);
				}}
				ListEmptyComponent={
					<View style={styles.empty}>
						<ThemedText style={styles.emptyText}>Chưa có chuyến đi nào</ThemedText>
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
		paddingBottom: 12,
	},
	subtitle: {
		color: '#D1D5DB',
		fontSize: 14,
		marginTop: 4,
	},
	list: {
		padding: 20,
		paddingTop: 8,
	},
	card: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: '#2D2D2D',
	},
	cardHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		gap: 12,
	},
	cardTitle: {
		fontSize: 15,
		color: '#FFFFFF',
	},
	arrow: {
		color: '#F2C94C',
		fontSize: 18,
		marginVertical: 4,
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
	notes: {
		marginTop: 12,
		fontSize: 13,
		color: '#D1D5DB',
		lineHeight: 18,
	},
	empty: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 60,
	},
	emptyText: {
		color: '#9CA3AF',
		fontSize: 16,
	},
});


