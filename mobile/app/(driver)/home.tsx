import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
	ActivityIndicator,
	ScrollView,
	StyleSheet,
	View,
	TouchableOpacity,
	RefreshControl,
	Modal,
	TextInput,
	Alert,
} from 'react-native';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { pathDistanceKm } from '@/utils/geo';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '@/store/auth';
import { Picker } from '@react-native-picker/picker';
import SOSButton from '@/components/SOSButton';
import useSOS from '@/store/sos';
import InvoiceScannerModal from '@/components/InvoiceScannerModal';

type TracePoint = { latitude: number; longitude: number; timestamp?: string };

export default function DriverHome() {
	const { user } = useAuth();
	const [trip, setTrip] = useState<any | null>(null);
	const [points, setPoints] = useState<TracePoint[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [showRejectModal, setShowRejectModal] = useState(false);
	const [rejectCategory, setRejectCategory] = useState('');
	const [rejectReason, setRejectReason] = useState('');
	const [submitting, setSubmitting] = useState(false);
	const [showInvoiceScanner, setShowInvoiceScanner] = useState(false);
	const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);



	const lastUpdate = useMemo(() => {
		const latest = points[points.length - 1];
		return latest?.timestamp ? new Date(latest.timestamp) : undefined;
	}, [points]);

	const distanceKm = useMemo(() => pathDistanceKm(points), [points]);

	async function loadCurrentTrip() {
		try {
			// Get pending_acceptance, assigned and in_progress trips
			const [pendingTrips, assignedTrips, inProgressTrips] = await Promise.all([
				api.getMyTrips({ status: 'pending_acceptance' }).catch(() => []),
				api.getMyTrips({ status: 'assigned' }).catch(() => []),
				api.getMyTrips({ status: 'in_progress' }).catch(() => [])
			]);
			
			// Prioritize: in_progress > assigned > pending_acceptance
			const allTrips = [
				...(Array.isArray(inProgressTrips) ? inProgressTrips : []),
				...(Array.isArray(assignedTrips) ? assignedTrips : []),
				...(Array.isArray(pendingTrips) ? pendingTrips : [])
			];
			const t = allTrips[0] ?? null;
			
			if (!t) {
				setTrip(null);
				setPoints([]);
				setLoading(false);
				return;
			}
			setTrip(t);
			
			// Only load GPS points if trip is in progress
			if (t.status === 'in_progress') {
				const gps = await api.getTripLocations(t.id);
				setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude, timestamp: g.created_at })));
			} else {
				setPoints([]);
			}
		} catch (error) {
			console.error('Failed to load trip:', error);
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	}

	const { startLocationTracking, stopLocationTracking, startAccelerometerMonitoring, stopAccelerometerMonitoring } = useSOS();

	useEffect(() => {
		setLoading(true);
		loadCurrentTrip();
		
		// Start SOS tracking
		startLocationTracking();
		startAccelerometerMonitoring();
		
		return () => {
			if (timerRef.current) clearInterval(timerRef.current as any);
			stopLocationTracking();
			stopAccelerometerMonitoring();
		};
	}, []);

	useFocusEffect(
		React.useCallback(() => {
			loadCurrentTrip();
			return () => {};
		}, [])
	);

	useEffect(() => {
		// Only poll GPS if trip is in progress
		if (!trip || trip.status !== 'in_progress') return;
		
		timerRef.current = setInterval(async () => {
			const gps = await api.getTripLocations(trip.id);
			setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude, timestamp: g.created_at })));
		}, 15000);
		return () => {
			if (timerRef.current) clearInterval(timerRef.current as any);
		};
	}, [trip?.id, trip?.status]);

	const onRefresh = () => {
		setRefreshing(true);
		loadCurrentTrip();
	};

	const handleAcceptTrip = async () => {
		if (!trip) return;
		
		Alert.alert(
			'Xác nhận chấp nhận',
			'Bạn có chắc muốn chấp nhận chuyến đi này?',
			[
				{ text: 'Hủy', style: 'cancel' },
				{
					text: 'Chấp nhận',
					onPress: async () => {
						setSubmitting(true);
						try {
							await api.acceptTrip(trip.id);
							Alert.alert('Thành công', 'Đã chấp nhận chuyến đi');
							loadCurrentTrip();
						} catch (error) {
							Alert.alert('Lỗi', 'Không thể chấp nhận chuyến đi');
						} finally {
							setSubmitting(false);
						}
					}
				}
			]
		);
	};

	const handleRequestRejection = async () => {
		if (!trip) return;
		
		if (!rejectCategory) {
			Alert.alert('Lỗi', 'Vui lòng chọn danh mục từ chối');
			return;
		}
		
		if (rejectReason.trim().length < 10) {
			Alert.alert('Lỗi', 'Lý do từ chối phải có ít nhất 10 ký tự');
			return;
		}

		setSubmitting(true);
		try {
			await api.requestRejection(trip.id, rejectCategory, rejectReason.trim());
			Alert.alert('Thành công', 'Đã gửi yêu cầu từ chối. Chờ manager phê duyệt.');
			setShowRejectModal(false);
			setRejectCategory('');
			setRejectReason('');
			loadCurrentTrip();
		} catch (error) {
			Alert.alert('Lỗi', 'Không thể gửi yêu cầu từ chối');
		} finally {
			setSubmitting(false);
		}
	};

	const handleRefuelScan = async (data: any) => {
		try {
			console.log('📝 [Home] Received invoice data:', JSON.stringify(data, null, 2));
			
			// Create refuel record with scanned data (map from snake_case)
			const refuelData = {
				trip_id: trip.id,
				fuel_amount: data.fuel_quantity || 0,
				fuel_cost: data.total_amount || 0,
				price_per_liter: data.unit_price || 0,
				station_name: data.station_name || '',
				receipt_photo_url: data.imageUri || '',
			};
			
			console.log('📤 [Home] Sending refuel data:', JSON.stringify(refuelData, null, 2));
			
			await api.createFuelRecord(refuelData);
			
			Alert.alert(
				'Thành công',
				`Đã ghi nhận đổ xăng:\n` +
				`Số lít: ${data.fuel_quantity || 'N/A'} lít\n` +
				`Tổng tiền: ${data.total_amount?.toLocaleString() || 'N/A'} VND\n` +
				`Đơn giá: ${data.unit_price?.toLocaleString() || 'N/A'} VND/lít`
			);
			
			setShowInvoiceScanner(false);
		} catch (error: any) {
			Alert.alert('Lỗi', error.message || 'Không thể ghi nhận đổ xăng');
		}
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

				{/* SOS Button */}
				<SOSButton />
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
					<View style={[
						styles.statusBadge, 
						trip.status === 'pending_acceptance' && { backgroundColor: 'rgba(251, 191, 36, 0.1)' },
						trip.status === 'assigned' && { backgroundColor: 'rgba(34, 197, 94, 0.1)' }
					]}>
						<View style={[
							styles.statusDot, 
							trip.status === 'pending_acceptance' && { backgroundColor: '#FBB024' },
							trip.status === 'assigned' && { backgroundColor: '#22C55E' }
						]} />
						<ThemedText style={[
							styles.statusText, 
							trip.status === 'pending_acceptance' && { color: '#FBB024' },
							trip.status === 'assigned' && { color: '#22C55E' }
						]}>
							{trip.status === 'pending_acceptance' ? 'Chờ xác nhận' : 
							 trip.status === 'assigned' ? 'Đã nhận chuyến' : 'Đang vận chuyển'}
						</ThemedText>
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
						<ThemedText style={[styles.statValue, { fontSize: 16 }]}>
							{trip.status === 'assigned' ? 'Chờ bắt đầu' : 'Đang chạy'}
						</ThemedText>
					</View>
				</View>

				{/* Quick Actions */}
				<View style={styles.quickActions}>
					<ThemedText style={styles.sectionTitle}>
						{trip.status === 'pending_acceptance' ? 'Xác nhận chuyến đi' : 'Thao tác nhanh'}
					</ThemedText>
					
					{trip.status === 'pending_acceptance' ? (
						<View style={styles.acceptRejectContainer}>
							<TouchableOpacity 
								style={[styles.actionButton, styles.acceptButton]}
								onPress={handleAcceptTrip}
								disabled={submitting}
							>
								<ThemedText style={styles.acceptButtonText}>
									{submitting ? 'Đang xử lý...' : '✓ Chấp nhận'}
								</ThemedText>
							</TouchableOpacity>
							<TouchableOpacity 
								style={[styles.actionButton, styles.rejectButton]}
								onPress={() => setShowRejectModal(true)}
								disabled={submitting}
							>
								<ThemedText style={styles.rejectButtonText}>✗ Từ chối</ThemedText>
							</TouchableOpacity>
						</View>
					) : (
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
							{trip.status === 'in_progress' && (
								<TouchableOpacity 
									style={[styles.actionCard, styles.refuelCard]}
									onPress={() => setShowInvoiceScanner(true)}
								>
									<ThemedText style={styles.actionIcon}>⛽</ThemedText>
									<ThemedText style={styles.actionText}>Đổ xăng</ThemedText>
								</TouchableOpacity>
							)}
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
					)}
				</View>

				{/* Notes if any */}
				{trip.notes && (
					<View style={styles.notesCard}>
						<ThemedText style={styles.notesTitle}>Ghi chú</ThemedText>
						<ThemedText style={styles.notesText}>{trip.notes}</ThemedText>
					</View>
				)}
			</ScrollView>

			{/* Reject Modal */}
			<Modal
				visible={showRejectModal}
				transparent
				animationType="slide"
				onRequestClose={() => setShowRejectModal(false)}
			>
				<View style={styles.modalOverlay}>
					<View style={styles.modalContent}>
						<ThemedText style={styles.modalTitle}>Từ chối chuyến đi</ThemedText>
						<ThemedText style={styles.modalSubtitle}>
							Chọn danh mục và nhập lý do từ chối (tối thiểu 10 ký tự)
						</ThemedText>
						
						{/* Category Picker */}
						<View style={styles.pickerContainer}>
							<ThemedText style={styles.pickerLabel}>Danh mục từ chối</ThemedText>
							<View style={styles.pickerWrapper}>
								<Picker
									selectedValue={rejectCategory}
									onValueChange={(value) => setRejectCategory(value)}
									style={styles.picker}
									dropdownIconColor="#F2C94C"
								>
									<Picker.Item label="-- Chọn danh mục --" value="" color="#6B7280" />
									<Picker.Item label="🔧 Xe hỏng" value="vehicle_issue" color="#FFFFFF" />
									<Picker.Item label="🏥 Ốm/sự cố cá nhân" value="personal_issue" color="#FFFFFF" />
									<Picker.Item label="⏰ Quá tải thời gian lái xe" value="overtime_violation" color="#FFFFFF" />
									<Picker.Item label="🚫 Chưa có phép vào địa bàn" value="restricted_area" color="#FFFFFF" />
									<Picker.Item label="📝 Lý do khác" value="other" color="#FFFFFF" />
								</Picker>
							</View>
						</View>

						{/* Reason Input */}
						<View style={styles.inputContainer}>
							<ThemedText style={styles.inputLabel}>Chi tiết lý do</ThemedText>
							<TextInput
								style={styles.modalInput}
								placeholder="Nhập chi tiết lý do từ chối..."
								placeholderTextColor="#6B7280"
								value={rejectReason}
								onChangeText={setRejectReason}
								multiline
								numberOfLines={4}
								textAlignVertical="top"
							/>
							<ThemedText style={styles.modalCharCount}>
								{rejectReason.length}/10 ký tự
							</ThemedText>
						</View>

						<View style={styles.modalActions}>
							<TouchableOpacity
								style={[styles.modalButton, styles.modalCancelButton]}
								onPress={() => {
									setShowRejectModal(false);
									setRejectCategory('');
									setRejectReason('');
								}}
								disabled={submitting}
							>
								<ThemedText style={styles.modalCancelText}>Hủy</ThemedText>
							</TouchableOpacity>
							<TouchableOpacity
								style={[styles.modalButton, styles.modalConfirmButton]}
								onPress={handleRequestRejection}
								disabled={submitting || !rejectCategory || rejectReason.trim().length < 10}
							>
								<ThemedText style={styles.modalConfirmText}>
									{submitting ? 'Đang xử lý...' : 'Gửi yêu cầu'}
								</ThemedText>
							</TouchableOpacity>
						</View>
					</View>
				</View>
			</Modal>

			{/* Invoice Scanner Modal */}
			<InvoiceScannerModal
				visible={showInvoiceScanner}
				onClose={() => setShowInvoiceScanner(false)}
				onSuccess={handleRefuelScan}
				onError={(error) => Alert.alert('Lỗi quét hóa đơn', error)}
			/>

			{/* SOS Button */}
			<SOSButton />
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
	refuelCard: {
		borderColor: '#F2C94C',
		borderWidth: 2,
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
		padding:64,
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
	acceptRejectContainer: {
		gap: 12,
		marginTop: 12,
	},
	actionButton: {
		paddingVertical: 16,
		paddingHorizontal: 24,
		borderRadius: 12,
		alignItems: 'center',
		justifyContent: 'center',
	},
	acceptButton: {
		backgroundColor: '#22C55E',
	},
	rejectButton: {
		backgroundColor: 'rgba(239, 68, 68, 0.15)',
		borderWidth: 1,
		borderColor: '#EF4444',
	},
	acceptButtonText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '700',
		letterSpacing: 0.5,
	},
	rejectButtonText: {
		color: '#EF4444',
		fontSize: 16,
		fontWeight: '700',
		letterSpacing: 0.5,
	},
	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.7)',
		justifyContent: 'center',
		alignItems: 'center',
		padding: 20,
	},
	modalContent: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 24,
		width: '100%',
		maxWidth: 400,
		borderWidth: 1,
		borderColor: '#2D2D2D',
		gap: 16,
	},
	modalTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	modalSubtitle: {
		fontSize: 14,
		color: '#9CA3AF',
		lineHeight: 20,
	},
	pickerContainer: {
		gap: 8,
	},
	pickerLabel: {
		fontSize: 13,
		fontWeight: '600',
		color: '#F2C94C',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	pickerWrapper: {
		backgroundColor: '#0A0A0A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 12,
		overflow: 'hidden',
	},
	picker: {
		color: '#FFFFFF',
		backgroundColor: '#0A0A0A',
	},
	inputContainer: {
		gap: 8,
	},
	inputLabel: {
		fontSize: 13,
		fontWeight: '600',
		color: '#F2C94C',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	modalInput: {
		backgroundColor: '#0A0A0A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 12,
		padding: 12,
		color: '#FFFFFF',
		fontSize: 14,
		minHeight: 100,
	},
	modalCharCount: {
		fontSize: 12,
		color: '#6B7280',
		textAlign: 'right',
	},
	modalActions: {
		flexDirection: 'row',
		gap: 12,
		marginTop: 8,
	},
	modalButton: {
		flex: 1,
		paddingVertical: 12,
		paddingHorizontal: 16,
		borderRadius: 12,
		alignItems: 'center',
		justifyContent: 'center',
	},
	modalCancelButton: {
		backgroundColor: '#2D2D2D',
	},
	modalConfirmButton: {
		backgroundColor: '#EF4444',
	},
	modalCancelText: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600',
	},
	modalConfirmText: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '700',
	},
});
