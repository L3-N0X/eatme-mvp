import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function ScannerScreen() {
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [scannedBarcodes, setScannedBarcodes] = useState<string[]>([]);
  const lastScannedTime = useRef<number>(0);

  if (!permission) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#adc178" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.message}>We need your permission to use the camera</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={requestPermission} activeOpacity={0.8}>
          <Text style={styles.primaryButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  function toggleCameraFacing() {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  }

  const handleBarcodeScanned = ({ type, data }: { type: string; data: string }) => {
    const now = Date.now();
    // 1.5 seconds delay between scans
    if (now - lastScannedTime.current > 1500) {
      lastScannedTime.current = now;
      setScannedData(data);
      setScannedBarcodes((prev) => [...prev, data]);
      console.log('Scanned barcode:', data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <CameraView 
        style={styles.camera} 
        facing={facing}
        onBarcodeScanned={handleBarcodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "qr"],
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.topControls}>
            <TouchableOpacity style={styles.iconButton} onPress={() => router.back()} activeOpacity={0.8}>
              <MaterialIcons name="close" size={28} color="#283618" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.scanArea}>
            <View style={styles.scanFrame} />
          </View>

          <View style={styles.bottomControls}>
            <TouchableOpacity style={styles.iconButton} onPress={toggleCameraFacing} activeOpacity={0.8}>
              <MaterialIcons name="flip-camera-ios" size={28} color="#283618" />
            </TouchableOpacity>
          </View>
        </View>
      </CameraView>

      <View style={styles.resultContainer}>
        <View style={styles.resultCard}>
          <MaterialIcons name="qr-code" size={24} color="#6c584c" />
          <View style={styles.resultTextContainer}>
            <Text style={styles.resultLabel}>
              {scannedBarcodes.length > 0 ? `Scanned ${scannedBarcodes.length} item(s)` : 'Last Scanned Code'}
            </Text>
            <Text style={styles.resultValue}>
              {scannedData ? scannedData : 'Waiting for barcode...'}
            </Text>
          </View>
        </View>
        
        <TouchableOpacity 
          style={styles.finishButton} 
          onPress={() => {
            if (scannedBarcodes.length > 0) {
              router.push({ pathname: '/scanned-items', params: { barcodes: JSON.stringify(scannedBarcodes) } });
            } else {
              router.back();
            }
          }} 
          activeOpacity={0.8}
        >
          <Text style={styles.finishButtonText}>Finish Scanning</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0ead2',
    padding: 24,
  },
  message: {
    textAlign: 'center',
    marginBottom: 24,
    fontSize: 16,
    color: '#283618',
  },
  primaryButton: {
    backgroundColor: '#adc178',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 24,
  },
  primaryButtonText: {
    color: '#283618',
    fontSize: 18,
    fontWeight: 'bold',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'space-between',
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 24,
  },
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 40,
    paddingHorizontal: 24,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#dde5b6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#adc178',
    borderRadius: 24,
    backgroundColor: 'transparent',
  },
  resultContainer: {
    backgroundColor: '#f0ead2',
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  resultCard: {
    backgroundColor: '#dde5b6',
    padding: 16,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  resultLabel: {
    fontSize: 12,
    color: '#606c38',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resultValue: {
    fontSize: 16,
    color: '#283618',
    fontWeight: 'bold',
    marginTop: 4,
  },
  finishButton: {
    backgroundColor: '#283618',
    paddingVertical: 16,
    borderRadius: 20,
    alignItems: 'center',
    marginTop: 16,
  },
  finishButtonText: {
    color: '#f0ead2',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
