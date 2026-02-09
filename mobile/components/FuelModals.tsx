import React, { useState } from 'react';
import {
	Alert,
	Modal,
	ScrollView,
	StyleSheet,
	TextInput,
	TouchableOpacity,
	View,
	Image,
	ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ThemedText } from './themed-text';
import InvoiceScannerModal from './InvoiceScannerModal';

type FuelStartModalProps = {
	visible: boolean;
	onClose: () => void;
	onSubmit: (data: {
		fuel_start: number;
		photo_url?: string;
		odometer_reading?: number;
		notes?: string;
	}) => Promise<void>;
};

export function FuelStartModal({ visible, onClose, onSubmit }: FuelStartModalProps) {
	const [fuelStart, setFuelStart] = useState('');
	const [odometer, setOdometer] = useState('');
	const [notes, setNotes] = useState('');
	const [photoUri, setPhotoUri] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const pickImage = async () => {
		const result = await ImagePicker.launchCameraAsync({
			mediaTypes: ImagePicker.MediaTypeOptions.Images,
			allowsEditing: true,
			quality: 0.7,
		});

		if (!result.canceled && result.assets[0]) {
			setPhotoUri(result.assets[0].uri);
		}
	};

	const handleSubmit = async () => {
		if (!fuelStart) {
			Alert.alert('Lỗi', 'Vui lòng nhập lượng nhiên liệu ban đầu');
			return;
		}

		setSubmitting(true);
		try {
			await onSubmit({
				fuel_start: parseFloat(fuelStart),
				photo_url: photoUri || undefined,
				odometer_reading: odometer ? parseFloat(odometer) : undefined,
				notes: notes || undefined,
			});
			
			// Reset form
			setFuelStart('');
			setOdometer('');
			setNotes('');
			setPhotoUri(null);
			onClose();
		} catch (error: any) {
			Alert.alert('Lỗi', error.message || 'Không thể bắt đầu ghi nhận nhiên liệu');
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<Modal visible={visible} animationType="slide" transparent>
			<View style={styles.modalOverlay}>
				<View style={styles.modalContent}>
					<View style={styles.modalHeader}>
						<ThemedText style={styles.modalTitle}>⛽ Bắt đầu chuyến</ThemedText>
						<TouchableOpacity onPress={onClose}>
							<ThemedText style={styles.closeBtn}>✕</ThemedText>
						</TouchableOpacity>
					</View>

					<ScrollView style={styles.modalBody}>
						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Lượng nhiên liệu ban đầu (lít) *</ThemedText>
							<TextInput
								style={styles.input}
								value={fuelStart}
								onChangeText={setFuelStart}
								placeholder="Ví dụ: 45.5"
								placeholderTextColor="#6B7280"
								keyboardType="decimal-pad"
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Số km đồng hồ</ThemedText>
							<TextInput
								style={styles.input}
								value={odometer}
								onChangeText={setOdometer}
								placeholder="Ví dụ: 12345.6"
								placeholderTextColor="#6B7280"
								keyboardType="decimal-pad"
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Ghi chú</ThemedText>
							<TextInput
								style={[styles.input, styles.textArea]}
								value={notes}
								onChangeText={setNotes}
								placeholder="Ghi chú về tình trạng nhiên liệu..."
								placeholderTextColor="#6B7280"
								multiline
								numberOfLines={3}
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Ảnh đồng hồ nhiên liệu</ThemedText>
							<TouchableOpacity style={styles.photoBtn} onPress={pickImage}>
								<ThemedText style={styles.photoBtnText}>
									{photoUri ? '📷 Chụp lại' : '📷 Chụp ảnh'}
								</ThemedText>
							</TouchableOpacity>
							{photoUri && (
								<Image source={{ uri: photoUri }} style={styles.photoPreview} />
							)}
						</View>
					</ScrollView>

					<View style={styles.modalFooter}>
						<TouchableOpacity
							style={[styles.btn, styles.btnSecondary]}
							onPress={onClose}
							disabled={submitting}
						>
							<ThemedText style={styles.btnSecondaryText}>Hủy</ThemedText>
						</TouchableOpacity>
						<TouchableOpacity
							style={[styles.btn, styles.btnPrimary]}
							onPress={handleSubmit}
							disabled={submitting}
						>
							<ThemedText style={styles.btnPrimaryText}>
								{submitting ? 'Đang xử lý...' : 'Xác nhận'}
							</ThemedText>
						</TouchableOpacity>
					</View>
				</View>
			</View>
		</Modal>
	);
}

type RefuelModalProps = {
	visible: boolean;
	onClose: () => void;
	onSubmit: (data: {
		fuel_amount: number;
		fuel_cost?: number;
		price_per_liter?: number;
		station_name?: string;
		station_location?: { lat: number; lng: number; address?: string };
		receipt_photo_url?: string;
		odometer_reading?: number;
		notes?: string;
	}) => Promise<void>;
};

export function RefuelModal({ visible, onClose, onSubmit }: RefuelModalProps) {
	const [fuelAmount, setFuelAmount] = useState('');
	const [fuelCost, setFuelCost] = useState('');
	const [pricePerLiter, setPricePerLiter] = useState('');
	const [stationName, setStationName] = useState('');
	const [odometer, setOdometer] = useState('');
	const [notes, setNotes] = useState('');
	const [receiptUri, setReceiptUri] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [showInvoiceScanner, setShowInvoiceScanner] = useState(false);
	const [scanningInvoice, setScanningInvoice] = useState(false);

	const pickReceipt = async () => {
		const result = await ImagePicker.launchCameraAsync({
			mediaTypes: ImagePicker.MediaTypeOptions.Images,
			allowsEditing: true,
			quality: 0.7,
		});

		if (!result.canceled && result.assets[0]) {
			setReceiptUri(result.assets[0].uri);
		}
	};

	const handleInvoiceScan = (data: {
		total_amount?: number;
		fuel_quantity?: number;
		unit_price?: number;
		invoice_number?: string;
	}) => {
		console.log('📝 [FuelModals] Received invoice data:', JSON.stringify(data, null, 2));
		
		// Auto-fill form with scanned data (map from snake_case to camelCase)
		if (data.total_amount) {
			console.log('💰 Setting fuel cost:', data.total_amount);
			setFuelCost(data.total_amount.toString());
		}
		if (data.fuel_quantity) {
			console.log('⛽ Setting fuel amount:', data.fuel_quantity);
			setFuelAmount(data.fuel_quantity.toString());
		}
		if (data.unit_price) {
			console.log('💵 Setting price per liter:', data.unit_price);
			setPricePerLiter(data.unit_price.toString());
		}
		
		setShowInvoiceScanner(false);
		Alert.alert('Thành công', 'Đã quét hóa đơn và điền thông tin tự động');
	};

	const handleSubmit = async () => {
		if (!fuelAmount) {
			Alert.alert('Lỗi', 'Vui lòng nhập lượng nhiên liệu đổ');
			return;
		}

		setSubmitting(true);
		try {
			await onSubmit({
				fuel_amount: parseFloat(fuelAmount),
				fuel_cost: fuelCost ? parseFloat(fuelCost) : undefined,
				price_per_liter: pricePerLiter ? parseFloat(pricePerLiter) : undefined,
				station_name: stationName || undefined,
				receipt_photo_url: receiptUri || undefined,
				odometer_reading: odometer ? parseFloat(odometer) : undefined,
				notes: notes || undefined,
			});
			
			// Reset form
			setFuelAmount('');
			setFuelCost('');
			setPricePerLiter('');
			setStationName('');
			setOdometer('');
			setNotes('');
			setReceiptUri(null);
			onClose();
		} catch (error: any) {
			Alert.alert('Lỗi', error.message || 'Không thể ghi nhận đổ xăng');
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<Modal visible={visible} animationType="slide" transparent>
			<View style={styles.modalOverlay}>
				<View style={styles.modalContent}>
					<View style={styles.modalHeader}>
						<ThemedText style={styles.modalTitle}>⛽ Đổ xăng</ThemedText>
						<TouchableOpacity onPress={onClose}>
							<ThemedText style={styles.closeBtn}>✕</ThemedText>
						</TouchableOpacity>
					</View>

					<ScrollView style={styles.modalBody}>
						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Lượng nhiên liệu đổ (lít) *</ThemedText>
							<TextInput
								style={styles.input}
								value={fuelAmount}
								onChangeText={setFuelAmount}
								placeholder="Ví dụ: 30.0"
								placeholderTextColor="#6B7280"
								keyboardType="decimal-pad"
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Tổng tiền (VND)</ThemedText>
							<TextInput
								style={styles.input}
								value={fuelCost}
								onChangeText={setFuelCost}
								placeholder="Ví dụ: 750000"
								placeholderTextColor="#6B7280"
								keyboardType="numeric"
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Giá/lít (VND)</ThemedText>
							<TextInput
								style={styles.input}
								value={pricePerLiter}
								onChangeText={setPricePerLiter}
								placeholder="Ví dụ: 25000"
								placeholderTextColor="#6B7280"
								keyboardType="numeric"
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Tên trạm xăng</ThemedText>
							<TextInput
								style={styles.input}
								value={stationName}
								onChangeText={setStationName}
								placeholder="Ví dụ: Petrolimex Hà Nội"
								placeholderTextColor="#6B7280"
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Số km đồng hồ</ThemedText>
							<TextInput
								style={styles.input}
								value={odometer}
								onChangeText={setOdometer}
								placeholder="Ví dụ: 12450.0"
								placeholderTextColor="#6B7280"
								keyboardType="decimal-pad"
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Ghi chú</ThemedText>
							<TextInput
								style={[styles.input, styles.textArea]}
								value={notes}
								onChangeText={setNotes}
								placeholder="Ghi chú về lần đổ xăng..."
								placeholderTextColor="#6B7280"
								multiline
								numberOfLines={3}
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Ảnh hóa đơn</ThemedText>
							<View style={styles.photoButtonRow}>
								<TouchableOpacity 
									style={[styles.photoBtn, { flex: 1 }]} 
									onPress={pickReceipt}
								>
									<ThemedText style={styles.photoBtnText}>
										{receiptUri ? '📷 Chụp lại' : '📷 Chụp ảnh'}
									</ThemedText>
								</TouchableOpacity>
								<TouchableOpacity 
									style={[styles.photoBtn, styles.scanBtn, { flex: 1 }]} 
									onPress={() => setShowInvoiceScanner(true)}
								>
									<ThemedText style={styles.scanBtnText}>
										🔍 Quét & Điền tự động
									</ThemedText>
								</TouchableOpacity>
							</View>
							{receiptUri && (
								<Image source={{ uri: receiptUri }} style={styles.photoPreview} />
							)}
						</View>
					</ScrollView>

					<InvoiceScannerModal
						visible={showInvoiceScanner}
						onClose={() => setShowInvoiceScanner(false)}
						onSuccess={handleInvoiceScan}
					/>

					<View style={styles.modalFooter}>
						<TouchableOpacity
							style={[styles.btn, styles.btnSecondary]}
							onPress={onClose}
							disabled={submitting}
						>
							<ThemedText style={styles.btnSecondaryText}>Hủy</ThemedText>
						</TouchableOpacity>
						<TouchableOpacity
							style={[styles.btn, styles.btnPrimary]}
							onPress={handleSubmit}
							disabled={submitting}
						>
							<ThemedText style={styles.btnPrimaryText}>
								{submitting ? 'Đang xử lý...' : 'Xác nhận'}
							</ThemedText>
						</TouchableOpacity>
					</View>
				</View>
			</View>
		</Modal>
	);
}

type FuelEndModalProps = {
	visible: boolean;
	onClose: () => void;
	onSubmit: (data: {
		fuel_end: number;
		photo_url?: string;
		odometer_reading?: number;
		notes?: string;
	}) => Promise<void>;
};

export function FuelEndModal({ visible, onClose, onSubmit }: FuelEndModalProps) {
	const [fuelEnd, setFuelEnd] = useState('');
	const [odometer, setOdometer] = useState('');
	const [notes, setNotes] = useState('');
	const [photoUri, setPhotoUri] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const pickImage = async () => {
		const result = await ImagePicker.launchCameraAsync({
			mediaTypes: ImagePicker.MediaTypeOptions.Images,
			allowsEditing: true,
			quality: 0.7,
		});

		if (!result.canceled && result.assets[0]) {
			setPhotoUri(result.assets[0].uri);
		}
	};

	const handleSubmit = async () => {
		if (!fuelEnd) {
			Alert.alert('Lỗi', 'Vui lòng nhập lượng nhiên liệu còn lại');
			return;
		}

		setSubmitting(true);
		try {
			await onSubmit({
				fuel_end: parseFloat(fuelEnd),
				photo_url: photoUri || undefined,
				odometer_reading: odometer ? parseFloat(odometer) : undefined,
				notes: notes || undefined,
			});
			
			// Reset form
			setFuelEnd('');
			setOdometer('');
			setNotes('');
			setPhotoUri(null);
			onClose();
		} catch (error: any) {
			Alert.alert('Lỗi', error.message || 'Không thể kết thúc ghi nhận nhiên liệu');
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<Modal visible={visible} animationType="slide" transparent>
			<View style={styles.modalOverlay}>
				<View style={styles.modalContent}>
					<View style={styles.modalHeader}>
						<ThemedText style={styles.modalTitle}>⛽ Kết thúc chuyến</ThemedText>
						<TouchableOpacity onPress={onClose}>
							<ThemedText style={styles.closeBtn}>✕</ThemedText>
						</TouchableOpacity>
					</View>

					<ScrollView style={styles.modalBody}>
						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Lượng nhiên liệu còn lại (lít) *</ThemedText>
							<TextInput
								style={styles.input}
								value={fuelEnd}
								onChangeText={setFuelEnd}
								placeholder="Ví dụ: 20.5"
								placeholderTextColor="#6B7280"
								keyboardType="decimal-pad"
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Số km đồng hồ</ThemedText>
							<TextInput
								style={styles.input}
								value={odometer}
								onChangeText={setOdometer}
								placeholder="Ví dụ: 12678.9"
								placeholderTextColor="#6B7280"
								keyboardType="decimal-pad"
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Ghi chú</ThemedText>
							<TextInput
								style={[styles.input, styles.textArea]}
								value={notes}
								onChangeText={setNotes}
								placeholder="Ghi chú về tình trạng nhiên liệu cuối chuyến..."
								placeholderTextColor="#6B7280"
								multiline
								numberOfLines={3}
							/>
						</View>

						<View style={styles.field}>
							<ThemedText style={styles.fieldLabel}>Ảnh đồng hồ nhiên liệu</ThemedText>
							<TouchableOpacity style={styles.photoBtn} onPress={pickImage}>
								<ThemedText style={styles.photoBtnText}>
									{photoUri ? '📷 Chụp lại' : '📷 Chụp ảnh'}
								</ThemedText>
							</TouchableOpacity>
							{photoUri && (
								<Image source={{ uri: photoUri }} style={styles.photoPreview} />
							)}
						</View>
					</ScrollView>

					<View style={styles.modalFooter}>
						<TouchableOpacity
							style={[styles.btn, styles.btnSecondary]}
							onPress={onClose}
							disabled={submitting}
						>
							<ThemedText style={styles.btnSecondaryText}>Hủy</ThemedText>
						</TouchableOpacity>
						<TouchableOpacity
							style={[styles.btn, styles.btnPrimary]}
							onPress={handleSubmit}
							disabled={submitting}
						>
							<ThemedText style={styles.btnPrimaryText}>
								{submitting ? 'Đang xử lý...' : 'Xác nhận'}
							</ThemedText>
						</TouchableOpacity>
					</View>
				</View>
			</View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.8)',
		justifyContent: 'flex-end',
	},
	modalContent: {
		backgroundColor: '#1A1A1A',
		borderTopLeftRadius: 24,
		borderTopRightRadius: 24,
		maxHeight: '90%',
	},
	modalHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		padding: 20,
		borderBottomWidth: 1,
		borderBottomColor: '#2D2D2D',
	},
	modalTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	closeBtn: {
		fontSize: 24,
		color: '#9CA3AF',
		fontWeight: '300',
	},
	modalBody: {
		padding: 20,
	},
	field: {
		marginBottom: 20,
	},
	fieldLabel: {
		fontSize: 13,
		color: '#D1D5DB',
		marginBottom: 8,
		fontWeight: '600',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	input: {
		backgroundColor: '#10131A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 12,
		padding: 14,
		fontSize: 15,
		color: '#FFFFFF',
	},
	textArea: {
		minHeight: 80,
		textAlignVertical: 'top',
	},
	photoBtn: {
		backgroundColor: '#10131A',
		borderWidth: 1,
		borderColor: '#F2C94C',
		borderRadius: 12,
		padding: 14,
		alignItems: 'center',
	},
	photoBtnText: {
		color: '#F2C94C',
		fontSize: 15,
		fontWeight: '600',
	},
	photoPreview: {
		width: '100%',
		height: 200,
		borderRadius: 12,
		marginTop: 12,
	},
	modalFooter: {
		flexDirection: 'row',
		gap: 12,
		padding: 20,
		borderTopWidth: 1,
		borderTopColor: '#2D2D2D',
	},
	btn: {
		flex: 1,
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
	},
	btnSecondary: {
		backgroundColor: '#10131A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
	},
	btnSecondaryText: {
		color: '#9CA3AF',
		fontSize: 15,
		fontWeight: '600',
	},
	btnPrimary: {
		backgroundColor: '#F2C94C',
	},
	btnPrimaryText: {
		color: '#1A1A1A',
		fontSize: 15,
		fontWeight: '700',
	},
	photoButtonRow: {
		flexDirection: 'row',
		gap: 12,
	},
	scanBtn: {
		backgroundColor: '#8B5CF6',
		borderColor: '#8B5CF6',
	},
	scanBtnText: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600',
	},
});
