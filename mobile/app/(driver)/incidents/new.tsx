import React, { useState } from 'react';
import { Alert, StyleSheet, TextInput, TouchableOpacity, View, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useLocalSearchParams, router } from 'expo-router';
import { api } from '@/lib/api';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const INCIDENT_TYPES = [
	['breakdown', 'Hỏng xe'],
	['traffic_jam', 'Kẹt xe'],
	['delay', 'Trễ giờ'],
	['accident', 'Tai nạn'],
	['other', 'Khác'],
] as const;

export default function NewIncidentScreen() {
	const { trip_id } = useLocalSearchParams<{ trip_id: string }>();
	const [incidentType, setIncidentType] = useState<typeof INCIDENT_TYPES[number][0]>('breakdown');
	const [description, setDescription] = useState('');
	const [image, setImage] = useState<string | null>(null);
	const scheme = useColorScheme() ?? 'light';

	const pickImage = async () => {
		const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
		if (!permission.granted) {
			Alert.alert('Cần quyền', 'Vui lòng cấp quyền thư viện ảnh.');
			return;
		}
		const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
		if (!res.canceled && res.assets.length) {
			setImage(res.assets[0].uri);
		}
	};

	const submit = async () => {
		try {
			const { status } = await Location.requestForegroundPermissionsAsync();
			let latitude: number | undefined;
			let longitude: number | undefined;
			if (status === 'granted') {
				const pos = await Location.getCurrentPositionAsync({});
				latitude = pos.coords.latitude;
				longitude = pos.coords.longitude;
			}
			await api.reportIncident({
				trip_id: trip_id!,
				incident_type: incidentType,
				description,
				image_urls: image ? [image] : [],
				latitude,
				longitude,
			});
			Alert.alert('Đã gửi', 'Sự cố đã được báo cáo cho quản lý.');
			router.back();
		} catch (e: any) {
			Alert.alert('Lỗi', e?.message || 'Không thể gửi sự cố.');
		}
	};

	return (
		<ThemedView style={{ flex: 1, padding: 16 }}>
			<ThemedText type="title">Báo sự cố</ThemedText>
			<View style={{ height: 12 }} />
			<View style={styles.row}>
				{INCIDENT_TYPES.map(([value, label]) => (
					<TouchableOpacity key={value} onPress={() => setIncidentType(value)} style={[styles.chip, { borderColor: incidentType === value ? Colors[scheme].tint : '#2D2D2D', backgroundColor: incidentType === value ? '#FFF8E1' : '#FFFFFF' }]}>
						<ThemedText>{label}</ThemedText>
					</TouchableOpacity>
				))}
			</View>
			<View style={{ height: 12 }} />
			<TextInput
				placeholder="Mô tả"
				multiline
				numberOfLines={4}
				value={description}
				onChangeText={setDescription}
				style={styles.textarea}
				placeholderTextColor="#9A9A9A"
			/>
			<View style={{ height: 12 }} />
			<TouchableOpacity onPress={pickImage} style={[styles.btn, { backgroundColor: '#EFEFEF' }]}>
				<ThemedText>Chọn ảnh</ThemedText>
			</TouchableOpacity>
			{image ? <Image source={{ uri: image }} style={{ marginTop: 12, width: '100%', height: 160, borderRadius: 12 }} /> : null}
			<View style={{ flex: 1 }} />
			<TouchableOpacity onPress={submit} style={[styles.btn, { backgroundColor: Colors[scheme].tint }]}>
				<ThemedText style={{ color: '#1A1A1A', fontWeight: '700' }}>Gửi sự cố</ThemedText>
			</TouchableOpacity>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
	chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1 },
	textarea: {
		borderWidth: 1,
		borderColor: '#2D2D2D',
		padding: 12,
		borderRadius: 12,
		minHeight: 120,
		textAlignVertical: 'top',
		backgroundColor: '#FFFFFF',
		color: '#111',
	},
	btn: { padding: 14, borderRadius: 12, alignItems: 'center' },
});


