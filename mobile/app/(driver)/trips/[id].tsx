import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import * as Location from 'expo-location';
import { api } from '@/lib/api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TripDetailScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const [trip, setTrip] = useState<any>(null);
	const [sending, setSending] = useState(false);
	const intervalRef = useRef<NodeJS.Timer | null>(null);
	const scheme = useColorScheme() ?? 'light';

	const load = async () => {
		const res = await api.getTrip(id!);
		setTrip(res);
	};

	useEffect(() => {
		load();
		return () => {
			if (intervalRef.current) clearInterval(intervalRef.current);
		};
	}, [id]);

	const startTracking = async () => {
		const { status } = await Location.requestForegroundPermissionsAsync();
		if (status !== 'granted') {
			Alert.alert('Yêu cầu quyền', 'Cần cấp quyền vị trí để bắt đầu chuyến.');
			return;
		}
		await api.updateTripStatus(id!, 'in_progress');
		setTrip({ ...trip, status: 'in_progress' });
		setSending(true);
		intervalRef.current = setInterval(async () => {
			try {
				const enabled = await Location.hasServicesEnabledAsync();
				if (!enabled) {
					throw new Error('Current location is unavailable. Make sure that location services are enabled');
				}
				const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced, mayShowUserSettingsDialog: true });
				await api.postGpsLocation({
					trip_id: id!,
					latitude: pos.coords.latitude,
					longitude: pos.coords.longitude,
					speed: pos.coords.speed ?? undefined,
					heading: pos.coords.heading ?? undefined,
					accuracy: pos.coords.accuracy ?? undefined,
				});
			} catch (e: any) {
				if (intervalRef.current) clearInterval(intervalRef.current);
				setSending(false);
				Alert.alert('Lỗi', e?.message || 'Không thể lấy vị trí hiện tại. Vui lòng bật GPS.');
			}
		}, 10000);
	};

	const stopTracking = async () => {
		if (intervalRef.current) clearInterval(intervalRef.current);
		setSending(false);
		await api.updateTripStatus(id!, 'completed');
		setTrip({ ...trip, status: 'completed' });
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
						<ThemedText>{sending ? 'Đang gửi vị trí mỗi 10s…' : ''}</ThemedText>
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


