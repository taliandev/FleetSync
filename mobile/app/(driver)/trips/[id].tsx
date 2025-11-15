import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, router } from 'expo-router';
import * as Location from 'expo-location';
import { WS_BASE_URL, api } from '@/lib/api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TripDetailScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const [trip, setTrip] = useState<any>(null);
	const [sending, setSending] = useState(false);
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const wsRef = useRef<WebSocket | null>(null);
	const scheme = useColorScheme() ?? 'light';

	const load = async () => {
		const res = await api.getTrip(id!);
		setTrip(res);
	};

	useEffect(() => {
		load();
		return () => {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
				intervalRef.current = null;
			}
			if (wsRef.current) {
				wsRef.current.close();
				wsRef.current = null;
			}
		};
	}, [id]);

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

	return (
		<ThemedView style={{ flex: 1, padding: 16 }}>
			<ThemedText type="title">Chi tiết chuyến</ThemedText>
			<View style={{ height: 12 }} />
			<ThemedText>Trạng thái: {trip.status}</ThemedText>
			<ThemedText>
				{trip.origin_warehouse?.name ?? 'Kho đi'} → {trip.destination_warehouse?.name ?? 'Kho đến'}
			</ThemedText>
			<View style={{ flex: 1 }} />
			<View style={{ gap: 12 }}>
				{trip.status === 'assigned' ? (
					<TouchableOpacity onPress={startTracking} style={[styles.btn, { backgroundColor: Colors[scheme].tint }]}>
						<ThemedText style={styles.btnText}>Bắt đầu chuyến</ThemedText>
					</TouchableOpacity>
				) : null}
				{trip.status === 'in_progress' ? (
					<>
						<TouchableOpacity onPress={() => router.push(`/(driver)/incidents/new?trip_id=${id}`)} style={[styles.btn, styles.outline]}>
							<ThemedText style={styles.btnTextDark}>Báo sự cố</ThemedText>
						</TouchableOpacity>
						<TouchableOpacity onPress={stopTracking} style={[styles.btn, { backgroundColor: '#1ED760' }]}>
							<ThemedText style={styles.btnText}>Kết thúc chuyến</ThemedText>
						</TouchableOpacity>
						<ThemedText>{sending ? 'Đang gửi vị trí mỗi 15s…' : ''}</ThemedText>
					</>
				) : null}
			</View>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
	btn: {
		padding: 14,
		borderRadius: 12,
		alignItems: 'center',
	},
	btnText: { color: '#1A1A1A', fontWeight: '700' },
	btnTextDark: { color: '#111', fontWeight: '700' },
	outline: {
		borderWidth: 1,
		borderColor: '#2D2D2D',
		backgroundColor: '#FFFFFF',
	},
});


