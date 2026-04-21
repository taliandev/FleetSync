import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function TermsScreen() {
	return (
		<ThemedView style={styles.container}>
			<View style={styles.header}>
				<TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
					<ThemedText style={styles.backText}>← Quay lại</ThemedText>
				</TouchableOpacity>
				<ThemedText type="title">Điều khoản sử dụng</ThemedText>
				<ThemedText style={styles.subtitle}>Cập nhật lần cuối: 19/11/2025</ThemedText>
			</View>

			<ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>1. Chấp nhận điều khoản</ThemedText>
					<ThemedText style={styles.text}>
						Bằng việc sử dụng ứng dụng FleetSync Driver, bạn đồng ý tuân thủ các điều khoản và điều kiện được nêu trong tài liệu này. Nếu bạn không đồng ý với bất kỳ điều khoản nào, vui lòng không sử dụng ứng dụng.
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>2. Quyền và trách nhiệm</ThemedText>
					<ThemedText style={styles.text}>
						• Bạn có trách nhiệm bảo mật thông tin đăng nhập của mình{'\n'}
						• Bạn phải cung cấp thông tin chính xác và cập nhật{'\n'}
						• Bạn không được sử dụng ứng dụng cho mục đích bất hợp pháp{'\n'}
						• Bạn phải tuân thủ các quy định về an toàn giao thông
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>3. Sử dụng GPS và dữ liệu vị trí</ThemedText>
					<ThemedText style={styles.text}>
						Ứng dụng thu thập dữ liệu vị trí GPS của bạn trong quá trình thực hiện chuyến đi để theo dõi và quản lý hành trình. Dữ liệu này chỉ được sử dụng cho mục đích vận hành và không được chia sẻ với bên thứ ba không liên quan.
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>4. Giới hạn trách nhiệm</ThemedText>
					<ThemedText style={styles.text}>
						Công ty không chịu trách nhiệm về bất kỳ thiệt hại nào phát sinh từ việc sử dụng hoặc không thể sử dụng ứng dụng, bao gồm nhưng không giới hạn ở mất mát dữ liệu, gián đoạn dịch vụ, hoặc lỗi kỹ thuật.
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>5. Thay đổi điều khoản</ThemedText>
					<ThemedText style={styles.text}>
						Chúng tôi có quyền thay đổi các điều khoản này bất kỳ lúc nào. Các thay đổi sẽ có hiệu lực ngay khi được đăng tải trên ứng dụng. Việc bạn tiếp tục sử dụng ứng dụng sau khi có thay đổi đồng nghĩa với việc bạn chấp nhận các điều khoản mới.
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>6. Liên hệ</ThemedText>
					<ThemedText style={styles.text}>
						Nếu bạn có bất kỳ câu hỏi nào về các điều khoản này, vui lòng liên hệ:{'\n\n'}
						Email: legal@fleetsync.com{'\n'}
						Địa chỉ: [Địa chỉ công ty]
					</ThemedText>
				</View>

				<View style={{ height: 40 }} />
			</ScrollView>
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
		paddingTop: 60,
		gap: 8,
	},
	backBtn: {
		alignSelf: 'flex-start',
		marginBottom: 8,
	},
	backText: {
		fontSize: 15,
		color: '#F2C94C',
		fontWeight: '600',
	},
	subtitle: {
		fontSize: 13,
		color: '#9CA3AF',
	},
	content: {
		flex: 1,
		padding: 20,
	},
	section: {
		marginBottom: 28,
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#FFFFFF',
		marginBottom: 12,
	},
	text: {
		fontSize: 14,
		color: '#D1D5DB',
		lineHeight: 24,
	},
});
