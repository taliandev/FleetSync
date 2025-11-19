import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, router } from 'expo-router';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { WS_BASE_URL, api } from '@/lib/api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { pathDistanceKm } from '@/utils/geo';


type TracePoint = { latitude: number; longitude: number; timestamp?: string };

export default function TripDetailScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const [trip, setTrip] = useState<any>(null);
	const [sending, setSending] = useState(false);
	const [gpsPoints, setGpsPoints] = useState<TracePoint[]>([]);
	const [currentLocation, setCurrentLocation] = useState<TracePoint | null>(null);
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const wsRef = useRef<WebSocket | null>(null);

	const load = async () => {
		const res = await api.getTrip(id!);
		setTrip(res);
		
		// Load GPS points if trip is in progress
		if (res.status === 'in_progress') {
			const gps = await api.getTripLocations(res.id);
			setGpsPoints(gps.map((g: any) => ({ 
				latitude: g.latitude, 
				longitude: g.longitude, 
				timestamp: g.created_at 
			})));
		}
	};

	const mapRegion = useMemo(() => {
		if (!trip) return undefined;
		
		const points: TracePoint[] = [];
		
		// Add origin warehouse
		if (trip.origin_warehouse?.latitude && trip.origin_warehouse?.longitude) {
			points.push({
				latitude: trip.origin_warehouse.latitude,
				longitude: trip.origin_warehouse.longitude,
			});
		}
		
		// Add destination warehouse
		if (trip.destination_warehouse?.latitude && trip.destination_warehouse?.longitude) {
			points.push({
				latitude: trip.destination_warehouse.latitude,
				longitude: trip.destination_warehouse.longitude,
			});
		}
		
		// Add current location or last GPS point
		if (currentLocation) {
			points.push(currentLocation);
		} else if (gpsPoints.length > 0) {
			points.push(gpsPoints[gpsPoints.length - 1]);
		}
		
		if (points.length === 0) return undefined;
		
		// Calculate center and delta
		const lats = points.map(p => p.latitude);
		const lngs = points.map(p => p.longitude);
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
	}, [trip, gpsPoints, currentLocation]);

	const distanceKm = useMemo(() => pathDistanceKm(gpsPoints), [gpsPoints]);

	useEffect(() => {
		load();
		return () => {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
				intervalRef.current = null;
			}
			if (pollRef.current) {
				clearInterval(pollRef.current);
				pollRef.current = null;
			}
			if (wsRef.current) {
				wsRef.current.close();
				wsRef.current = null;
			}
		};
	}, [id]);

	// Poll GPS points when trip is in progress
	useEffect(() => {
		if (trip?.status === 'in_progress') {
			pollRef.current = setInterval(async () => {
				try {
					const gps = await api.getTripLocations(trip.id);
					setGpsPoints(gps.map((g: any) => ({ 
						latitude: g.latitude, 
						longitude: g.longitude, 
						timestamp: g.created_at 
					})));
				} catch (error) {
					console.error('Failed to poll GPS:', error);
				}
			}, 15000);
		}
		
		return () => {
			if (pollRef.current) {
				clearInterval(pollRef.current);
				pollRef.current = null;
			}
		};
	}, [trip?.status, trip?.id]);

	const startTracking = async () => {
		const { status } = await Location.requestForegroundPermissionsAsync();
		if (status !== 'granted') {
			Alert.alert('Yêu cầu quyền', 'Cần cấp quyền vị trí để bắt đầu chuyến.');
			return;
		}

		await api.updateTripStatus(id!, 'in_progress');
		setTrip((prev: any) => (prev ? { ...prev, status: 'in_progress' } : prev));

		const token = await AsyncStorage.getItem('auth_token');
		const wsUrl = `${WS_BASE_URL}/ws/tracking/driver`;

		if (wsRef.current) {
			wsRef.current.close();
			wsRef.current = null;
		}

		const socket =
			token
				? new (WebSocket as any)(wsUrl, undefined, { headers: { Authorization: `Bearer ${token}` } })
				: new WebSocket(wsUrl);

		wsRef.current = socket;

		const clearTrackingInterval = () => {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
				intervalRef.current = null;
			}
		};

		const handleFailure = (message: string) => {
			clearTrackingInterval();
			setSending(false);
			if (wsRef.current) {
				wsRef.current.close();
				wsRef.current = null;
			}
			Alert.alert('Lỗi', message);
		};

		const sendLocationUpdate = async () => {
			if (!id) return;
			try {
				const enabled = await Location.hasServicesEnabledAsync();
				if (!enabled) {
					throw new Error('Current location is unavailable. Make sure that location services are enabled');
				}
				const pos = await Location.getCurrentPositionAsync({
					accuracy: Location.Accuracy.Balanced,
					mayShowUserSettingsDialog: true,
				});

				const newLocation = {
					latitude: pos.coords.latitude,
					longitude: pos.coords.longitude,
					timestamp: new Date().toISOString(),
				};
				
				setCurrentLocation(newLocation);

				const payload = {
					trip_id: id!,
					latitude: pos.coords.latitude,
					longitude: pos.coords.longitude,
					speed: pos.coords.speed ?? undefined,
					heading: pos.coords.heading ?? undefined,
					accuracy: pos.coords.accuracy ?? undefined,
					timestamp: Date.now(),
				};

				if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
					wsRef.current.send(JSON.stringify(payload));
				} else {
					await api.postGpsLocation(payload);
				}
			} catch (error: any) {
				handleFailure(error?.message || 'Không thể lấy vị trí hiện tại. Vui lòng bật GPS.');
			}
		};

		socket.onopen = () => {
			setSending(true);
			sendLocationUpdate();
			intervalRef.current = setInterval(sendLocationUpdate, 15000);
		};

		socket.onmessage = () => {
			// acks ignored
		};

		socket.onerror = () => {
			handleFailure('Không thể thiết lập kết nối realtime cho chuyến đi này.');
		};

		socket.onclose = () => {
			clearTrackingInterval();
			setSending(false);
			if (wsRef.current === socket) {
				wsRef.current = null;
			}
		};
	};

	const stopTracking = async () => {
		if (intervalRef.current) {
			clearInterval(intervalRef.current);
			intervalRef.current = null;
		}
		if (wsRef.current) {
			wsRef.current.close();
			wsRef.current = null;
		}
		setSending(false);
		await api.updateTripStatus(id!, 'completed');
		setTrip((prev: any) => (prev ? { ...prev, status: 'completed' } : prev));
		Alert.alert('Hoàn tất', 'Đã kết thúc chuyến đi.');
		router.back();
	};

	if (!trip) {
		return (
			<ThemedView style={styles.center}>
				<ThemedText>Đang tải...</ThemedText>
			</ThemedView>
		);
	}

	const confirmTrip = () => {
		Alert.alert(
			'Xác nhận chuyến đi',
			'Bạn có sẵn sàng nhận chuyến này không?',
			[
				{ text: 'Hủy', style: 'cancel' },
				{
					text: 'Xác nhận',
					onPress: () => {
						Alert.alert(
							'Bắt đầu ngay?',
							'Bạn có muốn bắt đầu chuyến đi ngay bây giờ không?',
							[
								{ text: 'Để sau', style: 'cancel' },
								{ text: 'Bắt đầu ngay', onPress: startTracking },
							]
						);
					},
				},
			]
		);
	};

	return (
		<ThemedView style={styles.container}>
			<View style={styles.header}>
				<ThemedText style={ {color: '#FFFFFF'}}type="title">Chi tiết chuyến</ThemedText>
				<ThemedText style={styles.tripCode}>{trip.trip_code}</ThemedText>
			</View>
			
			{trip.status === 'in_progress' && mapRegion ? (
				<View style={styles.mapContainer}>
					<MapView style={styles.map} initialRegion={mapRegion} region={mapRegion}>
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
						
						{/* GPS Path */}
						{gpsPoints.length > 0 && (
							<Polyline
								coordinates={gpsPoints}
								strokeColor="#F2C94C"
								strokeWidth={4}
							/>
						)}
						
						{/* Current Location */}
						{currentLocation && (
							<Marker
								coordinate={currentLocation}
								title="Vị trí hiện tại"
								pinColor="#FF5555"
							/>
						)}
					</MapView>
					
					<View style={styles.mapOverlay}>
						<View style={styles.mapStats}>
							<View style={styles.statItem}>
								<ThemedText style={styles.statLabel}>Đã đi</ThemedText>
								<ThemedText style={styles.statValue}>{distanceKm.toFixed(1)} km</ThemedText>
							</View>
							<View style={styles.statDivider} />
							<View style={styles.statItem}>
								<ThemedText style={styles.statLabel}>Điểm GPS</ThemedText>
								<ThemedText style={styles.statValue}>{gpsPoints.length}</ThemedText>
							</View>
						</View>
					</View>
				</View>
			) : null}
			
			<ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
				<View style={styles.infoCard}>
					<View style={styles.infoRow}>
						<ThemedText style={styles.label}>Trạng thái</ThemedText>
						<View style={[styles.statusBadge, getStatusStyle(trip.status)]}>
							<ThemedText style={styles.statusText}>{getStatusText(trip.status)}</ThemedText>
						</View>
					</View>
					<View style={styles.divider} />
					<View style={styles.routeSection}>
						<ThemedText style={styles.label}>Tuyến đường</ThemedText>
						<View style={styles.routeBox}>
							<View style={styles.routeItem}>
								<View style={styles.dotOrigin} />
								<ThemedText style={styles.routeText}>{trip.origin_warehouse?.name ?? '—'}</ThemedText>
							</View>
							<View style={styles.routeLine} />
							<View style={styles.routeItem}>
								<View style={styles.dotDestination} />
								<ThemedText style={styles.routeText}>{trip.destination_warehouse?.name ?? '—'}</ThemedText>
							</View>
						</View>
					</View>
					{trip.scheduled_start_time && (
						<>
							<View style={styles.divider} />
							<View style={styles.infoRow}>
								<ThemedText style={styles.label}>Thời gian dự kiến</ThemedText>
								<ThemedText style={styles.value}>
									{new Date(trip.scheduled_start_time).toLocaleString('vi-VN')}
								</ThemedText>
							</View>
						</>
					)}
					{trip.notes && (
						<>
							<View style={styles.divider} />
							<View>
								<ThemedText style={styles.label}>Ghi chú</ThemedText>
								<ThemedText style={styles.notes}>{trip.notes}</ThemedText>
							</View>
						</>
					)}
				</View>

				<View style={styles.actions}>
					{trip.status === 'assigned' ? (
						<>
							<TouchableOpacity onPress={confirmTrip} style={styles.btnPrimary}>
								<ThemedText style={styles.btnPrimaryText}>Xác nhận & Bắt đầu chuyến</ThemedText>
							</TouchableOpacity>
							<ThemedText style={styles.hint}>
								Vị trí của bạn sẽ được gửi tự động mỗi 15 giây
							</ThemedText>
						</>
					) : null}
					{trip.status === 'in_progress' ? (
						<>
							<TouchableOpacity 
								onPress={() => router.push('/(driver)/track')} 
								style={styles.btnTrack}
							>
								<ThemedText style={styles.btnTrackText}>🗺️ Xem bản đồ toàn màn hình</ThemedText>
							</TouchableOpacity>
							<TouchableOpacity 
								onPress={() => router.push(`/(driver)/incidents/new?trip_id=${id}`)} 
								style={styles.btnSecondary}
							>
								<ThemedText style={styles.btnSecondaryText}>⚠️ Báo sự cố</ThemedText>
							</TouchableOpacity>
							<TouchableOpacity onPress={stopTracking} style={styles.btnSuccess}>
								<ThemedText style={styles.btnSuccessText}>✓ Kết thúc chuyến</ThemedText>
							</TouchableOpacity>
							{sending && (
								<View style={styles.trackingIndicator}>
									<View style={styles.trackingDot} />
									<ThemedText style={styles.trackingText}>Đang gửi vị trí mỗi 15s</ThemedText>
								</View>
							)}
						</>
					) : null}
				</View>
			</ScrollView>
		</ThemedView>
	);
}

function getStatusText(status: string) {
	const map: Record<string, string> = {
		assigned: 'Đã giao',
		in_progress: 'Đang thực hiện',
		completed: 'Hoàn thành',
		cancelled: 'Đã hủy',
	};
	return map[status] || status;
}

function getStatusStyle(status: string) {
	const map: Record<string, any> = {
		assigned: { backgroundColor: '#FEF3C7' },
		in_progress: { backgroundColor: '#DBEAFE' },
		completed: { backgroundColor: '#D1FAE5' },
		cancelled: { backgroundColor: '#FEE2E2' },
	};
	return map[status] || {};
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
	tripCode: {
		color: '#F2C94C',
		fontSize: 14,
		fontWeight: '700',
		marginTop: 4,
	},
	mapContainer: {
		height: 300,
		position: 'relative',
	},
	map: {
		flex: 1,
	},
	mapOverlay: {
		position: 'absolute',
		bottom: 16,
		left: 20,
		right: 20,
	},
	mapStats: {
		flexDirection: 'row',
		backgroundColor: 'rgba(26, 26, 26, 0.95)',
		borderRadius: 12,
		padding: 12,
		borderWidth: 1,
		borderColor: '#2D2D2D',
		alignItems: 'center',
		justifyContent: 'space-around',
	},
	statItem: {
		flex: 1,
		alignItems: 'center',
		gap: 4,
	},
	statLabel: {
		fontSize: 11,
		color: '#D1D5DB',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
		fontWeight: '600',
	},
	statValue: {
		fontSize: 16,
		color: '#FFFFFF',
		fontWeight: '700',
	},
	statDivider: {
		width: 1,
		height: 32,
		backgroundColor: '#2D2D2D',
	},
	content: {
		flex: 1,
	},
	contentContainer: {
		padding: 20,
		paddingTop: 8,
		gap: 16,
	},
	infoCard: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: '#2D2D2D',
		gap: 12,
	},
	infoRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	label: {
		fontSize: 13,
		color: '#D1D5DB',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
		fontWeight: '600',
	},
	value: {
		fontSize: 14,
		fontWeight: '600',
		color: '#FFFFFF',
		flex: 1,
		textAlign: 'right',
	},
	statusBadge: {
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 12,
	},
	statusText: {
		fontSize: 11,
		fontWeight: '700',
		color: '#1A1A1A',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	divider: {
		height: 1,
		backgroundColor: '#2D2D2D',
		marginVertical: 4,
	},
	routeSection: {
		gap: 12,
	},
	routeBox: {
		backgroundColor: '#10131A',
		borderRadius: 12,
		padding: 16,
		gap: 8,
	},
	routeItem: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	dotOrigin: {
		width: 12,
		height: 12,
		borderRadius: 6,
		backgroundColor: '#F2C94C',
	},
	dotDestination: {
		width: 12,
		height: 12,
		borderRadius: 6,
		backgroundColor: '#1ED760',
	},
	routeLine: {
		width: 2,
		height: 20,
		backgroundColor: '#2D2D2D',
		marginLeft: 5,
	},
	routeText: {
		fontSize: 15,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	notes: {
		fontSize: 14,
		color: '#E5E7EB',
		marginTop: 8,
		lineHeight: 20,
	},
	actions: {
		gap: 12,
	},
	btnPrimary: {
		backgroundColor: '#F2C94C',
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
	},
	btnPrimaryText: { 
		color: '#1A1A1A', 
		fontWeight: '700',
		fontSize: 15,
	},
	btnTrack: {
		backgroundColor: '#1A1A1A',
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#F2C94C',
	},
	btnTrackText: { 
		color: '#F2C94C', 
		fontWeight: '700',
		fontSize: 15,
	},
	btnSecondary: {
		backgroundColor: '#1A1A1A',
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#F55555',
	},
	btnSecondaryText: { 
		color: '#F55555', 
		fontWeight: '700',
		fontSize: 15,
	},
	btnSuccess: {
		backgroundColor: '#1ED760',
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
	},
	btnSuccessText: { 
		color: '#1A1A1A', 
		fontWeight: '700',
		fontSize: 15,
	},
	hint: {
		fontSize: 12,
		color: '#9CA3AF',
		textAlign: 'center',
		lineHeight: 16,
	},
	trackingIndicator: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		padding: 12,
		backgroundColor: '#1A1A1A',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#1ED760',
	},
	trackingDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: '#1ED760',
	},
	trackingText: {
		fontSize: 13,
		color: '#1ED760',
		fontWeight: '600',
	},
});
