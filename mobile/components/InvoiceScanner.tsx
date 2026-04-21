import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from '@/lib/api';
import { InvoiceData } from '@/types/invoice';

interface InvoiceScannerProps {
  fuelRecordId: string;
  onSuccess?: (invoiceData: Partial<InvoiceData>) => void;
  onError?: (error: string) => void;
  onCancel?: () => void;
}

export default function InvoiceScanner({
  fuelRecordId,
  onSuccess,
  onError,
  onCancel,
}: InvoiceScannerProps) {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Lỗi', 'Cần quyền truy cập camera để chụp hóa đơn');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const uploadInvoice = async () => {
    if (!imageUri) return;

    setUploading(true);
    try {
      // Upload invoice
      const response = await api.uploadInvoice(fuelRecordId, imageUri);
      
      if (!response || !response.invoice_id) {
        throw new Error('Invalid response from server');
      }
      
      Alert.alert('Thành công', 'Đang xử lý hóa đơn...');
      
      // Poll for OCR results
      setProcessing(true);
      pollInvoiceStatus(response.invoice_id);
      
    } catch (error: any) {
      console.error('❌ [Invoice Upload Error]', error);
      const errorMsg = error.message || 'Không thể tải lên hóa đơn';
      Alert.alert('Lỗi', errorMsg);
      onError?.(errorMsg);
      setProcessing(false);
    } finally {
      setUploading(false);
    }
  };

  const pollInvoiceStatus = async (invoiceId: string) => {
    let attempts = 0;
    const maxAttempts = 20; // 20 attempts * 2s = 40s max

    const poll = setInterval(async () => {
      attempts++;
      
      try {
        const invoice = await api.getInvoice(invoiceId) as InvoiceData;
        
        if (invoice.status === 'extracted') {
          clearInterval(poll);
          setProcessing(false);
          setInvoiceData(invoice);
          
          // Auto-fill form if callback provided
          console.log('✅ [Invoice Scanner] OCR completed, invoice data:', JSON.stringify(invoice, null, 2));
          
          if (onSuccess) {
            const dataToFill = {
              total_amount: invoice.total_amount,
              fuel_quantity: invoice.fuel_quantity,
              unit_price: invoice.unit_price,
              invoice_number: invoice.invoice_number,
            };
            console.log('📝 [Invoice Scanner] Calling onSuccess with data:', JSON.stringify(dataToFill, null, 2));
            onSuccess(dataToFill);
          } else {
            console.warn('⚠️ [Invoice Scanner] No onSuccess callback provided');
          }
        } else if (invoice.status === 'failed') {
          clearInterval(poll);
          setProcessing(false);
          const errorMsg = invoice.error_message || 'Không thể đọc hóa đơn. Vui lòng thử lại.';
          Alert.alert('Lỗi', errorMsg);
          onError?.(errorMsg);
        }
        
        if (attempts >= maxAttempts) {
          clearInterval(poll);
          setProcessing(false);
          const errorMsg = 'Xử lý hóa đơn mất quá nhiều thời gian';
          Alert.alert('Timeout', errorMsg);
          onError?.(errorMsg);
        }
      } catch (error) {
        // Continue polling on error
      }
    }, 2000); // Poll every 2 seconds
  };

  const retake = () => {
    setImageUri(null);
    setInvoiceData(null);
  };

  return (
    <View style={styles.container}>
      {!imageUri ? (
        <View style={styles.emptyState}>
          <Text style={styles.title}>Chụp hóa đơn nhiên liệu</Text>
          <Text style={styles.subtitle}>
            Hệ thống sẽ tự động đọc thông tin từ hóa đơn
          </Text>
          
          <TouchableOpacity style={styles.cameraButton} onPress={pickImage}>
            <Text style={styles.cameraIcon}>📷</Text>
            <Text style={styles.cameraText}>Chụp hóa đơn</Text>
          </TouchableOpacity>
          
          {onCancel && (
            <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
              <Text style={styles.cancelText}>Bỏ qua</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.previewContainer}>
          <Text style={styles.title}>Xác nhận hóa đơn</Text>
          
          <Image source={{ uri: imageUri }} style={styles.preview} />
          
          {invoiceData && (
            <View style={styles.dataCard}>
              <Text style={styles.dataTitle}>Thông tin đã đọc:</Text>
              <View style={styles.dataRow}>
                <Text style={styles.dataLabel}>Tổng tiền:</Text>
                <Text style={styles.dataValue}>
                  {invoiceData.total_amount?.toLocaleString()} đ
                </Text>
              </View>
              <View style={styles.dataRow}>
                <Text style={styles.dataLabel}>Số lượng:</Text>
                <Text style={styles.dataValue}>
                  {invoiceData.fuel_quantity} lít
                </Text>
              </View>
              <View style={styles.dataRow}>
                <Text style={styles.dataLabel}>Đơn giá:</Text>
                <Text style={styles.dataValue}>
                  {invoiceData.unit_price?.toLocaleString()} đ/lít
                </Text>
              </View>
              <View style={styles.confidenceBadge}>
                <Text style={styles.confidenceText}>
                  Độ chính xác: {Math.round((invoiceData.ocr_confidence || 0) * 100)}%
                </Text>
              </View>
            </View>
          )}
          
          <View style={styles.actions}>
            {!processing && !uploading && !invoiceData && (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.retakeButton]}
                  onPress={retake}
                >
                  <Text style={styles.retakeText}>Chụp lại</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.actionButton, styles.uploadButton]}
                  onPress={uploadInvoice}
                >
                  <Text style={styles.uploadText}>Xác nhận</Text>
                </TouchableOpacity>
              </>
            )}
            
            {(uploading || processing) && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#F2C94C" />
                <Text style={styles.loadingText}>
                  {uploading ? 'Đang tải lên...' : 'Đang đọc hóa đơn...'}
                </Text>
              </View>
            )}
            
            {invoiceData && (
              <TouchableOpacity
                style={[styles.actionButton, styles.doneButton]}
                onPress={() => onCancel?.()}
              >
                <Text style={styles.doneText}>Hoàn tất</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 32,
  },
  cameraButton: {
    backgroundColor: '#F2C94C',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  cameraIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  cameraText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  cancelText: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  previewContainer: {
    flex: 1,
    padding: 16,
  },
  preview: {
    width: '100%',
    height: 400,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#1A1A1A',
  },
  dataCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  dataTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dataLabel: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  dataValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  confidenceBadge: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#F2C94C20',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  confidenceText: {
    fontSize: 12,
    color: '#F2C94C',
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  retakeButton: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  retakeText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  uploadButton: {
    backgroundColor: '#F2C94C',
  },
  uploadText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  doneButton: {
    backgroundColor: '#10B981',
  },
  doneText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
});
