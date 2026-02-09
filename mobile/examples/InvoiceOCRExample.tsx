/**
 * Invoice OCR Integration Example
 * 
 * This file shows how to integrate the Invoice OCR feature
 * into your fuel tracking screens.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import InvoiceScannerModal from '@/components/InvoiceScannerModal';

/**
 * Example 1: Simple Integration
 * Just add a button and modal to your existing form
 */
export function SimpleInvoiceOCRExample() {
  const [showScanner, setShowScanner] = useState(false);
  const [fuelAmount, setFuelAmount] = useState('');
  const [totalCost, setTotalCost] = useState('');
  const [pricePerLiter, setPricePerLiter] = useState('');

  return (
    <View style={styles.container}>
      {/* Scan Button */}
      <TouchableOpacity
        style={styles.scanButton}
        onPress={() => setShowScanner(true)}
      >
        <Text style={styles.scanButtonText}>🔍 Scan Invoice</Text>
      </TouchableOpacity>

      {/* Your existing form fields */}
      <Text>Fuel Amount: {fuelAmount}</Text>
      <Text>Total Cost: {totalCost}</Text>
      <Text>Price/Liter: {pricePerLiter}</Text>

      {/* Invoice Scanner Modal */}
      <InvoiceScannerModal
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onSuccess={(data) => {
          // Auto-fill form
          if (data.fuel_quantity) setFuelAmount(data.fuel_quantity.toString());
          if (data.total_amount) setTotalCost(data.total_amount.toString());
          if (data.unit_price) setPricePerLiter(data.unit_price.toString());
          
          Alert.alert('Success', 'Invoice data loaded!');
        }}
        onError={(error) => {
          Alert.alert('Error', error);
        }}
      />
    </View>
  );
}

/**
 * Example 2: Advanced Integration with Loading States
 * Shows loading indicator while OCR is processing
 */
export function AdvancedInvoiceOCRExample() {
  const [showScanner, setShowScanner] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    fuelAmount: '',
    totalCost: '',
    pricePerLiter: '',
    stationName: '',
    invoiceNumber: '',
  });

  const handleScanSuccess = (data: any) => {
    setProcessing(true);

    // Simulate processing delay
    setTimeout(() => {
      setFormData({
        fuelAmount: data.fuel_quantity?.toString() || '',
        totalCost: data.total_amount?.toString() || '',
        pricePerLiter: data.unit_price?.toString() || '',
        stationName: data.station_name || '',
        invoiceNumber: data.invoice_number || '',
      });

      setProcessing(false);
      setShowScanner(false);

      Alert.alert(
        '✅ Success',
        'Invoice scanned successfully! Please review the data.',
        [{ text: 'OK' }]
      );
    }, 1000);
  };

  return (
    <View style={styles.container}>
      {/* Scan Button with Loading State */}
      <TouchableOpacity
        style={[styles.scanButton, processing && styles.scanButtonDisabled]}
        onPress={() => setShowScanner(true)}
        disabled={processing}
      >
        {processing ? (
          <>
            <ActivityIndicator size="small" color="#1A1A1A" />
            <Text style={styles.scanButtonText}>Processing...</Text>
          </>
        ) : (
          <Text style={styles.scanButtonText}>🔍 Scan Invoice</Text>
        )}
      </TouchableOpacity>

      {/* Form Fields */}
      <View style={styles.form}>
        <FormField label="Fuel Amount" value={formData.fuelAmount} />
        <FormField label="Total Cost" value={formData.totalCost} />
        <FormField label="Price/Liter" value={formData.pricePerLiter} />
        <FormField label="Station" value={formData.stationName} />
        <FormField label="Invoice #" value={formData.invoiceNumber} />
      </View>

      {/* Scanner Modal */}
      <InvoiceScannerModal
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onSuccess={handleScanSuccess}
        onError={(error) => {
          setProcessing(false);
          Alert.alert('OCR Error', error);
        }}
      />
    </View>
  );
}

/**
 * Example 3: Manager Verification Screen
 * Shows how to use the verification screen for managers
 */
export function ManagerVerificationExample() {
  const [selectedTrip, setSelectedTrip] = useState<string | null>(null);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Invoice Verification</Text>
      
      {/* This would be imported from InvoiceVerificationScreen */}
      {/* 
      <InvoiceVerificationScreen
        tripId={selectedTrip}
        onVerified={(invoiceId) => {
          console.log('Verified invoice:', invoiceId);
          // Refresh data, show success message, etc.
        }}
      />
      */}
      
      <Text style={styles.info}>
        Managers can review and verify invoices here
      </Text>
    </View>
  );
}

/**
 * Helper Component: Form Field Display
 */
function FormField({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value || '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#0A0A0A',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 20,
  },
  scanButton: {
    backgroundColor: '#F2C94C',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  scanButtonDisabled: {
    opacity: 0.6,
  },
  scanButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  form: {
    gap: 16,
  },
  field: {
    backgroundColor: '#1A1A1A',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  fieldLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  fieldValue: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  info: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 20,
  },
});

/**
 * API Usage Examples
 */

// Upload invoice
/*
import { api } from '@/lib/api';

const uploadInvoice = async (imageUri: string) => {
  try {
    const response = await api.uploadInvoice('fuel-record-id', imageUri);
    console.log('Invoice uploaded:', response.invoice_id);
    
    // Poll for results
    const checkStatus = setInterval(async () => {
      const invoice = await api.getInvoice(response.invoice_id);
      
      if (invoice.status === 'extracted') {
        clearInterval(checkStatus);
        console.log('OCR complete:', invoice);
      }
    }, 2000);
  } catch (error) {
    console.error('Upload failed:', error);
  }
};
*/

// List invoices
/*
const listInvoices = async (tripId: string) => {
  try {
    const invoices = await api.listInvoices(tripId);
    console.log('Found invoices:', invoices.length);
  } catch (error) {
    console.error('List failed:', error);
  }
};
*/

// Verify invoice (Manager only)
/*
const verifyInvoice = async (invoiceId: string, approved: boolean) => {
  try {
    await api.verifyInvoice(invoiceId, {
      approved,
      notes: 'Looks good!',
    });
    console.log('Invoice verified');
  } catch (error) {
    console.error('Verification failed:', error);
  }
};
*/
