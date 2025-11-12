import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

type Trip = {
	id: string;
	status: string;
	origin_warehouse?: { name: string };
	destination_warehouse?: { name: string };
	notes?: string;
};

export default function TripsScreen() {
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [trips, setTrips] = useState<Trip[]>([]);
	const scheme = useColorScheme() ?? 'light';

	const load = async () => {
		setLoading(true);
		try {
			const res = await api.getMyTrips();
			setTrips(res as any);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		load();
	}, []);

	const onRefresh = async () => {
		setRefreshing(true);
		await load();
		setRefreshing(false);
	};

	if (loading) {
		return (
			<ThemedView style={[styles.center, { backgroundColor: Colors[scheme].background }]}>
				<ActivityIndicator color={Colors[scheme].tint} />
			</ThemedView>
		);
	}

	return (
		<ThemedView style={{ flex: 1, padding: 16 }}>
			<FlatList
				data={trips}
				keyExtractor={(i) => i.id}
				refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
				ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
				renderItem={({ item }) => (
					<TouchableOpacity style={styles.card} onPress={() => router.push(`/ (driver)/trips/${item.id}`.replace(' ', ''))}>
						<ThemedText type="subtitle">{item.origin_warehouse?.name ?? 'Kho đi'} → {item.destination_warehouse?.name ?? 'Kho đến'}</ThemedText>
						<ThemedText>Trạng thái: {item.status}</ThemedText>
						{item.notes ? <ThemedText numberOfLines={1}>Ghi chú: {item.notes}</ThemedText> : null}
					</TouchableOpacity>
				)}
				ListEmptyComponent={<ThemedText>Không có chuyến nào.</ThemedText>}
			/>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
	card: {
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 14,
		padding: 14,
		backgroundColor: '#1111110D',
	},
});


