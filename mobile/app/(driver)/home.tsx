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
import { IconSymbol } from '@/components/ui/icon-symbol';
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
					<LinearGradient
						colors={['#1F1F1F', '#151515']}
						style={styles.heroCard}
						start={{ x: 0, y: 0 }}
						end={{ x: 1, y: 1 }}
					>
						<View style={styles.heroTopRow}>
							<View>
								<ThemedText type="subtitle" style={styles.heroGreeting}>
									Xin chào, {user?.full_name?.split(' ')[0] ?? 'Driver'}
								</ThemedText>
								<ThemedText style={styles.heroSubtext}>
									Sẵn sàng cho chuyến đi hôm nay
								</ThemedText>
							</View>
							<View style={styles.statusBadge}>
								<ThemedText style={styles.statusBadgeText}>
									{trip ? 'Đang vận chuyển' : 'Không có chuyến'}
								</ThemedText>
							</View>
						</View>
						<View style={styles.heroMetrics}>
							<MetricPill label="Đã đi" value={`${distanceKm.toFixed(1)} km`} icon="map" />
							<MetricPill
								label="Tiến độ"
								value={typeof progress === 'number' ? `${Math.round(progress)}%` : '—'}
								icon="trips"
							/>
							<MetricPill
								label="Cập nhật"
								value={
									lastUpdate
										? `${lastUpdate.getHours().toString().padStart(2, '0')}:${lastUpdate
												.getMinutes()
												.toString()
												.padStart(2, '0')}`
										: '—'
								}
								icon="notifications"
							/>
						</View>
					</LinearGradient>

					<View style={styles.card}>
						<View style={styles.cardHeader}>
							<ThemedText type="defaultSemiBold">Thông tin chuyến</ThemedText>
							<ThemedText style={styles.tripCode}>{trip?.code ?? '—'}</ThemedText>
						</View>
						<View style={styles.timeline}>
							<View style={styles.timelinePoint}>
								<View style={styles.timelineDot} />
								<View style={{ flex: 1 }}>
									<ThemedText style={styles.timelineLabel}>Điểm đi</ThemedText>
									<ThemedText>{trip?.origin_warehouse?.name ?? '—'}</ThemedText>
								</View>
							</View>
							<View style={styles.timelineConnector} />
							<View style={styles.timelinePoint}>
								<View style={[styles.timelineDot, { backgroundColor: '#F2C94C' }]} />
								<View style={{ flex: 1 }}>
									<ThemedText style={styles.timelineLabel}>Điểm đến</ThemedText>
									<ThemedText>{trip?.destination_warehouse?.name ?? '—'}</ThemedText>
								</View>
							</View>
						</View>
						<ThemedText style={styles.etaText}>
							Dự kiến hoàn thành{' '}
							<ThemedText type="defaultSemiBold">
								{trip?.scheduled_end_time
									? new Date(trip.scheduled_end_time).toLocaleString()
									: '—'}
							</ThemedText>
						</ThemedText>
						{typeof progress === 'number' ? (
							<View style={styles.progressWrap}>
								<View style={[styles.progressBar, { width: `${Math.round(progress)}%` }]} />
							</View>
						) : null}

						<View style={styles.actionRow}>
							<ActionButton
								label="Chi tiết"
								icon="trips"
								onPress={() => trip && router.push(`/(driver)/trips/${trip.id}`)}
								variant="primary"
							/>
							<ActionButton
								label="Báo sự cố"
								icon="notifications"
								onPress={() =>
									trip && router.push(`/(driver)/incidents/new?trip_id=${trip.id}`)
								}
								variant="ghost"
							/>
						</View>
					</View>

					<View style={styles.mapCard}>
						<View style={styles.mapHeader}>
							<View>
								<ThemedText type="defaultSemiBold">Bản đồ trực tiếp</ThemedText>
								<ThemedText style={styles.mapSubtext}>
									Cập nhật mỗi 15s · {points.length} điểm GPS
								</ThemedText>
							</View>
							<Pressable
								onPress={() => router.push('/(driver)/track/index')}
								style={styles.trackChip}
							>
								<IconSymbol name="trips" color="#1A1A1A" size={18} />
								<ThemedText style={styles.trackChipText}>Track ngay</ThemedText>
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
		backgroundColor: '#080808',
	},
	scroll: {
		padding: 20,
		gap: 20,
	},
	heroCard: {
		padding: 24,
		borderRadius: 22,
		borderWidth: 1,
		borderColor: '#2C2C2C',
		gap: 20,
	},
	heroTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	heroGreeting: {
		color: '#FFFFFF',
	},
	heroSubtext: {
		color: '#B8B8B8',
		marginTop: 4,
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
		backgroundColor: '#10131A',
		borderRadius: 22,
		padding: 20,
		gap: 16,
		borderWidth: 1,
		borderColor: '#1E2430',
	},
	cardHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	tripCode: {
		color: '#F2C94C',
		fontWeight: '700',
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
		backgroundColor: '#5C5C5C',
	},
	timelineLabel: {
		color: '#8F96A6',
		fontSize: 12,
		textTransform: 'uppercase',
		letterSpacing: 0.4,
	},
	timelineConnector: {
		width: 28,
		height: 1,
		backgroundColor: '#262C37',
	},
	etaText: {
		color: '#C5C5C5',
	},
	progressWrap: {
		height: 10,
		backgroundColor: '#1b2029',
		borderRadius: 999,
		overflow: 'hidden',
	},
	progressBar: {
		height: '100%',
		backgroundColor: '#F2C94C',
	},
	actionRow: {
		flexDirection: 'row',
		gap: 12,
	},
	mapCard: {
		backgroundColor: '#10131A',
		borderRadius: 24,
		padding: 20,
		gap: 16,
		borderWidth: 1,
		borderColor: '#1E2430',
	},
	mapHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	mapSubtext: {
		color: '#818A99',
		fontSize: 12,
		marginTop: 4,
	},
	mapContainer: {
		height: 260,
		borderRadius: 20,
		overflow: 'hidden',
		borderWidth: 1,
		borderColor: '#242a36',
	},
	mapPlaceholder: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#151a24',
	},
	trackChip: {
		backgroundColor: '#F2C94C',
		paddingHorizontal: 14,
		paddingVertical: 8,
		borderRadius: 999,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
	},
	trackChipText: {
		fontWeight: '700',
		color: '#1A1A1A',
		fontSize: 12,
		textTransform: 'uppercase',
		letterSpacing: 0.6,
	},
	actionBtn: {
		flex: 1,
		borderRadius: 16,
		paddingVertical: 14,
		paddingHorizontal: 18,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
	},
	actionBtnPrimary: {
		backgroundColor: '#F2C94C',
	},
	actionBtnGhost: {
		borderWidth: 1,
		borderColor: '#2A313E',
	},
	actionBtnText: {
		fontWeight: '700',
		fontSize: 15,
	},
	actionBtnTextDark: {
		color: '#1A1A1A',
	},
	actionBtnTextLight: {
		color: '#F2C94C',
	},
	metricPill: {
		flex: 1,
		backgroundColor: '#161b24',
		borderRadius: 18,
		padding: 16,
		gap: 6,
		borderWidth: 1,
		borderColor: '#232a37',
	},
	metricIconWrap: {
		width: 34,
		height: 34,
		borderRadius: 17,
		backgroundColor: '#F2C94C',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 6,
	},
	metricLabel: {
		color: '#9098AA',
		fontSize: 12,
		textTransform: 'uppercase',
		letterSpacing: 0.6,
	},
	metricValue: {
		color: '#FFFFFF',
		fontSize: 20,
	},
});

type ActionButtonProps = {
	label: string;
	icon: 'trips' | 'notifications';
	onPress?: () => void;
	variant: 'primary' | 'ghost';
};

function ActionButton({ label, icon, onPress, variant }: ActionButtonProps) {
	return (
		<Pressable
			onPress={onPress}
			disabled={!onPress}
			style={[
				styles.actionBtn,
				variant === 'primary' ? styles.actionBtnPrimary : styles.actionBtnGhost,
			]}
		>
			<IconSymbol
				name={icon}
				color={variant === 'primary' ? '#1A1A1A' : '#F2C94C'}
				size={18}
			/>
			<ThemedText
				style={[
					styles.actionBtnText,
					variant === 'primary' ? styles.actionBtnTextDark : styles.actionBtnTextLight,
				]}
			>
				{label}
			</ThemedText>
		</Pressable>
	);
}

type MetricPillProps = { label: string; value: string; icon: 'map' | 'trips' | 'notifications' };

function MetricPill({ label, value, icon }: MetricPillProps) {
	return (
		<View style={styles.metricPill}>
			<View style={styles.metricIconWrap}>
				<IconSymbol name={icon} size={18} color="#1A1A1A" />
			</View>
			<ThemedText style={styles.metricLabel}>{label}</ThemedText>
			<ThemedText type="defaultSemiBold" style={styles.metricValue}>
				{value}
			</ThemedText>
		</View>
	);
}

