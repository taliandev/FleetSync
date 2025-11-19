import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TextInput, TouchableOpacity, View, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useLocalSearchParams, router } from 'expo-router';
import { api } from '@/lib/api';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';


const INCIDENT_TYPES = [
	['breakdown', '🔧 Hỏng xe'],
	['traffic_jam', '🚦 Kẹt xe'],
	['delay', '⏰ Trễ giờ'],
	['accident', '💥 Tai nạn'],
	['other', '📝 Khác'],
] as const;

export default function NewIncidentScreen() {
	const { trip_id } = useLocalSearchParams<{ trip_id: string }>();
	const [incidentType, setIncidentType] = useState<typeof INCIDENT_TYPES[number][0]>('breakdown');
	const [description, setDescription] = useState('');
	const [image, setImage] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const pickImage = async () => {
		const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
		if (!permission.granted) {
			Alert.alert('Cần quyền', 'Vui lòng cấp quyền thư viện ảnh.');
			return;
		}
		const res = await ImagePicker.launchImageLibraryAsync({ 
			mediaTypes: ImagePicker.MediaTypeOptions.Images, 
			quality: 0.7,
			allowsEditing: true,
		});
		if (!res.canceled && res.assets.length) {
			setImage(res.assets[0].uri);
		}
	};

	const submit = async () => {
		// Validation
		if (!description.trim()) {
			Alert.alert('Thiếu thông tin', 'Vui lòng nhập mô tả sự cố.');
			return;
		}

		if (!trip_id) {
			Alert.alert('Lỗi', 'Không tìm thấy thông tin chuyến đi.');
			return;
		}

		setSubmitting(true);
		
		try {
			// Get current location
			const { status } = await Location.requestForegroundPermissionsAsync();
			let latitude: number | undefined;
			let longitude: number | undefined;
			
			if (status === 'granted') {
				try {
					const pos = await Location.getCurrentPositionAsync({
						accuracy: Location.Accuracy.Balanced,
					});
					latitude = pos.coords.latitude;
					longitude = pos.coords.longitude;
				} catch (locError) {
					console.warn('Could not get location:', locError);
				}
			}

			// Submit incident
			await api.reportIncident({
				trip_id: trip_id,
				incident_type: incidentType,
				description: description.trim(),
				image_urls: image ? [image] : [],
				latitude,
				longitude,
			});

			Alert.alert(
				'Đã gửi thành công',
				'Sự cố đã được báo cáo cho quản lý. Họ sẽ liên hệ với bạn sớm.',
				[
					{
						text: 'OK',
						onPress: () => router.back(),
					},
				]
			);
		} catch (e: any) {
			console.error('Failed to report incident:', e);
			Alert.alert(
				'Lỗi',
				e?.message || 'Không thể gửi báo cáo sự cố. Vui lòng thử lại.'
			);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<ThemedView style={styles.container}>
			<View style={styles.header}>
				<ThemedText type="title">Báo sự cố</ThemedText>
				<ThemedText style={styles.subtitle}>Chọn loại sự cố và mô tả chi tiết</ThemedText>
			</View>
			
			<View style={styles.content}>
				<View style={styles.section}>
					<ThemedText style={styles.sectionLabel}>Loại sự cố</ThemedText>
					<View style={styles.chipRow}>
						{INCIDENT_TYPES.map(([value, label]) => (
							<TouchableOpacity 
								key={value} 
								onPress={() => setIncidentType(value)} 
								style={[
									styles.chip, 
									incidentType === value && styles.chipActive
								]}
								activeOpacity={0.7}
							>
								<ThemedText style={[
									styles.chipText,
									incidentType === value && styles.chipTextActive
								]}>
									{label}
								</ThemedText>
							</TouchableOpacity>
						))}
					</View>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionLabel}>Mô tả chi tiết</ThemedText>
					<TextInput
						placeholder="Nhập mô tả sự cố..."
						multiline
						numberOfLines={4}
						value={description}
						onChangeText={setDescription}
						style={styles.textarea}
						placeholderTextColor="#6B7280"
					/>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionLabel}>Hình ảnh (tùy chọn)</ThemedText>
					<TouchableOpacity onPress={pickImage} style={styles.imageBtn}>
						<ThemedText style={styles.imageBtnText}>📷 Chọn ảnh từ thư viện</ThemedText>
					</TouchableOpacity>
					{image ? (
						<View style={styles.imagePreview}>
							<Image source={{ uri: image }} style={styles.image} />
							<TouchableOpacity 
								onPress={() => setImage(null)} 
								style={styles.removeBtn}
							>
								<ThemedText style={styles.removeBtnText}>✕</ThemedText>
							</TouchableOpacity>
						</View>
					) : null}
				</View>

				<View style={{ flex: 1 }} />
				<TouchableOpacity 
					onPress={submit} 
					style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
					disabled={submitting}
				>
					{submitting ? (
						<ActivityIndicator color="#FFFFFF" />
					) : (
						<ThemedText style={styles.submitBtnText}>⚠️ Gửi báo cáo sự cố</ThemedText>
					)}
				</TouchableOpacity>
				{submitting && (
					<ThemedText style={styles.submittingText}>Đang gửi báo cáo...</ThemedText>
				)}
			</View>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#0A0A0A',
	},
	header: {
		padding: 20,
		paddingBottom: 12,
	},
	subtitle: {
		color: '#D1D5DB',
		fontSize: 14,
		marginTop: 4,
	},
	content: {
		flex: 1,
		padding: 20,
		paddingTop: 8,
	},
	section: {
		marginBottom: 24,
	},
	sectionLabel: {
		fontSize: 13,
		color: '#D1D5DB',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
		fontWeight: '600',
		marginBottom: 12,
	},
	chipRow: { 
		flexDirection: 'row', 
		flexWrap: 'wrap', 
		gap: 8,
	},
	chip: { 
		paddingVertical: 10, 
		paddingHorizontal: 16, 
		borderRadius: 20, 
		borderWidth: 1,
		borderColor: '#2D2D2D',
		backgroundColor: '#1A1A1A',
	},
	chipActive: {
		borderColor: '#F2C94C',
		backgroundColor: '#F2C94C',
	},
	chipText: {
		color: '#FFFFFF',
		fontSize: 13,
		fontWeight: '600',
	},
	chipTextActive: {
		color: '#1A1A1A',
	},
	textarea: {
		borderWidth: 1,
		borderColor: '#2D2D2D',
		padding: 16,
		borderRadius: 12,
		minHeight: 120,
		textAlignVertical: 'top',
		backgroundColor: '#1A1A1A',
		color: '#FFFFFF',
		fontSize: 14,
		lineHeight: 20,
	},
	imageBtn: { 
		padding: 16, 
		borderRadius: 12, 
		alignItems: 'center',
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
	},
	imageBtnText: {
		color: '#F2C94C',
		fontSize: 14,
		fontWeight: '600',
	},
	imagePreview: {
		marginTop: 12,
		position: 'relative',
	},
	image: {
		width: '100%',
		height: 200,
		borderRadius: 12,
		backgroundColor: '#1A1A1A',
	},
	removeBtn: {
		position: 'absolute',
		top: 8,
		right: 8,
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: 'rgba(0,0,0,0.7)',
		alignItems: 'center',
		justifyContent: 'center',
	},
	removeBtnText: {
		color: '#FFFFFF',
		fontSize: 18,
		fontWeight: '700',
	},
	submitBtn: {
		backgroundColor: '#F55555',
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
		minHeight: 52,
		justifyContent: 'center',
	},
	submitBtnDisabled: {
		backgroundColor: '#8B4545',
		opacity: 0.7,
	},
	submitBtnText: {
		color: '#FFFFFF',
		fontSize: 15,
		fontWeight: '700',
	},
	submittingText: {
		textAlign: 'center',
		color: '#D1D5DB',
		fontSize: 13,
		marginTop: 8,
	},
});


