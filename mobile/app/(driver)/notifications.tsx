import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

const data = [
	{ id: '1', title: 'Bạn có chuyến mới được giao' },
	{ id: '2', title: 'Nhắc nhở: Gửi vị trí định kỳ' },
];

export default function NotificationsScreen() {
	return (
		<ThemedView style={{ flex: 1, padding: 16 }}>
			<ThemedText type="title">Thông báo</ThemedText>
			<FlatList
				data={data}
				keyExtractor={(i) => i.id}
				contentContainerStyle={{ gap: 12, paddingTop: 12 }}
				renderItem={({ item }) => (
					<View style={styles.item}>
						<ThemedText>{item.title}</ThemedText>
					</View>
				)}
			/>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	item: {
		borderWidth: 1,
		borderColor: '#2D2D2D',
		padding: 12,
		borderRadius: 12,
	},
});


