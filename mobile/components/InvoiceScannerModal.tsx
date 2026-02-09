import React from 'react';
import { Modal, StyleSheet, View, TouchableOpacity, Text } from 'react-native';
import InvoiceScanner from './InvoiceScanner';

interface InvoiceScannerModalProps {
  visible: boolean;
  fuelRecordId?: string;
  onSuccess?: (invoiceData: any) => void;
  onError?: (error: string) => void;
  onClose: () => void;
}

export default function InvoiceScannerModal({
  visible,
  fuelRecordId,
  onSuccess,
  onError,
  onClose,
}: InvoiceScannerModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Quét hóa đơn</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>
        
        <InvoiceScanner
          fuelRecordId={fuelRecordId || '00000000-0000-0000-0000-000000000000'}
          onSuccess={(data) => {
            onSuccess?.(data);
          }}
          onError={(error) => {
            onError?.(error);
          }}
          onCancel={onClose}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 24,
    color: '#9CA3AF',
  },
});
