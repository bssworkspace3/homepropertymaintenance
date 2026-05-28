import { useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, ActivityIndicator,
  Alert, Image, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import * as ImagePicker from 'expo-image-picker';

export type ScanExtractedFields = {
  name?: string;
  brand?: string;
  modelNumber?: string;
  serialNumber?: string;
  manufacturer?: string;
  purchaseDate?: string;
  warrantyExpiry?: string;
  location?: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  subcategoryName?: string;
  onAutoFilled: (fields: ScanExtractedFields, count: number) => void;
};

export default function ScanPhotoModal({ visible, onClose, onAutoFilled, subcategoryName }: Props) {
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const resetAndClose = () => {
    setPhotoUri(null);
    setPhotoBase64(null);
    setScanning(false);
    onClose();
  };

  const pickPhoto = async (source: 'camera' | 'library') => {
    try {
      const perm = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission needed', 'Please allow access to continue.');
        return;
      }
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.8 });
      if (!result.canceled && result.assets[0]) {
        setPhotoUri(result.assets[0].uri);
        setPhotoBase64(result.assets[0].base64 ?? null);
      }
    } catch {
      Alert.alert('Error', 'Could not access photo source.');
    }
  };

  const handleCapture = () => {
    if (Platform.OS === 'web') {
      pickPhoto('library');
      return;
    }
    Alert.alert('Take Photo', '', [
      { text: 'Camera', onPress: () => pickPhoto('camera') },
      { text: 'Photo Library', onPress: () => pickPhoto('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleUseDetails = async () => {
    if (!photoBase64) {
      handleCapture();
      return;
    }
    const apiKey = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;
    if (!apiKey) {
      Alert.alert('Not configured', 'Add EXPO_PUBLIC_ANTHROPIC_API_KEY to your .env file.');
      return;
    }
    setScanning(true);
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-5',
          max_tokens: 800,
          messages: [{
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: photoBase64 } },
              {
                type: 'text',
                text: `Extract appliance info from this image. Return ONLY valid JSON with these exact keys (use null if not found): brand, model_number, serial_number, manufacturer, purchase_date (YYYY-MM-DD format), warranty_expiry (YYYY-MM-DD format), location, name (descriptive like "Samsung French Door Refrigerator"). No markdown, just JSON.`,
              },
            ],
          }],
        }),
      });
      const data = await response.json();
      const text = data.content?.[0]?.text ?? '{}';
      const fields = JSON.parse(text.replace(/```json|```/g, '').trim());

      const extracted: ScanExtractedFields = {};
      let count = 0;
      const trySet = (key: keyof ScanExtractedFields, val: any) => {
        if (val && val !== 'null') { (extracted as any)[key] = String(val); count++; }
      };
      trySet('name', fields.name);
      trySet('brand', fields.brand);
      trySet('modelNumber', fields.model_number);
      trySet('serialNumber', fields.serial_number);
      trySet('manufacturer', fields.manufacturer);
      trySet('purchaseDate', fields.purchase_date);
      trySet('warrantyExpiry', fields.warranty_expiry);
      trySet('location', fields.location);

      onAutoFilled(extracted, count);
      resetAndClose();
    } catch {
      Alert.alert('Scan failed', 'Could not read the image. Please fill in manually.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={resetAndClose}>
      <View style={{
        flex: 1, backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'center', alignItems: 'center', padding: 16,
      }}>
        <View style={{
          backgroundColor: Colors.card, borderRadius: 16,
          width: '95%', maxWidth: 420, overflow: 'hidden',
        }}>
          {/* Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between',
            padding: 20, paddingBottom: 12,
          }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 }}>
                Snap to auto-fill
              </Text>
              <Text style={{ fontSize: 12, color: Colors.textSecondary, lineHeight: 17 }}>
                Take a photo of the model/serial label — we'll read the make, model, year, and specs and pre-fill the form for you.
              </Text>
            </View>
            <TouchableOpacity
              onPress={resetAndClose}
              style={{
                width: 28, height: 28, borderRadius: 14,
                backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center',
              }}>
              <Ionicons name="close" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Viewfinder */}
          <View style={{
            marginHorizontal: 16, marginBottom: 12, borderRadius: 12, height: 210,
            backgroundColor: '#0F172A', overflow: 'hidden',
            alignItems: 'center', justifyContent: 'center',
          }}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            ) : (
              <>
                {/* Frame guides */}
                <View style={{ position: 'absolute', width: '72%', height: '55%' }}>
                  {[
                    { top: 0, left: 0 } as any,
                    { top: 0, right: 0 } as any,
                    { bottom: 0, left: 0 } as any,
                    { bottom: 0, right: 0 } as any,
                  ].map((pos, i) => {
                    const isRight = 'right' in pos;
                    const isBottom = 'bottom' in pos;
                    return (
                      <View key={i} style={[{
                        position: 'absolute', width: 24, height: 24,
                        borderColor: Colors.primary,
                        borderTopWidth: isBottom ? 0 : 2.5,
                        borderBottomWidth: isBottom ? 2.5 : 0,
                        borderLeftWidth: isRight ? 0 : 2.5,
                        borderRightWidth: isRight ? 2.5 : 0,
                      }, pos]} />
                    );
                  })}
                </View>

                {/* Center icon + text */}
                <View style={{ alignItems: 'center', gap: 10 }}>
                  <View style={{
                    width: 44, height: 44, backgroundColor: Colors.primary,
                    borderRadius: 10, alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Ionicons name="grid-outline" size={24} color="white" />
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: 'white', textAlign: 'center' }}>
                    Center the rating plate in frame
                  </Text>
                  <Text style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', paddingHorizontal: 20 }}>
                    {subcategoryName
                      ? `Usually on the back panel or inside the door`
                      : 'Usually inside the fridge door or on the back panel'}
                  </Text>
                </View>

                {/* Bottom bar */}
                <View style={{
                  position: 'absolute', bottom: 0, left: 0, right: 0, height: 32,
                  backgroundColor: 'rgba(0,0,0,0.4)',
                }} />
              </>
            )}
          </View>

          {/* Capture + Upload buttons */}
          <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 10 }}>
            <TouchableOpacity
              onPress={handleCapture}
              disabled={scanning}
              style={{
                flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                gap: 8, paddingVertical: 13, borderRadius: 10,
                backgroundColor: Colors.primary, opacity: scanning ? 0.7 : 1,
              }}>
              <Ionicons name="camera-outline" size={18} color="white" />
              <Text style={{ fontSize: 14, fontWeight: '700', color: 'white' }}>Capture photo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => pickPhoto('library')}
              disabled={scanning}
              style={{
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                gap: 6, paddingHorizontal: 16, borderRadius: 10,
                borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card,
              }}>
              <Ionicons name="cloud-upload-outline" size={16} color={Colors.textSecondary} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.textSecondary }}>Upload</Text>
            </TouchableOpacity>
          </View>

          {/* Info note */}
          <View style={{
            flexDirection: 'row', alignItems: 'flex-start', gap: 6,
            paddingHorizontal: 16, marginBottom: 14,
          }}>
            <Ionicons name="information-circle-outline" size={14} color={Colors.textMuted} style={{ marginTop: 1 }} />
            <Text style={{ fontSize: 11, color: Colors.textMuted, flex: 1, lineHeight: 16 }}>
              Capture the rating plate, model sticker, or purchase receipt. We'll also pull warranty info, manuals and recall notices automatically.
            </Text>
          </View>

          {/* Footer */}
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            paddingHorizontal: 16, paddingBottom: 16, paddingTop: 10,
            borderTopWidth: 1, borderTopColor: Colors.border,
          }}>
            <TouchableOpacity onPress={resetAndClose}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary, fontWeight: '500' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleUseDetails}
              disabled={scanning}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 6,
                paddingHorizontal: 18, paddingVertical: 10,
                borderRadius: 8, backgroundColor: Colors.primary,
                opacity: scanning ? 0.7 : 1,
              }}>
              {scanning && <ActivityIndicator size="small" color="white" />}
              <Text style={{ fontSize: 14, fontWeight: '700', color: 'white' }}>
                {scanning ? 'Scanning...' : 'Use these details →'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
