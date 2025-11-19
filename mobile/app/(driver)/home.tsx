import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
	ActivityIndicator,
	ScrollView,
	SafeAreaView,
	StyleSheet,
	View,
	Pressable,
} from 'react-native';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { router } from 'expo-router';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { api } from '@/lib/api';
import { pathDistanceKm } from '@/utils/geo';
import { useFocusEffect } from '@react-navigation/native';
// eslint-disable-next-line import/no-unresolved
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/store/auth';

type TracePoint = { latitude: number; longitude: number; timestamp?: string };

export default function DriverHome() {
	const scheme = useColorScheme() ?? 'light';
	const { user } = useAuth();
	const [trip, setTrip] = useState<any | null>(null);
	const [points, setPoints] = useState<TracePoint[]>([]);
	const [loading, setLoading] = useState(true);
	const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

	const region: any | null = useMemo(() => {
		if (points.length === 0) return null;
		const p = points[points.length - 1];
		return { latitude: p.latitude, longitude: p.longitude, latitudeDelta: 0.05, longitudeDelta: 0.05 };
	}, [points]);

	const polylinePoints = useMemo(
		() => points.map(({ latitude, longitude }) => ({ latitude, longitude })),
		[points]
	);

	const lastUpdate = useMemo(() => {
		const latest = points[points.length - 1];
		return latest?.timestamp ? new Date(latest.timestamp) : undefined;
	}, [points]);

	async function loadCurrentTrip() {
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
		setLoading(false);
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
			// Refresh when returning to Home
			loadCurrentTrip();
			return () => {};
		}, [])
	);

	useEffect(() => {
		if (!trip) return;
		// Poll GPS every 15s
		timerRef.current = setInterval(async () => {
			const gps = await api.getTripLocations(trip.id);
			setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude, timestamp: g.created_at })));
		}, 15000);
		return () => {
			if (timerRef.current) clearInterval(timerRef.current as any);
		};
	}, [trip]);

	const distanceKm = useMemo(() => pathDistanceKm(points), [points]);
	const progress = useMemo(() => {
		if (!trip?.scheduled_start_time || !trip?.scheduled_end_time) return undefined;
		const start = new Date(trip.scheduled_start_time).getTime();
		const end = new Date(trip.scheduled_end_time).getTime();
		const now = Date.now();
		if (end <= start) return undefined;
		return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
	}, [trip]);

	if (loading) {
		return (
			<ThemedView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
				<ActivityIndicator color={Colors[scheme].tint} />
			</ThemedView>
		);
	}

	return (
		<ThemedView style={styles.screen}>
			<SafeAreaView style={{ flex: 1 }}>
				<ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
					{/* Hero Card - Simplified */}
					<LinearGradient
						colors={['#1F1F1F', '#151515']}
						style={styles.heroCard}
						start={{ x: 0, y: 0 }}
						end={{ x: 1, y: 1 }}
					>
						<View style={styles.heroTopRow}>
							<View>
								<ThemedText type="subtitle" style={styles.heroGreeting}>
									Xin chào, Driver
								</ThemedText>
								<ThemedText style={styles.heroSubtext}>
									Sẵn sàng cho chuyến đi hôm nay
								</ThemedText>
							</View>
							<View style={styles.statusBadge}>
								<ThemedText style={styles.statusBadgeText}>
									ĐANG VẬN CHUYỂN
								</ThemedText>
							</View>
						</View>
						
						{/* Metrics - No Icons */}
						<View style={styles.heroMetrics}>
							<View style={styles.metricPill}>
								<ThemedText style={styles.metricLabel}>ĐÃ ĐI</ThemedText>
								<ThemedText type="defaultSemiBold" style={styles.metricValue}>
									{distanceKm.toFixed(1)} km
								</ThemedText>
							</View>
							<View style={styles.metricPill}>
								<ThemedText style={styles.metricLabel}>TIẾN ĐỘ</ThemedText>
								<ThemedText type="defaultSemiBold" style={styles.metricValue}>
									{typeof progress === 'number' ? `${Math.round(progress)}%` : '0%'}
								</ThemedText>
							</View>
							<View style={styles.metricPill}>
								<ThemedText style={styles.metricLabel}>CẬP NHẬT</ThemedText>
								<ThemedText type="defaultSemiBold" style={styles.metricValue}>
									{lastUpdate
										? `${lastUpdate.getHours().toString().padStart(2, '0')}:${lastUpdate
												.getMinutes()
												.toString()
												.padStart(2, '0')}`
										: '—'}
								</ThemedText>
							</View>
						</View>
					</LinearGradient>

					{/* Trip Info Card - Simplified */}
					<View style={styles.card}>
						{/* Route Timeline */}
						<View style={styles.timeline}>
							<View style={styles.timelinePoint}>
								<View style={styles.timelineDot} />
								<View style={{ flex: 1 }}>
									<ThemedText style={styles.timelineLabel}>ĐIỂM ĐI</ThemedText>
									<ThemedText style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '600' }}>
										{trip?.origin_warehouse?.name ?? 'Dự kiến hoàn thành'}
									</ThemedText>
								</View>
							</View>
							<View style={styles.timelineConnector} />
							<View style={styles.timelinePoint}>
								<View style={[styles.timelineDot, { backgroundColor: '#F2C94C' }]} />
								<View style={{ flex: 1 }}>
									<ThemedText style={styles.timelineLabel}>ĐIỂM ĐẾN</ThemedText>
									<ThemedText style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '600' }}>
										{trip?.destination_warehouse?.name ?? 'Dự kiến hoàn thành'}
									</ThemedText>
								</View>
							</View>
						</View>

						{/* Progress Bar */}
						<View style={styles.progressWrap}>
							<View style={[styles.progressBar, { width: `${Math.round(progress ?? 100)}%` }]} />
						</View>

						{/* Action Buttons - No Icons */}
						<View style={styles.actionRow}>
							<Pressable
								onPress={() => trip && router.push(`/(driver)/trips/${trip.id}`)}
								style={[styles.actionBtn, styles.actionBtnPrimary]}
							>
								<ThemedText style={[styles.actionBtnText, styles.actionBtnTextDark]}>
									Chi tiết
								</ThemedText>
							</Pressable>
							<Pressable
								onPress={() => trip && router.push(`/(driver)/incidents/new?trip_id=${trip.id}`)}
								style={[styles.actionBtn, styles.actionBtnGhost]}
							>
								<ThemedText style={[styles.actionBtnText, styles.actionBtnTextLight]}>
									Báo sự cố
								</ThemedText>
							</Pressable>
						</View>
					</View>

					{/* Map Card - Simplified */}
					<View style={styles.mapCard}>
						<View style={styles.mapHeader}>
							<View>
								<ThemedText style={styles.mapSubtext}>
									Cập nhật mỗi 15s · 0 điểm GPS
								</ThemedText>
							</View>
							<Pressable
								onPress={() => router.push('/(driver)/track' as any)}
								style={styles.trackChip}
							>
								<ThemedText style={styles.trackChipText}>TRACK NGAY</ThemedText>
							</Pressable>
						</View>
						<View style={styles.mapContainer}>
							{region ? (
								<MapView style={{ flex: 1 }} initialRegion={region} region={region}>
									{polylinePoints.length ? (
										<>
											<Polyline coordinates={polylinePoints} strokeColor="#F2C94C" strokeWidth={5} />
											<Marker
												coordinate={polylinePoints[polylinePoints.length - 1]}
												title="Vị trí hiện tại"
											/>
										</>
									) : null}
								</MapView>
							) : (
								<View style={styles.mapPlaceholder}>
									<ThemedText>Chưa có dữ liệu GPS</ThemedText>
								</View>
							)}
						</View>
					</View>
				</ScrollView>
			</SafeAreaView>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: '#0A0A0A',
	},
	scroll: {
		padding: 20,
		gap: 20,
	},
	heroCard: {
		padding: 24,
		borderRadius: 22,
		borderWidth: 1,
		borderColor: '#333333',
		gap: 20,
	},
	heroTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	heroGreeting: {
		color: '#FFFFFF',
		fontSize: 24,
		fontWeight: '900',
	},
	heroSubtext: {
		color: '#D1D5DB',
		marginTop: 4,
		fontSize: 14,
	},
	statusBadge: {
		backgroundColor: '#F2C94C',
		paddingHorizontal: 16,
		paddingVertical: 6,
		borderRadius: 999,
	},
	statusBadgeText: {
		fontWeight: '700',
		color: '#1A1A1A',
		fontSize: 12,
		textTransform: 'uppercase',
	},
	heroMetrics: {
		flexDirection: 'row',
		gap: 12,
	},
	card: {
		backgroundColor: '#1A1A1A',
		borderRadius: 22,
		padding: 20,
		gap: 16,
		borderWidth: 1,
		borderColor: '#333333',
	},
	cardHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	tripCode: {
		color: '#F2C94C',
		fontWeight: '700',
		fontSize: 16,
	},
	timeline: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	timelinePoint: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		flex: 1,
	},
	timelineDot: {
		width: 14,
		height: 14,
		borderRadius: 7,
		backgroundColor: '#666666',
	},
	timelineLabel: {
		color: '#D1D5DB',
		fontSize: 11,
		textTransform: 'uppercase',
		letterSpacing: 0.8,
		fontWeight: '700',
		marginBottom: 4,
	},
	timelineConnector: {
		width: 28,
		height: 2,
		backgroundColor: '#F2C94C',
	},
	etaText: {
		color: '#CCCCCC',
		fontSize: 14,
	},
	progressWrap: {
		height: 12,
		backgroundColor: '#2A2A2A',
		borderRadius: 999,
		overflow: 'hidden',
	},
	progressBar: {
		height: '100%',
		backgroundColor: '#F2C94C',
		borderRadius: 999,
	},
	actionRow: {
		flexDirection: 'row',
		gap: 12,
	},
	mapCard: {
		backgroundColor: '#1A1A1A',
		borderRadius: 24,
		padding: 20,
		gap: 16,
		borderWidth: 1,
		borderColor: '#333333',
	},
	mapHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	mapSubtext: {
		color: '#D1D5DB',
		fontSize: 12,
		fontWeight: '600',
	},
	mapContainer: {
		height: 280,
		borderRadius: 20,
		overflow: 'hidden',
		borderWidth: 2,
		borderColor: '#333333',
	},
	mapPlaceholder: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#2A2A2A',
	},
	trackChip: {
		backgroundColor: '#F2C94C',
		paddingHorizontal: 16,
		paddingVertical: 10,
		borderRadius: 999,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
	},
	trackChipText: {
		fontWeight: '900',
		color: '#1A1A1A',
		fontSize: 12,
		textTransform: 'uppercase',
		letterSpacing: 1,
	},
	actionBtn: {
		flex: 1,
		borderRadius: 16,
		paddingVertical: 16,
		paddingHorizontal: 18,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
	},
	actionBtnPrimary: {
		backgroundColor: '#FFFFFF',
	},
	actionBtnGhost: {
		borderWidth: 2,
		borderColor: '#F2C94C',
		backgroundColor: 'transparent',
	},
	actionBtnText: {
		fontWeight: '900',
		fontSize: 14,
		textTransform: 'uppercase',
		letterSpacing: 1,
	},
	actionBtnTextDark: {
		color: '#1A1A1A',
	},
	actionBtnTextLight: {
		color: '#F2C94C',
	},
	metricPill: {
		flex: 1,
		backgroundColor: '#2A2A2A',
		borderRadius: 18,
		padding: 16,
		gap: 8,
		borderWidth: 1,
		borderColor: '#3A3A3A',
		alignItems: 'center',
	},
	metricLabel: {
		color: '#D1D5DB',
		fontSize: 10,
		textTransform: 'uppercase',
		letterSpacing: 1,
		fontWeight: '700',
	},
	metricValue: {
		color: '#FFFFFF',
		fontSize: 24,
		fontWeight: '900',
	},
});



