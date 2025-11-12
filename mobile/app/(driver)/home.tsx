import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { router } from 'expo-router';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { api } from '@/lib/api';
import { pathDistanceKm } from '@/utils/geo';
import { useFocusEffect } from '@react-navigation/native';

export default function DriverHome() {
	const scheme = useColorScheme() ?? 'light';
	const [trip, setTrip] = useState<any | null>(null);
	const [points, setPoints] = useState<{ latitude: number; longitude: number }[]>([]);
	const [loading, setLoading] = useState(true);
	const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

	const region: any | null = useMemo(() => {
		if (points.length === 0) return null;
		const p = points[points.length - 1];
		return { latitude: p.latitude, longitude: p.longitude, latitudeDelta: 0.05, longitudeDelta: 0.05 };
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
		setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude })));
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
			setPoints(gps.map((g) => ({ latitude: g.latitude, longitude: g.longitude })));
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
		<ThemedView style={{ flex: 1, padding: 16 }}>
			<ThemedText>
				Xin chào, <ThemedText type="defaultSemiBold" style={{ color: Colors[scheme].tint }}>Driver</ThemedText> !!!
			</ThemedText>

			<View style={styles.card}>
				<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
					<ThemedText type="defaultSemiBold">Mã chuyến:</ThemedText>
					<View style={styles.pill}>
						<ThemedText style={styles.pillText}>{trip ? 'Đang vận chuyển' : 'Không có chuyến'}</ThemedText>
					</View>
				</View>
				<ThemedText type="defaultSemiBold" style={{ marginTop: 4 }}>{trip?.code ?? '—'}</ThemedText>
				<View style={{ height: 8 }} />
				<ThemedText>
					{trip?.origin_warehouse?.name ?? '—'} → {trip?.destination_warehouse?.name ?? '—'}
				</ThemedText>
				<ThemedText>Dự kiến hoàn thành: {trip?.scheduled_end_time ? new Date(trip.scheduled_end_time).toLocaleString() : '—'}</ThemedText>
				<View style={{ height: 8 }} />
				{typeof progress === 'number' ? (
					<View style={styles.progressWrap}>
						<View style={[styles.progressBar, { width: `${progress.toFixed(0)}%` as any }]} />
					</View>
				) : null}
				<ThemedText>Đã đi khoảng: {distanceKm.toFixed(1)} km</ThemedText>
				<View style={{ height: 12 }} />
				<View style={{ height: 260, borderRadius: 12, overflow: 'hidden' }}>
					{region ? (
						<MapView style={{ flex: 1 }} initialRegion={region} region={region}>
							{points.length > 0 ? (
								<>
									<Polyline coordinates={points} strokeColor="#C9A227" strokeWidth={4} />
									<Marker coordinate={points[points.length - 1]} title="Vị trí hiện tại" />
								</>
							) : null}
						</MapView>
					) : (
						<View style={[styles.mapPlaceholder]} />
					)}
				</View>
				<View style={{ height: 10 }} />
				<ThemedText style={{ textAlign: 'right' }} onPress={() => router.push('/(driver)/trips')}>Xem chi tiết →</ThemedText>
			</View>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	card: {
		marginTop: 16,
		borderRadius: 14,
		overflow: 'hidden',
		backgroundColor: '#232834',
		padding: 16,
	},
	pill: {
		backgroundColor: '#C9A227',
		paddingVertical: 4,
		paddingHorizontal: 10,
		borderRadius: 12,
	},
	pillText: {
		color: '#1A1A1A',
		fontWeight: '700',
		fontSize: 12,
	},
	progressWrap: { height: 8, backgroundColor: '#2E3441', borderRadius: 6, overflow: 'hidden', marginBottom: 6 },
	progressBar: { height: '100%', backgroundColor: '#C9A227' },
	mapPlaceholder: { flex: 1, backgroundColor: '#2E3441' },
});


