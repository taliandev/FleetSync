import React, { useState, useEffect } from 'react';
import { StyleSheet, TouchableOpacity, View, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { router } from 'expo-router';
import { api } from '@/lib/api';

type TimeRange = 'all' | 'month' | 'week';

export default function StatisticsScreen() {
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [timeRange, setTimeRange] = useState<TimeRange>('month');
	const [stats, setStats] = useState<any>(null);

	const loadStatistics = async (showRefresh = false) => {
		try {
			if (showRefresh) setRefreshing(true);
			else setLoading(true);
			
			const data = await api.getDriverStatistics(timeRange);
			setStats(data);
		} catch (error) {
			console.error('Failed to load statistics:', error);
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	};

	useEffect(() => {
		loadStatistics();
	}, [timeRange]);

	const formatNumber = (num: number | null | undefined) => {
		if (num === null || num === undefined) return '—';
		return num.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
	};

	const formatCurrency = (num: number | null | undefined) => {
		if (num === null || num === undefined) return '—';
		return num.toLocaleString('vi-VN') + ' ₫';
	};

	if (loading) {
		return (
			<ThemedView style={styles.container}>
				<View style={styles.header}>
					<TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
						<ThemedText style={styles.backText}>←</ThemedText>
					</TouchableOpacity>
					<ThemedText style={styles.headerTitle}>Thống kê</ThemedText>
					<View style={{ width: 40 }} />
				</View>
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color="#F2C94C" />
				</View>
			</ThemedView>
		);
	}

	return (
		<ThemedView style={styles.container}>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
					<ThemedText style={styles.backText}>←</ThemedText>
				</TouchableOpacity>
				<ThemedText style={styles.headerTitle}>Thống kê</ThemedText>
				<View style={{ width: 40 }} />
			</View>

			<ScrollView
				contentContainerStyle={styles.scroll}
				showsVerticalScrollIndicator={false}
				refreshControl={
					<RefreshControl refreshing={refreshing} onRefresh={() => loadStatistics(true)} tintColor="#F2C94C" />
				}
			>
				{/* Time Range Selector */}
				<View style={styles.rangeSelector}>
					<TouchableOpacity
						style={[styles.rangeButton, timeRange === 'week' && styles.rangeButtonActive]}
						onPress={() => setTimeRange('week')}
					>
						<ThemedText style={[styles.rangeText, timeRange === 'week' && styles.rangeTextActive]}>
							7 ngày
						</ThemedText>
					</TouchableOpacity>
					<TouchableOpacity
						style={[styles.rangeButton, timeRange === 'month' && styles.rangeButtonActive]}
						onPress={() => setTimeRange('month')}
					>
						<ThemedText style={[styles.rangeText, timeRange === 'month' && styles.rangeTextActive]}>
							30 ngày
						</ThemedText>
					</TouchableOpacity>
					<TouchableOpacity
						style={[styles.rangeButton, timeRange === 'all' && styles.rangeButtonActive]}
						onPress={() => setTimeRange('all')}
					>
						<ThemedText style={[styles.rangeText, timeRange === 'all' && styles.rangeTextActive]}>
							Tất cả
						</ThemedText>
					</TouchableOpacity>
				</View>

				{/* Main Stats Grid */}
				<View style={styles.statsGrid}>
					<View style={[styles.statCard, styles.statCardPrimary]}>
						<ThemedText style={styles.statValue}>{stats?.statistics.completed_trips || 0}</ThemedText>
						<ThemedText style={styles.statLabel}>Chuyến hoàn thành</ThemedText>
					</View>
					<View style={styles.statCard}>
						<ThemedText style={styles.statValue}>{stats?.statistics.in_progress_trips || 0}</ThemedText>
						<ThemedText style={styles.statLabel}>Đang chạy</ThemedText>
					</View>
				</View>

				{/* Fuel Stats */}
				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>⛽ Nhiên liệu</ThemedText>
					<View style={styles.card}>
						<View style={styles.statRow}>
							<ThemedText style={styles.statRowLabel}>Tổng tiêu thụ</ThemedText>
							<ThemedText style={styles.statRowValue}>
								{formatNumber(stats?.statistics.total_fuel_used)} L
							</ThemedText>
						</View>
						<View style={styles.divider} />
						<View style={styles.statRow}>
							<ThemedText style={styles.statRowLabel}>Chi phí xăng</ThemedText>
							<ThemedText style={styles.statRowValue}>
								{formatCurrency(stats?.statistics.total_fuel_cost)}
							</ThemedText>
						</View>
						<View style={styles.divider} />
						<View style={styles.statRow}>
							<ThemedText style={styles.statRowLabel}>Hiệu suất TB</ThemedText>
							<ThemedText style={styles.statRowValue}>
								{formatNumber(stats?.statistics.avg_fuel_efficiency)} km/L
							</ThemedText>
						</View>
					</View>
				</View>

				{/* Distance */}
				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>🚗 Quãng đường</ThemedText>
					<View style={styles.card}>
						<View style={styles.statRow}>
							<ThemedText style={styles.statRowLabel}>Tổng quãng đường</ThemedText>
							<ThemedText style={styles.statRowValue}>
								{formatNumber(stats?.statistics.total_distance)} km
							</ThemedText>
						</View>
					</View>
				</View>

				{/* Anomalies */}
				{stats?.anomaly_count > 0 && (
					<View style={styles.section}>
						<ThemedText style={styles.sectionTitle}>⚠️ Cảnh báo</ThemedText>
						<View style={[styles.card, styles.warningCard]}>
							<View style={styles.statRow}>
								<ThemedText style={styles.statRowLabel}>Bất thường nhiên liệu</ThemedText>
								<ThemedText style={[styles.statRowValue, styles.warningText]}>
									{stats.anomaly_count} chuyến
								</ThemedText>
							</View>
						</View>
					</View>
				)}

				{/* Recent Trips */}
				{stats?.recent_trips && stats.recent_trips.length > 0 && (
					<View style={styles.section}>
						<ThemedText style={styles.sectionTitle}>📋 Chuyến gần đây</ThemedText>
						{stats.recent_trips.map((trip: any) => (
							<TouchableOpacity
								key={trip.id}
								style={styles.tripCard}
								onPress={() => router.push(`/(driver)/trips/${trip.id}`)}
							>
								<View style={styles.tripHeader}>
									<ThemedText style={styles.tripCode}>{trip.trip_code}</ThemedText>
									<View style={[styles.statusBadge, getStatusStyle(trip.status)]}>
										<ThemedText style={styles.statusText}>{getStatusText(trip.status)}</ThemedText>
									</View>
								</View>
								<ThemedText style={styles.tripRoute}>
									{trip.origin} → {trip.destination}
								</ThemedText>
								{trip.fuel_consumed !== null && (
									<View style={styles.tripStats}>
										<ThemedText style={styles.tripStat}>
											⛽ {formatNumber(trip.fuel_consumed)} L
										</ThemedText>
										{trip.distance !== null && (
											<ThemedText style={styles.tripStat}>
												🚗 {formatNumber(trip.distance)} km
											</ThemedText>
										)}
										{trip.fuel_efficiency !== null && (
											<ThemedText style={styles.tripStat}>
												📊 {formatNumber(trip.fuel_efficiency)} km/L
											</ThemedText>
										)}
									</View>
								)}
							</TouchableOpacity>
						))}
					</View>
				)}
			</ScrollView>
		</ThemedView>
	);
}

function getStatusStyle(status: string) {
	switch (status) {
		case 'completed':
			return { backgroundColor: 'rgba(74, 222, 128, 0.2)' };
		case 'in_progress':
			return { backgroundColor: 'rgba(59, 130, 246, 0.2)' };
		default:
			return { backgroundColor: 'rgba(156, 163, 175, 0.2)' };
	}
}

function getStatusText(status: string) {
	switch (status) {
		case 'completed':
			return 'Hoàn thành';
		case 'in_progress':
			return 'Đang chạy';
		case 'assigned':
			return 'Đã giao';
		default:
			return status;
	}
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#0A0A0A',
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingTop: 60,
		paddingBottom: 20,
		backgroundColor: '#1A1A1A',
		borderBottomWidth: 1,
		borderBottomColor: '#2D2D2D',
	},
	backButton: {
		width: 40,
		height: 40,
		alignItems: 'center',
		justifyContent: 'center',
	},
	backText: {
		fontSize: 28,
		color: '#FFFFFF',
	},
	headerTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	loadingContainer: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
	},
	scroll: {
		padding: 20,
		paddingBottom: 40,
	},
	rangeSelector: {
		flexDirection: 'row',
		gap: 8,
		marginBottom: 20,
	},
	rangeButton: {
		flex: 1,
		paddingVertical: 12,
		paddingHorizontal: 16,
		backgroundColor: '#1A1A1A',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#2D2D2D',
		alignItems: 'center',
	},
	rangeButtonActive: {
		backgroundColor: '#F2C94C',
		borderColor: '#F2C94C',
	},
	rangeText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#9CA3AF',
	},
	rangeTextActive: {
		color: '#1A1A1A',
	},
	statsGrid: {
		flexDirection: 'row',
		gap: 12,
		marginBottom: 20,
	},
	statCard: {
		flex: 1,
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 20,
		borderWidth: 1,
		borderColor: '#2D2D2D',
		alignItems: 'center',
	},
	statCardPrimary: {
		backgroundColor: '#F2C94C',
		borderColor: '#F2C94C',
	},
	statValue: {
		fontSize: 32,
		fontWeight: '900',
		color: '#1A1A1A',
		marginBottom: 4,
	},
	statLabel: {
		fontSize: 13,
		fontWeight: '600',
		color: '#1A1A1A',
		textAlign: 'center',
	},
	section: {
		marginBottom: 20,
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#FFFFFF',
		marginBottom: 12,
	},
	card: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 4,
		borderWidth: 1,
		borderColor: '#2D2D2D',
	},
	warningCard: {
		borderColor: '#F59E0B',
		backgroundColor: 'rgba(245, 158, 11, 0.1)',
	},
	statRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		paddingVertical: 16,
		paddingHorizontal: 16,
	},
	statRowLabel: {
		fontSize: 15,
		color: '#9CA3AF',
	},
	statRowValue: {
		fontSize: 15,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	warningText: {
		color: '#F59E0B',
	},
	divider: {
		height: 1,
		backgroundColor: '#2D2D2D',
		marginHorizontal: 16,
	},
	tripCard: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: '#2D2D2D',
		marginBottom: 12,
	},
	tripHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 8,
	},
	tripCode: {
		fontSize: 16,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	statusBadge: {
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 8,
	},
	statusText: {
		fontSize: 12,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	tripRoute: {
		fontSize: 14,
		color: '#9CA3AF',
		marginBottom: 8,
	},
	tripStats: {
		flexDirection: 'row',
		gap: 12,
		flexWrap: 'wrap',
	},
	tripStat: {
		fontSize: 13,
		color: '#9CA3AF',
	},
});
