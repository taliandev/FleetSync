import React, { useState } from 'react';
import { StyleSheet, View, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import InvoiceScannerModal from '@/components/InvoiceScannerModal';

export default function InvoiceScreen() {
	const [showScanner, setShowScanner] = useState(false);

	const handleScanSuccess = (data: any) => {
		console.log('Scanned invoice data:', data);
		Alert.alert(
			'Quét thành công',
			`Đã quét hóa đơn:\n` +
			`Tổng tiền: ${data.totalAmount || 'N/A'}\n` +
			`Số lít: ${data.fuelAmount || 'N/A'}\n` +
			`Giá/lít: ${data.pricePerLiter || 'N/A'}\n` +
			`Trạm: ${data.stationName || 'N/A'}`,
			[
				{
					text: 'OK',
					onPress: () => {
						setShowScanner(false);
						// Navigate back or to refuel form with data
						router.back();
					}
				}
			]
		);
	};

	const handleScanError = (error: string) => {
		Alert.alert('Lỗi quét hóa đơn', error);
	};

	return (
		<View style={styles.container}>
			<View style={styles.header}>
				<TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
					<ThemedText style={styles.backText}>← Quay lại</ThemedText>
				</TouchableOpacity>
				<ThemedText style={styles.title}>Quét hóa đơn xăng</ThemedText>
			</View>

			<View style={styles.content}>
				<View style={styles.infoBox}>
					<ThemedText style={styles.infoTitle}>📸 Hướng dẫn quét</ThemedText>
					<ThemedText style={styles.infoText}>
						• Đặt hóa đơn trên bề mặt phẳng{'\n'}
						• Đảm bảo ánh sáng đủ sáng{'\n'}
						• Chụp rõ các thông tin: tổng tiền, số lít, giá/lít{'\n'}
						• Hệ thống sẽ tự động nhận diện và điền thông tin
					</ThemedText>
				</View>

				<TouchableOpacity 
					style={styles.scanButton}
					onPress={() => setShowScanner(true)}
				>
					<ThemedText style={styles.scanButtonText}>
						🔍 Bắt đầu quét hóa đơn
					</ThemedText>
				</TouchableOpacity>
			</View>

			<InvoiceScannerModal
				visible={showScanner}
				onClose={() => setShowScanner(false)}
				onSuccess={handleScanSuccess}
				onError={handleScanError}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#0A0A0A',
	},
	header: {
		padding: 20,
		paddingTop: 60,
		borderBottomWidth: 1,
		borderBottomColor: '#2A2A2A',
	},
	backBtn: {
		marginBottom: 12,
	},
	backText: {
		fontSize: 16,
		color: '#F2C94C',
	},
	title: {
		fontSize: 24,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	content: {
		flex: 1,
		padding: 20,
		justifyContent: 'center',
	},
	infoBox: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 20,
		marginBottom: 32,
		borderWidth: 1,
		borderColor: '#2A2A2A',
	},
	infoTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#FFFFFF',
		marginBottom: 12,
	},
	infoText: {
		fontSize: 14,
		color: '#9CA3AF',
		lineHeight: 22,
	},
	scanButton: {
		backgroundColor: '#8B5CF6',
		borderRadius: 16,
		padding: 20,
		alignItems: 'center',
		shadowColor: '#8B5CF6',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 8,
		elevation: 8,
	},
	scanButtonText: {
		fontSize: 18,
		fontWeight: '700',
		color: '#FFFFFF',
	},
});
