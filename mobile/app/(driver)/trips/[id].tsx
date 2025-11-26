import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { WS_BASE_URL, api } from '@/lib/api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { pathDistanceKm } from '@/utils/geo';
import { FuelStartModal, RefuelModal, FuelEndModal } from '@/components/FuelModals';
import { TripMapWithRoutes } from '@/components/TripMapWithRoutes';
import TripStartModal from '@/components/TripStartModal';
import TripCompleteModal from '@/components/TripCompleteModal';


type TracePoint = { latitude: number; longitude: number; timestamp?: string };
type TabType = 'info' | 'fuel' | 'gps';

export default function TripDetailScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const [trip, setTrip] = useState<any>(null);
	const [sending, setSending] = useState(false);
	const [gpsPoints, setGpsPoints] = useState<TracePoint[]>([]);
	const [currentLocation, setCurrentLocation] = useState<TracePoint | null>(null);
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const wsRef = useRef<WebSocket | null>(null);
	
	// Fuel tracking states
	const [activeTab, setActiveTab] = useState<TabType>('info');
	const [fuelSummary, setFuelSummary] = useState<any>(null);
	const [fuelRecords, setFuelRecords] = useState<any[]>([]);
	const [showFuelStartModal, setShowFuelStartModal] = useState(false);
	const [showRefuelModal, setShowRefuelModal] = useState(false);
	const [showFuelEndModal, setShowFuelEndModal] = useState(false);
	
	// New modal states
	const [showTripStartModal, setShowTripStartModal] = useState(false);
	const [showTripCompleteModal, setShowTripCompleteModal] = useState(false);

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
		
		// Load fuel data
		loadFuelData();
	};
	
	const loadFuelData = async () => {
		try {
			const [summary, records] = await Promise.all([
				api.getTripFuelSummary(id!).catch(() => null),
				api.getTripFuelRecords(id!).catch(() => []),
			]);
			setFuelSummary(summary);
			setFuelRecords(records);
		} catch (error) {
			console.error('Failed to load fuel data:', error);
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

	// Reload trip data when screen is focused
	useFocusEffect(
		useCallback(() => {
			load();
		}, [id])
	);

	useEffect(() => {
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
	}, []);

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

		// Show new trip start modal
		setShowTripStartModal(true);
	};
	
	const handleFuelStart = async (data: any) => {
		await api.startTripFuel(id!, data);
		await load();
		Alert.alert('Thành công', 'Đã ghi nhận nhiên liệu ban đầu');
		
		// Now start GPS tracking
		startGpsTracking();
	};
	
	const startGpsTracking = async () => {
		// Trip status already updated by fuel-start endpoint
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
		// Show new trip complete modal
		setShowTripCompleteModal(true);
	};
	
	const handleTripStartSuccess = () => {
		setShowTripStartModal(false);
		// Refresh trip data and start GPS tracking
		load();
		startGpsTracking();
	};
	
	const handleTripCompleteSuccess = () => {
		setShowTripCompleteModal(false);
		// Stop GPS tracking
		if (intervalRef.current) {
			clearInterval(intervalRef.current);
			intervalRef.current = null;
		}
		if (wsRef.current) {
			wsRef.current.close();
			wsRef.current = null;
		}
		setSending(false);
		// Navigate back
		router.replace('/(driver)/trips');
	};
	
	const handleFuelEnd = async (data: any) => {
		// Stop GPS tracking
		if (intervalRef.current) {
			clearInterval(intervalRef.current);
			intervalRef.current = null;
		}
		if (wsRef.current) {
			wsRef.current.close();
			wsRef.current = null;
		}
		setSending(false);
		
		// Submit fuel end (this will also complete the trip)
		await api.endTripFuel(id!, data);
		await load();
		
		Alert.alert('Hoàn tất', 'Đã kết thúc chuyến đi và ghi nhận nhiên liệu.');
		router.back();
	};
	
	const handleRefuel = async (data: any) => {
		await api.refuelDuringTrip(id!, data);
		await loadFuelData();
		Alert.alert('Thành công', 'Đã ghi nhận đổ xăng');
	};

	if (!trip) {
		return (
			<ThemedView style={styles.center}>
				<ThemedText>Đang tải...</ThemedText>
			</ThemedView>
		);
	}

	const confirmTrip = async () => {
		Alert.alert(
			'Xác nhận chuyến đi',
			'Bạn có sẵn sàng nhận chuyến này không?',
			[
				{ text: 'Hủy', style: 'cancel' },
				{
					text: 'Xác nhận',
					onPress: async () => {
						try {
							// Call API to accept trip
							await api.acceptTrip(id!);
							await load(); // Reload trip data
							
							Alert.alert(
								'Đã chấp nhận chuyến',
								'Bạn có muốn bắt đầu chuyến đi ngay bây giờ không?',
								[
									{ text: 'Để sau', style: 'cancel' },
									{ text: 'Bắt đầu ngay', onPress: startTracking },
								]
							);
						} catch (error: any) {
							Alert.alert('Lỗi', error.message || 'Không thể chấp nhận chuyến');
						}
					},
				},
			]
		);
	};

	const renderFuelTab = () => {
		if (!fuelSummary) {
			return (
				<View style={styles.emptyState}>
					<ThemedText style={styles.emptyText}>⛽</ThemedText>
					<ThemedText style={styles.emptyTitle}>Chưa có dữ liệu nhiên liệu</ThemedText>
					<ThemedText style={styles.emptyHint}>
						Bắt đầu chuyến để ghi nhận nhiên liệu
					</ThemedText>
				</View>
			);
		}

		return (
			<ScrollView style={styles.fuelContent} contentContainerStyle={styles.fuelContainer}>
				{/* Fuel Summary Card */}
				<View style={styles.fuelCard}>
					<ThemedText style={styles.fuelCardTitle}>Tổng quan nhiên liệu</ThemedText>
					
					<View style={styles.fuelStats}>
						<View style={styles.fuelStatRow}>
							<View style={styles.fuelStatItem}>
								<ThemedText style={styles.fuelStatLabel}>Ban đầu</ThemedText>
								<ThemedText style={styles.fuelStatValue}>
									{fuelSummary.fuel_start?.toFixed(1) || '—'} L
								</ThemedText>
							</View>
							<View style={styles.fuelStatItem}>
								<ThemedText style={styles.fuelStatLabel}>Còn lại</ThemedText>
								<ThemedText style={styles.fuelStatValue}>
									{fuelSummary.fuel_end?.toFixed(1) || '—'} L
								</ThemedText>
							</View>
						</View>
						
						<View style={styles.fuelStatRow}>
							<View style={styles.fuelStatItem}>
								<ThemedText style={styles.fuelStatLabel}>Đã đổ</ThemedText>
								<ThemedText style={[styles.fuelStatValue, { color: '#F2C94C' }]}>
									{fuelSummary.total_refueled?.toFixed(1) || '0'} L
								</ThemedText>
							</View>
							<View style={styles.fuelStatItem}>
								<ThemedText style={styles.fuelStatLabel}>Tiêu thụ</ThemedText>
								<ThemedText style={[styles.fuelStatValue, { color: '#F55555' }]}>
									{fuelSummary.fuel_consumed?.toFixed(1) || '—'} L
								</ThemedText>
							</View>
						</View>
						
						{fuelSummary.fuel_efficiency && (
							<View style={styles.fuelStatRow}>
								<View style={styles.fuelStatItem}>
									<ThemedText style={styles.fuelStatLabel}>Hiệu suất</ThemedText>
									<ThemedText style={[styles.fuelStatValue, { color: '#1ED760' }]}>
										{fuelSummary.fuel_efficiency.toFixed(2)} km/L
									</ThemedText>
								</View>
								<View style={styles.fuelStatItem}>
									<ThemedText style={styles.fuelStatLabel}>Chi phí/km</ThemedText>
									<ThemedText style={styles.fuelStatValue}>
										{fuelSummary.cost_per_km?.toFixed(0) || '—'} đ
									</ThemedText>
								</View>
							</View>
						)}
					</View>
					
					{fuelSummary.anomaly_detected && (
						<View style={styles.anomalyBanner}>
							<ThemedText style={styles.anomalyText}>
								⚠️ {fuelSummary.anomaly_reason || 'Phát hiện bất thường'}
							</ThemedText>
						</View>
					)}
				</View>

				{/* Fuel Timeline */}
				<View style={styles.fuelCard}>
					<ThemedText style={styles.fuelCardTitle}>Lịch sử nhiên liệu</ThemedText>
					
					{fuelRecords.length === 0 ? (
						<ThemedText style={styles.emptyHint}>Chưa có bản ghi nào</ThemedText>
					) : (
						<View style={styles.timeline}>
							{fuelRecords.map((record, index) => (
								<View key={record.id} style={styles.timelineItem}>
									<View style={styles.timelineDot} />
									{index < fuelRecords.length - 1 && <View style={styles.timelineLine} />}
									
									<View style={styles.timelineContent}>
										<View style={styles.timelineHeader}>
											<ThemedText style={styles.timelineType}>
												{record.record_type === 'start' && '🏁 Bắt đầu'}
												{record.record_type === 'refuel' && '⛽ Đổ xăng'}
												{record.record_type === 'end' && '🏁 Kết thúc'}
											</ThemedText>
											<ThemedText style={styles.timelineTime}>
												{new Date(record.created_at).toLocaleString('vi-VN', {
													hour: '2-digit',
													minute: '2-digit',
													day: '2-digit',
													month: '2-digit',
												})}
											</ThemedText>
										</View>
										
										{record.fuel_amount && (
											<ThemedText style={styles.timelineDetail}>
												Lượng: {record.fuel_amount.toFixed(1)} lít
											</ThemedText>
										)}
										{record.fuel_cost && (
											<ThemedText style={styles.timelineDetail}>
												Chi phí: {record.fuel_cost.toLocaleString('vi-VN')} đ
											</ThemedText>
										)}
										{record.station_name && (
											<ThemedText style={styles.timelineDetail}>
												Trạm: {record.station_name}
											</ThemedText>
										)}
										{record.notes && (
											<ThemedText style={styles.timelineNotes}>
												{record.notes}
											</ThemedText>
										)}
									</View>
								</View>
							))}
						</View>
					)}
				</View>

				{/* Action Buttons */}
				{trip.status === 'in_progress' && (
					<View style={styles.fuelActions}>
						<TouchableOpacity
							style={styles.btnRefuel}
							onPress={() => setShowRefuelModal(true)}
						>
							<ThemedText style={styles.btnRefuelText}>⛽ Đổ xăng</ThemedText>
						</TouchableOpacity>
					</View>
				)}
			</ScrollView>
		);
	};

	return (
		<ThemedView style={styles.container}>
			<View style={styles.header}>
				<ThemedText style={ {color: '#FFFFFF'}}type="title">Chi tiết chuyến</ThemedText>
				<ThemedText style={styles.tripCode}>{trip.trip_code}</ThemedText>
			</View>
			
			{/* Tabs */}
			<View style={styles.tabs}>
				<TouchableOpacity
					style={[styles.tab, activeTab === 'info' && styles.tabActive]}
					onPress={() => setActiveTab('info')}
				>
					<ThemedText style={[styles.tabText, activeTab === 'info' && styles.tabTextActive]}>
						Thông tin
					</ThemedText>
				</TouchableOpacity>
				<TouchableOpacity
					style={[styles.tab, activeTab === 'fuel' && styles.tabActive]}
					onPress={() => setActiveTab('fuel')}
				>
					<ThemedText style={[styles.tabText, activeTab === 'fuel' && styles.tabTextActive]}>
						Nhiên liệu
					</ThemedText>
				</TouchableOpacity>
				{trip.status === 'in_progress' && (
					<TouchableOpacity
						style={[styles.tab, activeTab === 'gps' && styles.tabActive]}
						onPress={() => setActiveTab('gps')}
					>
						<ThemedText style={[styles.tabText, activeTab === 'gps' && styles.tabTextActive]}>
							GPS
						</ThemedText>
					</TouchableOpacity>
				)}
			</View>
			
			{/* Tab Content */}
			{activeTab === 'fuel' && renderFuelTab()}
			
			{activeTab === 'gps' && trip.status === 'in_progress' && mapRegion ? (
				<View style={styles.mapContainer}>
					<TripMapWithRoutes
						currentLocation={currentLocation}
						originWarehouse={trip.origin_warehouse}
						destinationWarehouse={trip.destination_warehouse}
						gpsPoints={gpsPoints}
						region={mapRegion}
					/>
					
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
			
			{activeTab === 'info' && (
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
					{trip.status === 'pending_acceptance' ? (
						<>
							<TouchableOpacity onPress={confirmTrip} style={styles.btnPrimary}>
								<ThemedText style={styles.btnPrimaryText}>✓ Chấp nhận chuyến</ThemedText>
							</TouchableOpacity>
							<ThemedText style={styles.hint}>
								Vui lòng xác nhận chuyến đi này
							</ThemedText>
						</>
					) : null}
					{trip.status === 'assigned' ? (
						<>
							<TouchableOpacity onPress={startTracking} style={styles.btnPrimary}>
								<ThemedText style={styles.btnPrimaryText}>🚀 Bắt đầu chuyến</ThemedText>
							</TouchableOpacity>
							<ThemedText style={styles.hint}>
								Ghi nhận nhiên liệu và chứng từ lấy hàng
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
								onPress={async () => {
									try {
										console.log('Opening chat for trip:', id);
										const { useChatStore } = await import('@/store/chat');
										const room = await useChatStore.getState().fetchRoomForTrip(id!);
										console.log('Room fetched:', room);
										if (room) {
											router.push(`/(driver)/chat/${room.id}` as any);
										} else {
											Alert.alert('Lỗi', 'Không thể tạo phòng chat. Vui lòng thử lại.');
										}
									} catch (error: any) {
										console.error('Chat error:', error);
										Alert.alert('Lỗi', error.message || 'Không thể mở chat');
									}
								}} 
								style={styles.btnChat}
							>
								<ThemedText style={styles.btnChatText}>💬 Chat với quản lý</ThemedText>
							</TouchableOpacity>
							<TouchableOpacity 
								onPress={() => router.push(`/(driver)/incidents/new?trip_id=${id}`)} 
								style={styles.btnSecondary}
							>
								<ThemedText style={styles.btnSecondaryText}>⚠️ Báo sự cố</ThemedText>
							</TouchableOpacity>
							<TouchableOpacity 
								onPress={() => setShowRefuelModal(true)} 
								style={styles.btnRefuel}
							>
								<ThemedText style={styles.btnRefuelText}>⛽ Đổ xăng</ThemedText>
							</TouchableOpacity>
							<TouchableOpacity onPress={stopTracking} style={styles.btnSuccess}>
								<ThemedText style={styles.btnSuccessText}>✓ Hoàn thành chuyến</ThemedText>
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
			)}
			
			{/* Fuel Modals */}
			<FuelStartModal
				visible={showFuelStartModal}
				onClose={() => setShowFuelStartModal(false)}
				onSubmit={handleFuelStart}
			/>
			<RefuelModal
				visible={showRefuelModal}
				onClose={() => setShowRefuelModal(false)}
				onSubmit={handleRefuel}
			/>
			<FuelEndModal
				visible={showFuelEndModal}
				onClose={() => setShowFuelEndModal(false)}
				onSubmit={handleFuelEnd}
			/>
			
			{/* New Trip Modals */}
			<TripStartModal
				visible={showTripStartModal}
				tripId={id!}
				onClose={() => setShowTripStartModal(false)}
				onSuccess={handleTripStartSuccess}
			/>
			<TripCompleteModal
				visible={showTripCompleteModal}
				tripId={id!}
				onClose={() => setShowTripCompleteModal(false)}
				onSuccess={handleTripCompleteSuccess}
			/>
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
	btnPOD: {
		backgroundColor: '#1A1A1A',
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#3B82F6',
	},
	btnPODText: { 
		color: '#3B82F6', 
		fontWeight: '700',
		fontSize: 15,
	},
	btnPODDelivery: {
		backgroundColor: '#1A1A1A',
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#10B981',
	},
	btnPODDeliveryText: { 
		color: '#10B981', 
		fontWeight: '700',
		fontSize: 15,
	},
	btnChat: {
		backgroundColor: '#1A1A1A',
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#2563eb',
	},
	btnChatText: { 
		color: '#2563eb', 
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
	// Tabs
	tabs: {
		flexDirection: 'row',
		backgroundColor: '#1A1A1A',
		borderBottomWidth: 1,
		borderBottomColor: '#2D2D2D',
	},
	tab: {
		flex: 1,
		paddingVertical: 16,
		alignItems: 'center',
		borderBottomWidth: 2,
		borderBottomColor: 'transparent',
	},
	tabActive: {
		borderBottomColor: '#F2C94C',
	},
	tabText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#9CA3AF',
	},
	tabTextActive: {
		color: '#F2C94C',
	},
	// Fuel Tab
	fuelContent: {
		flex: 1,
	},
	fuelContainer: {
		padding: 20,
		gap: 16,
	},
	fuelCard: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: '#2D2D2D',
		gap: 16,
	},
	fuelCardTitle: {
		fontSize: 15,
		fontWeight: '700',
		color: '#FFFFFF',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	fuelStats: {
		gap: 12,
	},
	fuelStatRow: {
		flexDirection: 'row',
		gap: 12,
	},
	fuelStatItem: {
		flex: 1,
		backgroundColor: '#10131A',
		borderRadius: 12,
		padding: 12,
		alignItems: 'center',
		gap: 4,
	},
	fuelStatLabel: {
		fontSize: 11,
		color: '#9CA3AF',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
		fontWeight: '600',
	},
	fuelStatValue: {
		fontSize: 18,
		color: '#FFFFFF',
		fontWeight: '700',
	},
	anomalyBanner: {
		backgroundColor: '#FEF3C7',
		borderRadius: 12,
		padding: 12,
	},
	anomalyText: {
		fontSize: 13,
		color: '#92400E',
		fontWeight: '600',
		textAlign: 'center',
	},
	timeline: {
		gap: 0,
	},
	timelineItem: {
		flexDirection: 'row',
		position: 'relative',
	},
	timelineDot: {
		width: 12,
		height: 12,
		borderRadius: 6,
		backgroundColor: '#F2C94C',
		marginTop: 4,
		zIndex: 2,
	},
	timelineLine: {
		position: 'absolute',
		left: 5.5,
		top: 16,
		bottom: -16,
		width: 1,
		backgroundColor: '#2D2D2D',
		zIndex: 1,
	},
	timelineContent: {
		flex: 1,
		marginLeft: 12,
		paddingBottom: 16,
		gap: 4,
	},
	timelineHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	timelineType: {
		fontSize: 14,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	timelineTime: {
		fontSize: 12,
		color: '#9CA3AF',
	},
	timelineDetail: {
		fontSize: 13,
		color: '#D1D5DB',
	},
	timelineNotes: {
		fontSize: 12,
		color: '#9CA3AF',
		fontStyle: 'italic',
		marginTop: 4,
	},
	fuelActions: {
		gap: 12,
	},
	btnRefuel: {
		backgroundColor: '#F2C94C',
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
	},
	btnRefuelText: {
		color: '#1A1A1A',
		fontSize: 15,
		fontWeight: '700',
	},
	emptyState: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		padding: 40,
	},
	emptyText: {
		fontSize: 48,
		marginBottom: 16,
	},
	emptyTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#FFFFFF',
		marginBottom: 8,
	},
	emptyHint: {
		fontSize: 14,
		color: '#9CA3AF',
		textAlign: 'center',
	},
});
