import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, StyleSheet, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { api } from '@/lib/api';
// eslint-disable-next-line import/no-unresolved
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { pathDistanceKm } from '@/utils/geo';
import { NavigationMap } from '@/components/NavigationMap';
import { getNextMockLocation, playMockGPS, pauseMockGPS } from '@/utils/mock-gps';

type TracePoint = { latitude: number; longitude: number; timestamp?: string };

export default function TrackScreen() {
	const [trip, setTrip] = useState<any | null>(null);
	const [points, setPoints] = useState<TracePoint[]>([]);
	const [currentLocation, setCurrentLocation] = useState<any | null>(null);
	const [heading, setHeading] = useState<number>(0);
	const [followUser, setFollowUser] = useState(true);
	const [useMockGPS, setUseMockGPS] = useState(false);
	const mapRef = useRef<any>(null);
	const sendRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const locationRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
		try {
			// Get both assigned and in_progress trips
			const [assignedTrips, inProgressTrips] = await Promise.all([
				api.getMyTrips({ status: 'assigned' }).catch(() => []),
				api.getMyTrips({ status: 'in_progress' }).catch(() => [])
			]);
			
			console.log('Track screen - Assigned trips:', assignedTrips?.length || 0);
			console.log('Track screen - In progress trips:', inProgressTrips?.length || 0);
			
			// Prioritize in_progress, then assigned
			const allTrips = [
				...(Array.isArray(inProgressTrips) ? inProgressTrips : []),
				...(Array.isArray(assignedTrips) ? assignedTrips : [])
			];
			const tripBasic = allTrips[0] ?? null;
			
			if (tripBasic) {
				// Get full trip details with warehouse info
				const t = await api.getTrip(tripBasic.id);
				console.log('Track screen - Selected trip:', t?.id, t?.status);
				
				setTrip(t);
				
				// Only load GPS points if trip is in progress
				if (t.status === 'in_progress') {
					const gps = await api.getTripLocations(t.id);
					console.log('Track screen - GPS points:', gps.length);
					setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude, timestamp: g.created_at })));
				} else {
					console.log('Track screen - Trip not in progress, no GPS data');
					setPoints([]);
				}
			} else {
				setTrip(null);
				setPoints([]);
			}
		} catch (error) {
			console.error('Track screen - Load error:', error);
			setTrip(null);
			setPoints([]);
		}
	};

	useEffect(() => {
		load();
		return () => {
			if (sendRef.current) clearInterval(sendRef.current as any);
			if (pollRef.current) clearInterval(pollRef.current as any);
			if (locationRef.current) clearInterval(locationRef.current as any);
		};
	}, []);
	
	// Reload when screen comes into focus
	useFocusEffect(
		React.useCallback(() => {
			load();
			return () => {};
		}, [])
	);
	
	// Start location tracking only for active trips
	useEffect(() => {
		if (trip && (trip.status === 'assigned' || trip.status === 'in_progress')) {
			startLocationTracking();
		}
		return () => {
			if (locationRef.current) clearInterval(locationRef.current as any);
		};
	}, [trip]);
	
	const startLocationTracking = async () => {
		try {
			if (useMockGPS) {
				// Use mock GPS for demo
				playMockGPS();
				
				// Get initial mock location
				const mockLoc = getNextMockLocation();
				setCurrentLocation({
					coords: {
						latitude: mockLoc.latitude,
						longitude: mockLoc.longitude,
						speed: mockLoc.speed,
						heading: mockLoc.heading,
						accuracy: 10,
					}
				});
				
				// Update mock location every 1 second
				locationRef.current = setInterval(() => {
					const loc = getNextMockLocation();
					const mockLocation = {
						coords: {
							latitude: loc.latitude,
							longitude: loc.longitude,
							speed: loc.speed,
							heading: loc.heading,
							accuracy: 10,
						}
					};
					setCurrentLocation(mockLocation);
					setHeading(loc.heading);
					
					// Auto-center map if followUser is enabled
					if (followUser && mapRef.current) {
						mapRef.current.animateToRegion({
							latitude: loc.latitude,
							longitude: loc.longitude,
							latitudeDelta: 0.02,
							longitudeDelta: 0.02,
						}, 500);
					}
				}, 1000);
			} else {
				// Use real GPS
				const { status } = await Location.requestForegroundPermissionsAsync();
				if (status !== 'granted') return;
				
				// Get initial location
				const location = await Location.getCurrentPositionAsync({
					accuracy: Location.Accuracy.Balanced,
				});
				setCurrentLocation(location);
				
				// Update location every 5 seconds
				locationRef.current = setInterval(async () => {
					try {
						const loc = await Location.getCurrentPositionAsync({
							accuracy: Location.Accuracy.Balanced,
						});
						setCurrentLocation(loc);
						
						// Auto-center map if followUser is enabled
						if (followUser && mapRef.current) {
							mapRef.current.animateToRegion({
								latitude: loc.coords.latitude,
								longitude: loc.coords.longitude,
								latitudeDelta: 0.02,
								longitudeDelta: 0.02,
							}, 500);
						}
					} catch (err) {
						console.error('Location update error:', err);
					}
				}, 5000);
			}
		} catch (err) {
			console.error('Location tracking error:', err);
		}
	};

	useEffect(() => {
		// Only track GPS if trip is in progress
		if (!trip || trip.status !== 'in_progress') return;
		sendRef.current = setInterval(async () => {
			try {
				let pos;
				if (useMockGPS) {
					// Use mock GPS data
					const mockLoc = getNextMockLocation();
					pos = {
						coords: {
							latitude: mockLoc.latitude,
							longitude: mockLoc.longitude,
							speed: mockLoc.speed,
							heading: mockLoc.heading,
							accuracy: 10,
						}
					};
				} else {
					// Use real GPS
					const enabled = await Location.hasServicesEnabledAsync();
					if (!enabled) return;
					pos = await Location.getCurrentPositionAsync({
						accuracy: Location.Accuracy.Balanced,
						mayShowUserSettingsDialog: true,
					});
				}
				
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
	}, [trip?.id, trip?.status, useMockGPS]);

	if (!trip) {
		return (
			<ThemedView style={styles.emptyState}>
				<ThemedText style={{ fontSize: 16, color: '#9CA3AF', marginBottom: 12 }}>
					Chưa có chuyến đang chạy
				</ThemedText>
				<TouchableOpacity 
					style={styles.emptyBtn}
					onPress={() => router.push('/(driver)/trips' as any)}
				>
					<ThemedText style={styles.emptyBtnText}>Xem tất cả chuyến đi</ThemedText>
				</TouchableOpacity>
			</ThemedView>
		);
	}
	
	const isActiveTrip = trip.status === 'assigned' || trip.status === 'in_progress';
	const isCompletedTrip = trip.status === 'completed';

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
					{trip ? (
						<NavigationMap
							currentLocation={currentLocation ? {
								latitude: currentLocation.coords.latitude,
								longitude: currentLocation.coords.longitude,
							} : null}
							originWarehouse={trip.origin_warehouse}
							destinationWarehouse={trip.destination_warehouse}
							gpsPoints={polylinePoints}
							followUser={followUser && isActiveTrip}
							heading={currentLocation?.coords?.heading || heading}
						/>
					) : (
						<ThemedView style={styles.emptyState}>
							<ThemedText style={{ color: '#FFFFFF' }}>Đang tải bản đồ…</ThemedText>
						</ThemedView>
					)}
					
					{/* Mock GPS Toggle - Only for active trips */}
					{isActiveTrip && (
						<TouchableOpacity 
							style={[styles.mockGPSBtn, useMockGPS && styles.mockGPSBtnActive]}
							onPress={() => {
								const newValue = !useMockGPS;
								setUseMockGPS(newValue);
								if (newValue) {
									playMockGPS();
								} else {
									pauseMockGPS();
								}
								// Restart location tracking with new mode
								if (locationRef.current) {
									clearInterval(locationRef.current as any);
								}
								startLocationTracking();
							}}
						>
							<ThemedText style={styles.mockGPSBtnText}>
								{useMockGPS ? '🎮' : '🛰️'}
							</ThemedText>
						</TouchableOpacity>
					)}
					
					{isActiveTrip && (
						<TouchableOpacity 
							style={[styles.followBtn, followUser && styles.followBtnActive]}
							onPress={() => {
								setFollowUser(!followUser);
								if (!followUser && currentLocation && mapRef.current) {
									mapRef.current.animateToRegion({
										latitude: currentLocation.coords.latitude,
										longitude: currentLocation.coords.longitude,
										latitudeDelta: 0.02,
										longitudeDelta: 0.02,
									}, 500);
								}
							}}
						>
							<Ionicons 
								name={followUser ? "locate" : "locate-outline"} 
								size={24} 
								color={followUser ? "#1A1A1A" : "#FFFFFF"} 
							/>
						</TouchableOpacity>
					)}

					<LinearGradient
						colors={['rgba(10,10,10,0.9)', 'rgba(10,10,10,0.4)', 'transparent']}
						style={styles.overlayGradient}
					/>
					<View style={styles.overlayCard}>
						<View style={styles.overlayRow}>
							<View>
								<ThemedText type="defaultSemiBold" style={styles.overlayTitle}>
									{isCompletedTrip ? 'Chuyến đã hoàn thành' : 'Tuyến đường hiện tại'}
								</ThemedText>
								<ThemedText style={styles.overlaySubtitle}>
									{isCompletedTrip 
										? `Hoàn thành ${trip.actual_end_time ? new Date(trip.actual_end_time).toLocaleString('vi-VN') : ''}`
										: `Cập nhật ${lastUpdate ? lastUpdate.toLocaleTimeString() : '—'} · ${points.length} điểm`
									}
								</ThemedText>
							</View>
							{isActiveTrip && (
								<View style={styles.badge}>
									<ThemedText style={styles.badgeText}>LIVE</ThemedText>
								</View>
							)}
							{isCompletedTrip && (
								<View style={[styles.badge, { backgroundColor: '#10B981' }]}>
									<ThemedText style={styles.badgeText}>✓</ThemedText>
								</View>
							)}
						</View>
						<View style={styles.metricRow}>
							<View style={styles.metricBlock}>
								<ThemedText style={styles.metricLabel}>
									{isCompletedTrip ? 'Tổng quãng đường' : 'Đã đi'}
								</ThemedText>
								<ThemedText type="defaultSemiBold" style={styles.metricValue}>
									{isCompletedTrip && trip.actual_distance 
										? `${trip.actual_distance.toFixed(1)} km`
										: `${distanceKm.toFixed(1)} km`
									}
								</ThemedText>
							</View>
							<View style={styles.metricDivider} />
							<View style={styles.metricBlock}>
								<ThemedText style={styles.metricLabel}>
									{isCompletedTrip ? 'Thời gian' : 'Tốc độ'}
								</ThemedText>
								<ThemedText type="defaultSemiBold" style={styles.metricValue}>
									{isCompletedTrip && trip.actual_duration
										? `${Math.round(trip.actual_duration / 60)} giờ`
										: currentLocation?.coords.speed 
											? `${Math.round(currentLocation.coords.speed * 3.6)} km/h`
											: '—'
									}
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
							{isActiveTrip ? (
								<TouchableOpacity 
									onPress={() => router.push(`/(driver)/incidents/new?trip_id=${trip.id}`)}
									style={[styles.actionBtn, styles.actionBtnDanger]}
								>
									<ThemedText style={styles.actionBtnTextDanger}>⚠️ Báo sự cố</ThemedText>
								</TouchableOpacity>
							) : (
								<TouchableOpacity 
									onPress={() => router.push('/(driver)/trips' as any)}
									style={[styles.actionBtn, { backgroundColor: '#10B981' }]}
								>
									<ThemedText style={styles.actionBtnText}>📦 Xem chuyến khác</ThemedText>
								</TouchableOpacity>
							)}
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
		marginTop:16,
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
		padding: 40,
	},
	emptyBtn: {
		backgroundColor: '#F2C94C',
		paddingHorizontal: 24,
		paddingVertical: 12,
		borderRadius: 20,
		marginTop: 16,
	},
	emptyBtnText: {
		fontSize: 14,
		fontWeight: '700',
		color: '#1A1A1A',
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
	followBtn: {
		position: 'absolute',
		top: 20,
		right: 20,
		width: 48,
		height: 48,
		backgroundColor: 'rgba(16,19,26,0.92)',
		borderRadius: 24,
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.1)',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.3,
		shadowRadius: 4,
		elevation: 5,
	},
	followBtnActive: {
		backgroundColor: '#F2C94C',
		borderColor: '#F2C94C',
	},
	followBtnText: {
		fontSize: 24,
	},
	mockGPSBtn: {
		position: 'absolute',
		top: 20,
		right: 80,
		width: 48,
		height: 48,
		backgroundColor: 'rgba(16,19,26,0.92)',
		borderRadius: 24,
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.1)',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.3,
		shadowRadius: 4,
		elevation: 5,
	},
	mockGPSBtnActive: {
		backgroundColor: '#8B5CF6',
		borderColor: '#8B5CF6',
	},
	mockGPSBtnText: {
		fontSize: 24,
	},
});

