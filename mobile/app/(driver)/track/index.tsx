import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, StyleSheet, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { api } from '@/lib/api';
// eslint-disable-next-line import/no-unresolved
import { LinearGradient } from 'expo-linear-gradient';
import { pathDistanceKm } from '@/utils/geo';

type TracePoint = { latitude: number; longitude: number; timestamp?: string };

export default function TrackScreen() {
	const [trip, setTrip] = useState<any | null>(null);
	const [points, setPoints] = useState<TracePoint[]>([]);
	const sendRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

	const region = useMemo(() => {
		if (!trip) return undefined;
		
		const allPoints: { latitude: number; longitude: number }[] = [];
		
		// Add warehouse locations
		if (trip.origin_warehouse?.latitude && trip.origin_warehouse?.longitude) {
			allPoints.push({
				latitude: trip.origin_warehouse.latitude,
				longitude: trip.origin_warehouse.longitude,
			});
		}
		if (trip.destination_warehouse?.latitude && trip.destination_warehouse?.longitude) {
			allPoints.push({
				latitude: trip.destination_warehouse.latitude,
				longitude: trip.destination_warehouse.longitude,
			});
		}
		
		// Add GPS points
		allPoints.push(...points);
		
		// If no points, use default Vietnam center
		if (allPoints.length === 0) {
			return {
				latitude: 10.8231,
				longitude: 106.6297,
				latitudeDelta: 0.1,
				longitudeDelta: 0.1,
			};
		}
		
		// Calculate bounds
		const lats = allPoints.map(p => p.latitude);
		const lngs = allPoints.map(p => p.longitude);
		const minLat = Math.min(...lats);
		const maxLat = Math.max(...lats);
		const minLng = Math.min(...lngs);
		const maxLng = Math.max(...lngs);
		
		return {
			latitude: (minLat + maxLat) / 2,
			longitude: (minLng + maxLng) / 2,
			latitudeDelta: Math.max(maxLat - minLat, 0.01) * 1.5,
			longitudeDelta: Math.max(maxLng - minLng, 0.01) * 1.5,
		};
	}, [trip, points]);

	const polylinePoints = useMemo(
		() => points.map(({ latitude, longitude }) => ({ latitude, longitude })),
		[points]
	);

	const lastUpdate = useMemo(() => {
		const latest = points[points.length - 1];
		return latest?.timestamp ? new Date(latest.timestamp) : undefined; 	
	}, [points]);

	const distanceKm = useMemo(() => pathDistanceKm(points), [points]);

	const load = async () => {
		const list = await api.getMyTrips({ status: 'in_progress' });
		const t = (list as any[])[0] ?? null;
		setTrip(t);
		if (t) {
			const gps = await api.getTripLocations(t.id);
			setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude, timestamp: g.created_at })));
		} else {
			setPoints([]);
		}
	};

	useEffect(() => {
		load();
		return () => {
			if (sendRef.current) clearInterval(sendRef.current as any);
			if (pollRef.current) clearInterval(pollRef.current as any);
		};
	}, []);

	useEffect(() => {
		if (!trip) return;
		sendRef.current = setInterval(async () => {
			try {
				const enabled = await Location.hasServicesEnabledAsync();
				if (!enabled) return;
				const pos = await Location.getCurrentPositionAsync({
					accuracy: Location.Accuracy.Balanced,
					mayShowUserSettingsDialog: true,
				});
				await api.postGpsLocation({
					trip_id: trip.id,
					latitude: pos.coords.latitude,
					longitude: pos.coords.longitude,
					speed: pos.coords.speed ?? undefined,
					heading: pos.coords.heading ?? undefined,
					accuracy: pos.coords.accuracy ?? undefined,
				});
			} catch {}
		}, 10000);
		pollRef.current = setInterval(async () => {
			const gps = await api.getTripLocations(trip.id);
			setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude, timestamp: g.created_at })));
		}, 15000);
		return () => {
			if (sendRef.current) clearInterval(sendRef.current as any);
			if (pollRef.current) clearInterval(pollRef.current as any);
		};
	}, [trip]);

	if (!trip) {
		return (
			<ThemedView style={styles.emptyState}>
				<ThemedText style={{ color: '#FFFFFF' }}>Chưa có chuyến đang chạy</ThemedText>
			</ThemedView>
		);
	}

	return (
		<ThemedView style={styles.screen}>
			<SafeAreaView style={{ flex: 1 }}>
				<View style={styles.header}>
					<ThemedText type="subtitle" style={styles.headerTitle}>
						Track chuyến
					</ThemedText>
					<ThemedText style={styles.headerSub}>
						{trip.origin_warehouse?.name ?? '—'} → {trip.destination_warehouse?.name ?? '—'}
					</ThemedText>
					<ThemedText style={styles.headerCode}>{trip.code ?? trip.id}</ThemedText>
				</View>
				<View style={{ flex: 1 }}>
					{region ? (
						<MapView style={{ flex: 1 }} initialRegion={region} region={region}>
							{/* Origin Warehouse */}
							{trip.origin_warehouse?.latitude && trip.origin_warehouse?.longitude && (
								<Marker
									coordinate={{
										latitude: trip.origin_warehouse.latitude,
										longitude: trip.origin_warehouse.longitude,
									}}
									title="Kho đi"
									description={trip.origin_warehouse.name}
									pinColor="#F2C94C"
								/>
							)}
							
							{/* Destination Warehouse */}
							{trip.destination_warehouse?.latitude && trip.destination_warehouse?.longitude && (
								<Marker
									coordinate={{
										latitude: trip.destination_warehouse.latitude,
										longitude: trip.destination_warehouse.longitude,
									}}
									title="Kho đến"
									description={trip.destination_warehouse.name}
									pinColor="#1ED760"
								/>
							)}
							
							{/* GPS Path & Current Location */}
							{polylinePoints.length ? (
								<>
									<Polyline coordinates={polylinePoints} strokeColor="#F2C94C" strokeWidth={5} />
									<Marker 
										coordinate={polylinePoints[polylinePoints.length - 1]} 
										title="Vị trí hiện tại"
										pinColor="#FF5555"
									/>
								</>
							) : null}
						</MapView>
					) : (
						<ThemedView style={styles.emptyState}>
							<ThemedText style={{ color: '#FFFFFF' }}>Đang tải bản đồ…</ThemedText>
						</ThemedView>
					)}

					<LinearGradient
						colors={['rgba(10,10,10,0.9)', 'rgba(10,10,10,0.4)', 'transparent']}
						style={styles.overlayGradient}
					/>
					<View style={styles.overlayCard}>
						<View style={styles.overlayRow}>
							<View>
								<ThemedText type="defaultSemiBold" style={styles.overlayTitle}>
									Tuyến đường hiện tại
								</ThemedText>
								<ThemedText style={styles.overlaySubtitle}>
									Cập nhật {lastUpdate ? `${lastUpdate.toLocaleTimeString()}` : '—'} · {points.length} điểm
								</ThemedText>
							</View>
							<View style={styles.badge}>
								<ThemedText style={styles.badgeText}>LIVE</ThemedText>
							</View>
						</View>
						<View style={styles.metricRow}>
							<View style={styles.metricBlock}>
								<ThemedText style={styles.metricLabel}>Đã đi</ThemedText>
								<ThemedText type="defaultSemiBold" style={styles.metricValue}>
									{distanceKm.toFixed(1)} km
								</ThemedText>
							</View>
							<View style={styles.metricDivider} />
							<View style={styles.metricBlock}>
								<ThemedText style={styles.metricLabel}>Cập nhật</ThemedText>
								<ThemedText type="defaultSemiBold" style={styles.metricValue}>
									{lastUpdate ? lastUpdate.toLocaleTimeString() : '—'}
								</ThemedText>
							</View>
							<View style={styles.metricDivider} />
							<View style={styles.metricBlock}>
								<ThemedText style={styles.metricLabel}>Điểm GPS</ThemedText>
								<ThemedText type="defaultSemiBold" style={styles.metricValue}>
									{points.length}
								</ThemedText>
							</View>
						</View>
						
						{/* Action Buttons */}
						<View style={styles.actionRow}>
							<TouchableOpacity 
								onPress={() => router.push(`/(driver)/trips/${trip.id}`)}
								style={styles.actionBtn}
							>
								<ThemedText style={styles.actionBtnText}>📋 Chi tiết</ThemedText>
							</TouchableOpacity>
							<TouchableOpacity 
								onPress={() => router.push(`/(driver)/incidents/new?trip_id=${trip.id}`)}
								style={[styles.actionBtn, styles.actionBtnDanger]}
							>
								<ThemedText style={styles.actionBtnTextDanger}>⚠️ Báo sự cố</ThemedText>
							</TouchableOpacity>
						</View>
					</View>
				</View>
			</SafeAreaView>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: '#050505',
	},
	header: {
		paddingTop: 16,
		paddingHorizontal: 20,
		paddingBottom: 12,
		backgroundColor: '#050505',
		gap: 4,
	},
	headerTitle: {
		color: '#FFFFFF',
	},
	headerSub: {
		color: '#A9B0C0',
		fontSize: 14,
	},
	headerCode: {
		marginTop: 4,
		color: '#F2C94C',
		fontWeight: '700',
	},
	overlayGradient: {
		position: 'absolute',
		left: 0,
		right: 0,
		bottom: 0,
		height: 240,
	},
	overlayCard: {
		position: 'absolute',
		left: 20,
		right: 20,
		bottom: 28,
		backgroundColor: 'rgba(16,19,26,0.92)',
		borderRadius: 20,
		padding: 18,
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.06)',
		gap: 16,
	},
	overlayRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	overlayTitle: {
		color: '#FFFFFF',
		fontSize: 16,
	},
	overlaySubtitle: {
		color: '#9CA3B5',
		fontSize: 12,
		marginTop: 4,
	},
	badge: {
		backgroundColor: '#F55555',
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999,
	},
	badgeText: {
		color: '#FFFFFF',
		fontWeight: '700',
		fontSize: 12,
		letterSpacing: 1,
	},
	metricRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	metricBlock: {
		flex: 1,
		gap: 4,
		alignItems: 'center',
	},
	metricLabel: {
		color: '#8B93A8',
		fontSize: 12,
		textTransform: 'uppercase',
		letterSpacing: 0.6,
	},
	metricValue: {
		color: '#FFFFFF',
		fontSize: 16,
	},
	metricDivider: {
		width: 1,
		height: 32,
		backgroundColor: 'rgba(255,255,255,0.08)',
	},
	emptyState: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#050505',
	},
	actionRow: {
		flexDirection: 'row',
		gap: 12,
		marginTop: 4,
	},
	actionBtn: {
		flex: 1,
		backgroundColor: '#F2C94C',
		paddingVertical: 12,
		paddingHorizontal: 16,
		borderRadius: 12,
		alignItems: 'center',
	},
	actionBtnDanger: {
		backgroundColor: 'rgba(245, 85, 85, 0.15)',
		borderWidth: 1,
		borderColor: '#F55555',
	},
	actionBtnText: {
		color: '#1A1A1A',
		fontSize: 13,
		fontWeight: '700',
		letterSpacing: 0.5,
	},
	actionBtnTextDanger: {
		color: '#F55555',
		fontSize: 13,
		fontWeight: '700',
		letterSpacing: 0.5,
	},
});

