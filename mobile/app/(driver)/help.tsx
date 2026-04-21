import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

type FAQItem = {
	question: string;
	answer: string;
};

const FAQ_DATA: FAQItem[] = [
	{
		question: 'Làm thế nào để bắt đầu chuyến đi?',
		answer: 'Sau khi nhận được thông báo chuyến đi mới, vào mục "Chi tiết chuyến", nhấn "Xác nhận & Bắt đầu chuyến". Ứng dụng sẽ tự động gửi vị trí GPS của bạn mỗi 15 giây.',
	},
	{
		question: 'Làm sao để báo cáo sự cố?',
		answer: 'Trong khi đang thực hiện chuyến đi, bạn có thể nhấn nút "Báo sự cố" để gửi thông tin về các vấn đề như hỏng xe, kẹt xe, tai nạn, v.v. Hãy mô tả chi tiết và đính kèm hình ảnh nếu có.',
	},
	{
		question: 'Tại sao GPS không hoạt động?',
		answer: 'Hãy đảm bảo bạn đã cấp quyền truy cập vị trí cho ứng dụng và bật GPS trên thiết bị. Nếu vẫn không hoạt động, thử khởi động lại ứng dụng hoặc thiết bị.',
	},
	{
		question: 'Làm thế nào để xem lịch sử chuyến đi?',
		answer: 'Vào tab "Chuyến đi" để xem tất cả các chuyến đi của bạn, bao gồm cả chuyến đang thực hiện, đã hoàn thành và đã hủy.',
	},
	{
		question: 'Tôi có thể thay đổi thông tin cá nhân không?',
		answer: 'Có, vào tab "Profile" > "Thông tin cá nhân" để cập nhật họ tên, email và số điện thoại của bạn.',
	},
	{
		question: 'Làm sao để đổi mật khẩu?',
		answer: 'Vào tab "Profile" > "Đổi mật khẩu", nhập mật khẩu hiện tại và mật khẩu mới. Mật khẩu phải có ít nhất 6 ký tự.',
	},
	{
		question: 'Tôi quên mật khẩu, phải làm sao?',
		answer: 'Liên hệ với quản lý hoặc bộ phận IT của công ty để được hỗ trợ đặt lại mật khẩu.',
	},
	{
		question: 'Ứng dụng có tốn pin không?',
		answer: 'Ứng dụng sử dụng GPS nên có thể tiêu tốn pin. Khuyến nghị sạc đầy pin trước khi bắt đầu chuyến đi hoặc sử dụng sạc dự phòng.',
	},
];

export default function HelpScreen() {
	const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

	const toggleExpand = (index: number) => {
		setExpandedIndex(expandedIndex === index ? null : index);
	};

	return (
		<ThemedView style={styles.container}>
			<View style={styles.header}>
				<TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
					<ThemedText style={styles.backText}>← Quay lại</ThemedText>
				</TouchableOpacity>
				<ThemedText type="title">Trung tâm trợ giúp</ThemedText>
				<ThemedText style={styles.subtitle}>Câu hỏi thường gặp</ThemedText>
			</View>

			<ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
				{FAQ_DATA.map((item, index) => (
					<TouchableOpacity
						key={index}
						style={styles.faqItem}
						onPress={() => toggleExpand(index)}
						activeOpacity={0.7}
					>
						<View style={styles.faqHeader}>
							<ThemedText style={styles.question}>{item.question}</ThemedText>
							<ThemedText style={styles.icon}>
								{expandedIndex === index ? '−' : '+'}
							</ThemedText>
						</View>
						{expandedIndex === index && (
							<ThemedText style={styles.answer}>{item.answer}</ThemedText>
						)}
					</TouchableOpacity>
				))}

				<View style={styles.contactCard}>
					<ThemedText style={styles.contactTitle}>Cần thêm hỗ trợ?</ThemedText>
					<ThemedText style={styles.contactText}>
						Liên hệ với chúng tôi qua:{'\n'}
						Email: support@fleetsync.com{'\n'}
						Hotline: 1900 xxxx
					</ThemedText>
				</View>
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
		fontSize: 15,
		color: '#9CA3AF',
	},
	content: {
		flex: 1,
		padding: 20,
	},
	faqItem: {
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 12,
		padding: 16,
		marginBottom: 12,
	},
	faqHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		gap: 12,
	},
	question: {
		flex: 1,
		fontSize: 15,
		fontWeight: '600',
		color: '#FFFFFF',
		lineHeight: 22,
	},
	icon: {
		fontSize: 24,
		color: '#F2C94C',
		fontWeight: '300',
	},
	answer: {
		marginTop: 12,
		paddingTop: 12,
		borderTopWidth: 1,
		borderTopColor: '#2D2D2D',
		fontSize: 14,
		color: '#D1D5DB',
		lineHeight: 22,
	},
	contactCard: {
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#F2C94C',
		borderRadius: 12,
		padding: 20,
		marginTop: 12,
		marginBottom: 40,
	},
	contactTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#F2C94C',
		marginBottom: 12,
	},
	contactText: {
		fontSize: 14,
		color: '#D1D5DB',
		lineHeight: 22,
	},
});
