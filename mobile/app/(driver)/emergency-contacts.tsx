import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Modal,
  TextInput,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import useSOS from '@/store/sos';

export default function EmergencyContactsScreen() {
  const { emergencyContacts, loadEmergencyContacts, addEmergencyContact, deleteEmergencyContact } = useSOS();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newContact, setNewContact] = useState({
    contact_name: '',
    contact_phone: '',
    relationship: '',
    priority: 1,
  });

  useEffect(() => {
    loadEmergencyContacts();
  }, []);

  const handleAddContact = async () => {
    if (!newContact.contact_name || !newContact.contact_phone) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ tên và số điện thoại');
      return;
    }

    try {
      await addEmergencyContact(newContact);
      setShowAddModal(false);
      setNewContact({
        contact_name: '',
        contact_phone: '',
        relationship: '',
        priority: 1,
      });
      Alert.alert('Thành công', 'Đã thêm liên hệ khẩn cấp');
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể thêm liên hệ');
    }
  };

  const handleDeleteContact = (id: string, name: string) => {
    Alert.alert(
      'Xác nhận xóa',
      `Bạn có chắc muốn xóa liên hệ "${name}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteEmergencyContact(id);
              Alert.alert('Thành công', 'Đã xóa liên hệ');
            } catch (error) {
              Alert.alert('Lỗi', 'Không thể xóa liên hệ');
            }
          },
        },
      ]
    );
  };

  const handleCallContact = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  const renderContact = ({ item }: any) => (
    <View style={styles.contactCard}>
      <View style={styles.contactHeader}>
        <View style={styles.priorityBadge}>
          <Text style={styles.priorityText}>#{item.priority}</Text>
        </View>
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{item.contact_name}</Text>
          {item.relationship && (
            <Text style={styles.contactRelationship}>{item.relationship}</Text>
          )}
        </View>
      </View>

      <Text style={styles.contactPhone}>{item.contact_phone}</Text>

      <View style={styles.contactActions}>
        <Pressable
          style={styles.callButton}
          onPress={() => handleCallContact(item.contact_phone)}
        >
          <Ionicons name="call" size={20} color="white" />
          <Text style={styles.callButtonText}>Gọi</Text>
        </Pressable>

        <Pressable
          style={styles.deleteButton}
          onPress={() => handleDeleteContact(item.id, item.contact_name)}
        >
          <Ionicons name="trash-outline" size={20} color="#ef4444" />
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </Pressable>
        <Text style={styles.headerTitle}>Liên Hệ Khẩn Cấp</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Info Banner */}
      <View style={styles.infoBanner}>
        <Ionicons name="information-circle" size={24} color="#3b82f6" />
        <Text style={styles.infoBannerText}>
          Những người này sẽ được liên hệ khi bạn gửi SOS
        </Text>
      </View>

      {/* Contacts List */}
      <FlatList
        data={emergencyContacts}
        renderItem={renderContact}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyStateText}>Chưa có liên hệ khẩn cấp</Text>
            <Text style={styles.emptyStateSubtext}>
              Thêm người thân hoặc bạn bè để họ được thông báo khi khẩn cấp
            </Text>
          </View>
        }
      />

      {/* Add Button */}
      <Pressable
        style={styles.addButton}
        onPress={() => setShowAddModal(true)}
      >
        <Ionicons name="add" size={28} color="white" />
      </Pressable>

      {/* Add Contact Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Thêm Liên Hệ Khẩn Cấp</Text>

            <TextInput
              style={styles.input}
              placeholder="Họ và tên *"
              value={newContact.contact_name}
              onChangeText={(text) =>
                setNewContact({ ...newContact, contact_name: text })
              }
            />

            <TextInput
              style={styles.input}
              placeholder="Số điện thoại *"
              value={newContact.contact_phone}
              onChangeText={(text) =>
                setNewContact({ ...newContact, contact_phone: text })
              }
              keyboardType="phone-pad"
            />

            <TextInput
              style={styles.input}
              placeholder="Mối quan hệ (vd: Vợ/chồng, Con, Bạn)"
              value={newContact.relationship}
              onChangeText={(text) =>
                setNewContact({ ...newContact, relationship: text })
              }
            />

            <View style={styles.prioritySelector}>
              <Text style={styles.priorityLabel}>Độ ưu tiên:</Text>
              <View style={styles.priorityButtons}>
                {[1, 2, 3].map((priority) => (
                  <Pressable
                    key={priority}
                    style={[
                      styles.priorityButton,
                      newContact.priority === priority && styles.priorityButtonActive,
                    ]}
                    onPress={() => setNewContact({ ...newContact, priority })}
                  >
                    <Text
                      style={[
                        styles.priorityButtonText,
                        newContact.priority === priority && styles.priorityButtonTextActive,
                      ]}
                    >
                      {priority}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={styles.cancelButtonText}>Hủy</Text>
              </Pressable>

              <Pressable style={styles.saveButton} onPress={handleAddContact}>
                <Text style={styles.saveButtonText}>Lưu</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dbeafe',
    padding: 16,
    margin: 16,
    borderRadius: 12,
    gap: 12,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  contactCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  priorityBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 2,
  },
  contactRelationship: {
    fontSize: 14,
    color: '#6b7280',
  },
  contactPhone: {
    fontSize: 16,
    color: '#4b5563',
    marginBottom: 12,
  },
  contactActions: {
    flexDirection: 'row',
    gap: 12,
  },
  callButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10b981',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  callButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fee2e2',
    borderRadius: 8,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 20,
  },
  addButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  prioritySelector: {
    marginBottom: 20,
  },
  priorityLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  priorityButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  priorityButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#d1d5db',
    alignItems: 'center',
  },
  priorityButtonActive: {
    borderColor: '#3b82f6',
    backgroundColor: '#dbeafe',
  },
  priorityButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  priorityButtonTextActive: {
    color: '#3b82f6',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  saveButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
});
