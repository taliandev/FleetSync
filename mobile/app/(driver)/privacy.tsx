import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function PrivacyScreen() {
	return (
		<ThemedView style={styles.container}>
			<View style={styles.header}>
				<TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
					<ThemedText style={styles.backText}>← Quay lại</ThemedText>
				</TouchableOpacity>
				<ThemedText type="title">Chính sách bảo mật</ThemedText>
				<ThemedText style={styles.subtitle}>Cập nhật lần cuối: 19/11/2025</ThemedText>
			</View>

			<ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>1. Thu thập thông tin</ThemedText>
					<ThemedText style={styles.text}>
						Chúng tôi thu thập các thông tin sau:{'\n\n'}
						• Thông tin cá nhân: Họ tên, email, số điện thoại{'\n'}
						• Dữ liệu vị trí GPS trong quá trình thực hiện chuyến đi{'\n'}
						• Thông tin thiết bị: Loại thiết bị, hệ điều hành{'\n'}
						• Dữ liệu sử dụng: Lịch sử chuyến đi, báo cáo sự cố
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>2. Mục đích sử dụng</ThemedText>
					<ThemedText style={styles.text}>
						Thông tin được thu thập để:{'\n\n'}
						• Quản lý và theo dõi các chuyến đi{'\n'}
						• Cải thiện chất lượng dịch vụ{'\n'}
						• Liên hệ và hỗ trợ người dùng{'\n'}
						• Phân tích và báo cáo nội bộ{'\n'}
						• Đảm bảo an toàn và bảo mật
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>3. Bảo vệ thông tin</ThemedText>
					<ThemedText style={styles.text}>
						Chúng tôi cam kết bảo vệ thông tin của bạn bằng các biện pháp:{'\n\n'}
						• Mã hóa dữ liệu truyền tải (SSL/TLS){'\n'}
						• Lưu trữ an toàn trên máy chủ được bảo mật{'\n'}
						• Kiểm soát truy cập nghiêm ngặt{'\n'}
						• Sao lưu dữ liệu định kỳ{'\n'}
						• Giám sát và phát hiện xâm nhập
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>4. Chia sẻ thông tin</ThemedText>
					<ThemedText style={styles.text}>
						Chúng tôi không bán hoặc cho thuê thông tin cá nhân của bạn. Thông tin chỉ được chia sẻ với:{'\n\n'}
						• Các bộ phận nội bộ cần thiết cho vận hành{'\n'}
						• Đối tác dịch vụ (với thỏa thuận bảo mật){'\n'}
						• Cơ quan pháp luật khi có yêu cầu hợp pháp
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>5. Quyền của bạn</ThemedText>
					<ThemedText style={styles.text}>
						Bạn có quyền:{'\n\n'}
						• Truy cập và xem thông tin cá nhân{'\n'}
						• Yêu cầu chỉnh sửa thông tin không chính xác{'\n'}
						• Yêu cầu xóa thông tin (trong một số trường hợp){'\n'}
						• Từ chối thu thập một số loại dữ liệu{'\n'}
						• Rút lại sự đồng ý bất kỳ lúc nào
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>6. Cookies và công nghệ theo dõi</ThemedText>
					<ThemedText style={styles.text}>
						Ứng dụng có thể sử dụng cookies và công nghệ tương tự để cải thiện trải nghiệm người dùng, phân tích sử dụng và cá nhân hóa nội dung.
					</ThemedText>
				</View>

				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>7. Liên hệ</ThemedText>
					<ThemedText style={styles.text}>
						Nếu bạn có câu hỏi về chính sách bảo mật:{'\n\n'}
						Email: privacy@fleetsync.com{'\n'}
						Hotline: 1900 xxxx{'\n'}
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
