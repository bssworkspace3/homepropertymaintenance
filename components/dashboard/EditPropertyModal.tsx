import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Modal,
  ScrollView, ActivityIndicator, Alert, Platform, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../constants';
import { usePropertyStore } from '../../stores';
import { supabase } from '../../lib/supabase';

type Props = {
  visible: boolean;
  propertyId: string | null;
  onClose: () => void;
  onDeleted: () => void;
};

const PROPERTY_TYPES = [
  { value: 'primary', label: 'Primary Residence', icon: 'home-outline' },
  { value: 'rental', label: 'Rental Property', icon: 'key-outline' },
  { value: 'vacation', label: 'Vacation Home', icon: 'sunny-outline' },
  { value: 'commercial', label: 'Commercial', icon: 'business-outline' },
  { value: 'other', label: 'Other', icon: 'ellipsis-horizontal-outline' },
];

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
];

export default function EditPropertyModal({ visible, propertyId, onClose, onDeleted }: Props) {
  const { properties, updateProperty, deleteProperty } = usePropertyStore();
  const property = properties.find(p => p.id === propertyId) as any;

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [propertyType, setPropertyType] = useState('primary');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | null>(null);
  const [showStatePicker, setShowStatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState('');

  // Pre-fill form when property loads
  useEffect(() => {
    if (property && visible) {
      setName(property.name ?? '');
      setAddress(property.address ?? '');
      setCity(property.city ?? '');
      setState(property.state ?? '');
      setZipCode(property.zip_code ?? property.zipCode ?? '');
      setPropertyType(property.type ?? 'primary');
      setExistingPhotoUrl(property.photo_url ?? property.photoUrl ?? null);
      setPhotoUri(null);
      setPhotoBase64(null);
    }
  }, [property, visible]);

  const handlePickPhoto = async (source: 'camera' | 'library') => {
    const permission = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      setPhotoBase64(result.assets[0].base64 ?? null);
      setExistingPhotoUrl(null);
    }
  };

  const handlePhotoPress = () => {
    if (Platform.OS === 'web') { handlePickPhoto('library'); return; }
    Alert.alert('Property Photo', 'Choose source', [
      { text: 'Camera', onPress: () => handlePickPhoto('camera') },
      { text: 'Photo Library', onPress: () => handlePickPhoto('library') },
      { text: 'Remove Photo', style: 'destructive', onPress: () => { setPhotoUri(null); setPhotoBase64(null); setExistingPhotoUrl(null); } },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSave = async () => {
    if (!name.trim()) { setError('Property name is required'); return; }
    if (!address.trim()) { setError('Address is required'); return; }
    if (!propertyId) return;
    setLoading(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      let photoUrl = existingPhotoUrl ?? undefined;

      // Upload new photo if selected
      if (photoBase64) {
        const fileName = `${session.user.id}/${Date.now()}.jpg`;
        const byteArray = Uint8Array.from(atob(photoBase64), c => c.charCodeAt(0));
        const { data: uploadData } = await supabase.storage
          .from('property-photos')
          .upload(fileName, byteArray, { contentType: 'image/jpeg', upsert: true });
        if (uploadData) {
          const { data: { publicUrl } } = supabase.storage
            .from('property-photos')
            .getPublicUrl(fileName);
          photoUrl = publicUrl;
        }
      }

      await updateProperty(propertyId, {
        name: name.trim(),
        address: address.trim(),
        city: city.trim() || undefined,
        state: state || undefined,
        zipCode: zipCode.trim() || undefined,
        type: propertyType,
        photoUrl,
      });

      onClose();
    } catch (e) {
      setError('Failed to update property.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    if (!propertyId) return;
    if (properties.length === 1) {
      Alert.alert('Cannot Delete', 'You must have at least one property.');
      return;
    }
    Alert.alert(
      'Delete Property',
      `Delete "${name}"? This will permanently remove all associated data including reminders, bills, repairs, tasks and appliances.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            setDeleteLoading(true);
            await deleteProperty(propertyId);
            setDeleteLoading(false);
            onDeleted();
          },
        },
      ]
    );
  };

  const fieldStyle = (val: string) => ({
    borderWidth: 1,
    borderColor: val.trim() ? Colors.success : Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14 as const,
    color: Colors.textPrimary,
    backgroundColor: val.trim() ? '#F0FDF4' : Colors.background,
    marginBottom: 14,
  });

  const currentPhoto = photoUri ?? existingPhotoUrl;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={{
        flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center', alignItems: 'center', padding: 16,
      }}>
        <View style={{
          backgroundColor: Colors.card, borderRadius: 16,
          width: '95%', maxWidth: 600, maxHeight: '90%',
          shadowColor: '#000', shadowOpacity: 0.25,
          shadowRadius: 20, elevation: 10, overflow: 'hidden',
        }}>
          {/* Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20, paddingVertical: 16,
            borderBottomWidth: 1, borderBottomColor: Colors.border,
            backgroundColor: Colors.headerBg,
          }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>
              Edit Property
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TouchableOpacity
                onPress={handleSave}
                disabled={loading}
                style={{
                  paddingHorizontal: 16, paddingVertical: 7,
                  borderRadius: 8, backgroundColor: Colors.primary,
                  opacity: loading ? 0.7 : 1,
                  flexDirection: 'row', alignItems: 'center', gap: 6,
                }}>
                {loading && <ActivityIndicator size="small" color="white" />}
                <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onClose}
                style={{
                  width: 32, height: 32, borderRadius: 16,
                  backgroundColor: Colors.background,
                  alignItems: 'center', justifyContent: 'center',
                  borderWidth: 1, borderColor: Colors.border,
                }}>
                <Ionicons name="close" size={16} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
            {error ? (
              <View style={{
                backgroundColor: '#FEF2F2', borderRadius: 8,
                padding: 10, marginBottom: 14,
                flexDirection: 'row', alignItems: 'center', gap: 6,
              }}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.danger} />
                <Text style={{ fontSize: 13, color: Colors.danger, flex: 1 }}>{error}</Text>
              </View>
            ) : null}

            {/* Property Photo */}
            <Text style={labelStyle}>Property Photo</Text>
            <TouchableOpacity
              onPress={handlePhotoPress}
              style={{
                height: 160, borderRadius: 10,
                borderWidth: 1.5,
                borderColor: currentPhoto ? Colors.success : Colors.border,
                borderStyle: currentPhoto ? 'solid' : 'dashed',
                backgroundColor: currentPhoto ? '#F0FDF4' : Colors.background,
                alignItems: 'center', justifyContent: 'center',
                marginBottom: 16, overflow: 'hidden',
              }}>
              {currentPhoto ? (
                <Image
                  source={{ uri: currentPhoto }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              ) : (
                <View style={{ alignItems: 'center', gap: 8 }}>
                  <Ionicons name="home-outline" size={36} color={Colors.textMuted} />
                  <Text style={{ fontSize: 13, color: Colors.textMuted }}>
                    Tap to upload property photo
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Property Type */}
            <Text style={labelStyle}>Property Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {PROPERTY_TYPES.map(type => (
                <TouchableOpacity
                  key={type.value}
                  onPress={() => setPropertyType(type.value)}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                    paddingHorizontal: 14, paddingVertical: 8,
                    borderRadius: 20, borderWidth: 1,
                    borderColor: propertyType === type.value ? Colors.primary : Colors.border,
                    backgroundColor: propertyType === type.value ? Colors.primaryLight : Colors.card,
                  }}>
                  <Ionicons
                    name={type.icon as any} size={14}
                    color={propertyType === type.value ? Colors.primary : Colors.textSecondary}
                  />
                  <Text style={{
                    fontSize: 13,
                    color: propertyType === type.value ? Colors.primary : Colors.textSecondary,
                    fontWeight: propertyType === type.value ? '600' : '400',
                  }}>
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Property Name */}
            <Text style={labelStyle}>Property Name *</Text>
            <TextInput
              value={name} onChangeText={setName}
              placeholder="e.g. Broadlands Rental"
              placeholderTextColor={Colors.textMuted}
              style={fieldStyle(name)}
            />

            {/* Address */}
            <Text style={labelStyle}>Street Address *</Text>
            <TextInput
              value={address} onChangeText={setAddress}
              placeholder="e.g. 123 Main St"
              placeholderTextColor={Colors.textMuted}
              style={fieldStyle(address)}
            />

            {/* City + State */}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 2 }}>
                <Text style={labelStyle}>City</Text>
                <TextInput
                  value={city} onChangeText={setCity}
                  placeholder="e.g. Broadlands"
                  placeholderTextColor={Colors.textMuted}
                  style={fieldStyle(city)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={labelStyle}>State</Text>
                <TouchableOpacity
                  onPress={() => setShowStatePicker(!showStatePicker)}
                  style={{
                    ...fieldStyle(state),
                    flexDirection: 'row', alignItems: 'center',
                    justifyContent: 'space-between',
                  }}>
                  <Text style={{ fontSize: 14, color: state ? Colors.textPrimary : Colors.textMuted }}>
                    {state || 'State'}
                  </Text>
                  <Ionicons name="chevron-down-outline" size={14} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            {showStatePicker && (
              <View style={{
                borderWidth: 1, borderColor: Colors.border,
                borderRadius: 8, marginBottom: 14,
                backgroundColor: Colors.card, maxHeight: 200,
              }}>
                <ScrollView nestedScrollEnabled>
                  {US_STATES.map(s => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => { setState(s); setShowStatePicker(false); }}
                      style={{
                        padding: 12, borderBottomWidth: 1, borderBottomColor: Colors.border,
                        backgroundColor: state === s ? Colors.primaryLight : Colors.card,
                      }}>
                      <Text style={{
                        fontSize: 14,
                        color: state === s ? Colors.primary : Colors.textPrimary,
                        fontWeight: state === s ? '600' : '400',
                      }}>
                        {s}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* ZIP */}
            <Text style={labelStyle}>ZIP Code</Text>
            <TextInput
              value={zipCode} onChangeText={setZipCode}
              placeholder="e.g. 20148"
              placeholderTextColor={Colors.textMuted}
              keyboardType="number-pad"
              style={fieldStyle(zipCode)}
            />

            {/* Danger Zone — Delete */}
            <View style={{
              marginTop: 8,
              borderWidth: 1, borderColor: '#FECACA',
              borderRadius: 10, padding: 16,
              backgroundColor: '#FFF5F5',
            }}>
              <Text style={{
                fontSize: 14, fontWeight: '700',
                color: Colors.danger, marginBottom: 6,
              }}>
                Danger Zone
              </Text>
              <Text style={{
                fontSize: 12, color: Colors.textSecondary,
                marginBottom: 12, lineHeight: 18,
              }}>
                Permanently delete this property and all associated data including reminders, bills, repairs, tasks and appliances. This cannot be undone.
              </Text>
              <TouchableOpacity
                onPress={handleDelete}
                disabled={deleteLoading}
                style={{
                  flexDirection: 'row', alignItems: 'center',
                  justifyContent: 'center', gap: 6,
                  paddingVertical: 10, borderRadius: 8,
                  backgroundColor: Colors.danger,
                  opacity: deleteLoading ? 0.7 : 1,
                }}>
                {deleteLoading
                  ? <ActivityIndicator size="small" color="white" />
                  : <Ionicons name="trash-outline" size={16} color="white" />
                }
                <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>
                  {deleteLoading ? 'Deleting...' : 'Delete This Property'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const labelStyle = {
  fontSize: 13,
  fontWeight: '600' as const,
  color: Colors.textSecondary,
  marginBottom: 6,
  marginTop: 4,
};
