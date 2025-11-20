import React, { useState } from 'react';
import { View, Text, Pressable, Modal, StyleSheet, Vibration, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useSOS from '@/store/sos';

export default function SOSButton() {
  const [showModal, setShowModal] = useState(false);
  const { triggerManualSOS, sosActive, sosCountdown, sosType, cancelSOS } = useSOS();

  const handleSOSPress = () => {
    Vibration.vibrate(100);
    setShowModal(true);
  };

  const confirmSOS = async (note?: string) => {
    setShowModal(false);
    Vibration.vibrate([0, 200, 100, 200]);
    await triggerManualSOS(note);
    
    Alert.alert(
      '🚨 SOS Đã Gửi',
      'Cảnh báo khẩn cấp đã được gửi đến trung tâm điều phối. Chúng tôi sẽ liên hệ với bạn ngay.',
      [{ text: 'OK' }]
    );
  };

  const handleCallEmergency = (number: string) => {
    Linking.openURL(`tel:${number}`);
  };

  // Auto-crash countdown modal
  if (sosActive && sosType === 'auto_crash' && sosCountdown > 0) {
    return (
      <Modal visible={true} transparent animationType="fade">
        <View style={styles.crashModalOverlay}>
          <View style={styles.crashModalContent}>
            <Ionicons name="warning" size={80} color="#ef4444" />
            <Text style={styles.crashTitle}>Phát hiện va chạm!</Text>
            <Text style={styles.crashMessage}>
              SOS sẽ tự động gửi trong
            </Text>
            <Text style={styles.countdown}>{sosCountdown}s</Text>
            
            <Pressable
              style={styles.imOkButton}
              onPress={cancelSOS}
            >
              <Text style={styles.imOkButtonText}>Tôi Ổn - Hủy SOS</Text>
            </Pressable>
            
            <Pressable
              style={styles.sendNowButton}
              onPress={() => {
                cancelSOS();
                confirmSOS('Va chạm tự động phát hiện');
              }}
            >
              <Text style={styles.sendNowButtonText}>Gửi SOS Ngay</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <>
      {/* Floating SOS Button */}
      <Pressable
        style={({ pressed }) => [
          styles.sosButton,
          pressed && styles.sosButtonPressed,
        ]}
        onPress={handleSOSPress}
        onLongPress={() => confirmSOS('SOS khẩn cấp')}
      >
        <Ionicons name="alert-circle" size={32} color="white" />
        <Text style={styles.sosButtonText}>SOS</Text>
      </Pressable>

      {/* SOS Confirmation Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Ionicons name="alert-circle" size={60} color="#ef4444" />
              <Text style={styles.modalTitle}>Cảnh Báo Khẩn Cấp</Text>
            </View>

            <Text style={styles.modalDescription}>
              Bạn có chắc chắn muốn gửi tín hiệu SOS? Trung tâm điều phối sẽ nhận được cảnh báo ngay lập tức.
            </Text>

            <View style={styles.quickActions}>
              <Text style={styles.quickActionsTitle}>Hoặc gọi trực tiếp:</Text>
              
              <Pressable
                style={styles.callButton}
                onPress={() => handleCallEmergency('114')}
              >
                <Ionicons name="call" size={20} color="white" />
                <Text style={styles.callButtonText}>Cảnh sát: 114</Text>
              </Pressable>

              <Pressable
                style={styles.callButton}
                onPress={() => handleCallEmergency('115')}
              >
                <Ionicons name="call" size={20} color="white" />
                <Text style={styles.callButtonText}>Cứu thương: 115</Text>
              </Pressable>

              <Pressable
                style={styles.callButton}
                onPress={() => handleCallEmergency('113')}
              >
                <Ionicons name="call" size={20} color="white" />
                <Text style={styles.callButtonText}>Cứu hỏa: 113</Text>
              </Pressable>
            </View>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setShowModal(false)}
              >
                <Text style={styles.cancelButtonText}>Hủy</Text>
              </Pressable>

              <Pressable
                style={styles.confirmButton}
                onPress={() => confirmSOS()}
              >
                <Text style={styles.confirmButtonText}>Gửi SOS</Text>
              </Pressable>
            </View>

            <Text style={styles.modalHint}>
              💡 Giữ nút SOS 2 giây để gửi nhanh
            </Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  sosButton: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    zIndex: 1000,
  },
  sosButtonPressed: {
    transform: [{ scale: 0.95 }],
    backgroundColor: '#dc2626',
  },
  sosButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 12,
  },
  modalDescription: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  quickActions: {
    marginBottom: 24,
  },
  quickActionsTitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
    textAlign: 'center',
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 8,
  },
  callButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  confirmButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  modalHint: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
  },
  // Auto-crash modal
  crashModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(239, 68, 68, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  crashModalContent: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
  },
  crashTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ef4444',
    marginTop: 16,
    marginBottom: 8,
  },
  crashMessage: {
    fontSize: 18,
    color: '#6b7280',
    marginBottom: 8,
  },
  countdown: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#ef4444',
    marginVertical: 16,
  },
  imOkButton: {
    width: '100%',
    padding: 18,
    borderRadius: 12,
    backgroundColor: '#10b981',
    alignItems: 'center',
    marginBottom: 12,
  },
  imOkButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  sendNowButton: {
    width: '100%',
    padding: 18,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    alignItems: 'center',
  },
  sendNowButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
});
