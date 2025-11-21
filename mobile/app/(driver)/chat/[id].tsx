import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useChatStore } from '@/store/chat';
import { useAuth } from '@/store/auth';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';

export default function ChatRoomScreen() {
  const { id } = useLocalSearchParams();
  const roomId = id as string;
  
  const { messages, currentRoom, isLoading, fetchMessages, sendMessage, markAsRead } = useChatStore();
  const { user } = useAuth();
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (roomId) {
      fetchMessages(roomId);
      
      // Auto-refresh every 5 seconds
      const interval = setInterval(() => {
        fetchMessages(roomId);
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [roomId]);

  useEffect(() => {
    // Mark unread messages as read
    const unreadIds = messages
      .filter(msg => !msg.is_read && msg.sender_id !== user?.id)
      .map(msg => msg.id);
    
    if (unreadIds.length > 0) {
      markAsRead(unreadIds);
    }
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || isSending) return;

    const text = inputText.trim();
    setInputText('');
    setIsSending(true);

    try {
      await sendMessage(roomId, {
        message_type: 'text',
        content: text,
      });
      
      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể gửi tin nhắn');
      setInputText(text);
    } finally {
      setIsSending(false);
    }
  };

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Cần quyền truy cập', 'Vui lòng cấp quyền truy cập thư viện ảnh');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      // TODO: Upload image and send
      Alert.alert('Tính năng đang phát triển', 'Upload ảnh sẽ được hỗ trợ sớm');
    }
  };

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Cần quyền truy cập', 'Vui lòng cấp quyền truy cập camera');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      // TODO: Upload image and send
      Alert.alert('Tính năng đang phát triển', 'Upload ảnh sẽ được hỗ trợ sớm');
    }
  };

  const handleSendLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Cần quyền truy cập', 'Vui lòng cấp quyền truy cập vị trí');
      return;
    }

    setIsSending(true);
    try {
      const location = await Location.getCurrentPositionAsync({});
      
      await sendMessage(roomId, {
        message_type: 'location',
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        content: 'Vị trí hiện tại',
      });

      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể lấy vị trí');
    } finally {
      setIsSending(false);
    }
  };

  const handleAttachmentMenu = () => {
    Alert.alert(
      'Đính kèm',
      'Chọn loại tệp đính kèm',
      [
        { text: 'Chụp ảnh', onPress: handleTakePhoto },
        { text: 'Chọn ảnh', onPress: handlePickImage },
        { text: 'Gửi vị trí', onPress: handleSendLocation },
        { text: 'Hủy', style: 'cancel' },
      ]
    );
  };

  const renderMessage = ({ item }: { item: any }) => {
    // For driver app: driver's messages = right (blue), manager's messages = left (white)
    const isMyMessage = item.sender_role === 'driver' || 
                        (user?.role === 'driver' && item.sender_id === user?.id);
    const showAvatar = !isMyMessage;

    return (
      <View style={[styles.messageContainer, isMyMessage && styles.myMessageContainer]}>
        {showAvatar && (
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {item.sender_name.charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
        )}

        <View style={[styles.messageBubble, isMyMessage ? styles.myBubble : styles.otherBubble]}>
          {!isMyMessage && (
            <Text style={styles.senderName}>{item.sender_name}</Text>
          )}

          {item.message_type === 'text' && (
            <Text style={[styles.messageText, isMyMessage && styles.myMessageText]}>
              {item.content}
            </Text>
          )}

          {item.message_type === 'image' && (
            <View>
              <Image
                source={{ uri: item.file_url }}
                style={styles.messageImage}
                resizeMode="cover"
              />
              {item.content && (
                <Text style={[styles.messageText, isMyMessage && styles.myMessageText]}>
                  {item.content}
                </Text>
              )}
            </View>
          )}

          {item.message_type === 'location' && (
            <View style={styles.locationMessage}>
              <Ionicons name="location" size={24} color={isMyMessage ? '#fff' : '#2563eb'} />
              <Text style={[styles.messageText, isMyMessage && styles.myMessageText]}>
                {item.content || 'Vị trí'}
              </Text>
              <Text style={[styles.locationCoords, isMyMessage && styles.myMessageText]}>
                {item.latitude?.toFixed(6)}, {item.longitude?.toFixed(6)}
              </Text>
            </View>
          )}

          <Text style={[styles.timestamp, isMyMessage && styles.myTimestamp]}>
            {new Date(item.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
            {isMyMessage && item.is_read && (
              <Text style={styles.readStatus}> ✓✓</Text>
            )}
          </Text>
        </View>
      </View>
    );
  };

  if (isLoading && messages.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {currentRoom?.name || 'Chat'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {currentRoom?.driver_name || 'Quản lý'}
          </Text>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
      />

      {/* Input */}
      <View style={styles.inputContainer}>
        <TouchableOpacity
          style={styles.attachButton}
          onPress={handleAttachmentMenu}
          disabled={isSending}
        >
          <Ionicons name="add-circle" size={32} color="#2563eb" />
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Nhập tin nhắn..."
          placeholderTextColor="#9ca3af"
          multiline
          maxLength={1000}
          editable={!isSending}
        />

        <TouchableOpacity
          style={[styles.sendButton, (!inputText.trim() || isSending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim() || isSending}
        >
          {isSending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  backButton: {
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  messagesList: {
    padding: 16,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    maxWidth: '80%',
  },
  myMessageContainer: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  avatarContainer: {
    marginRight: 8,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  messageBubble: {
    borderRadius: 16,
    padding: 12,
    maxWidth: '100%',
  },
  myBubble: {
    backgroundColor: '#2563eb',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 4,
  },
  senderName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 15,
    color: '#1f2937',
    lineHeight: 20,
  },
  myMessageText: {
    color: '#fff',
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 8,
    marginBottom: 4,
  },
  locationMessage: {
    alignItems: 'center',
  },
  locationCoords: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 4,
  },
  timestamp: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  myTimestamp: {
    color: '#e5e7eb',
  },
  readStatus: {
    color: '#60a5fa',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
  },
  attachButton: {
    marginRight: 8,
    marginBottom: 4,
  },
  input: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 15,
    maxHeight: 100,
    marginRight: 8,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
});
