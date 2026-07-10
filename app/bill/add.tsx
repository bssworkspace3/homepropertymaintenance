import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useBillStore, usePropertyStore, useBillPhotosStore, usePhotoStore } from '../../stores';
import ScreenHeader from '../../components/common/ScreenHeader';
import DatePickerModal from '../../components/finance/DatePickerModal';
import PhotoViewerModal from '../../components/finance/PhotoViewerModal';

const FREQUENCY_OPTIONS = [
  { value: 'monthly', label: 'Monthly' }, { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' }, { value: 'weekly', label: 'Weekly' },
];

function isoToDisplay(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[1]}/${parts[2]}/${parts[0]}`;
}

function displayToISO(display: string): string {
  const v = display.trim();
  if (!v) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const parts = v.split('/');
  if (parts.length === 3) { const [m, d, y] = parts; return `${y.padStart(4, '0')}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`; }
  return v;
}

function formatDateInput(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export default function AddBillScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [frequency, setFrequency] = useState('monthly');
  const [amount, setAmount] = useState('');
  const [lastPaidDisplay, setLastPaidDisplay] = useState('');
  const [nextDueDisplay, setNextDueDisplay] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pickerTarget, setPickerTarget] = useState<'lastPaid' | 'nextDue' | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const { addBill } = useBillStore();
  const { selectedPropertyId } = usePropertyStore();
  const { setPhotos: savePhotosForBill } = useBillPhotosStore();
  const { addPhoto: addToPhotoStore } = usePhotoStore();

  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required'); return; }
    if (!selectedPropertyId) { setError('No property selected'); return; }
    setLoading(true); setError('');
    try {
      const newBillId = await addBill({
        name: name.trim(), amount: amount ? parseFloat(amount) : 0,
        lastPaidDate: displayToISO(lastPaidDisplay) || undefined,
        nextDueDate: displayToISO(nextDueDisplay) || undefined,
        propertyId: selectedPropertyId,
        vendorName: vendorName.trim() || undefined,
        frequency, notes: notes.trim() || undefined,
      } as any);
      if (newBillId && photos.length > 0) {
        savePhotosForBill(newBillId, photos);
        if (selectedPropertyId) photos.forEach(uri => addToPhotoStore({ propertyId: selectedPropertyId, category: 'maintenance', url: uri, filename: uri.split('/').pop() ?? 'photo', type: 'photo' }));
      }
      router.back();
    } catch (err: any) {
      setError(err?.message ?? 'Failed to save bill');
    } finally { setLoading(false); }
  };

  const handlePickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Allow photo library access to attach photos.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled && result.assets[0]) setPhotos(prev => [...prev, result.assets[0].uri]);
  };

  const onDatePicked = (iso: string) => {
    if (pickerTarget === 'lastPaid') setLastPaidDisplay(isoToDisplay(iso));
    else if (pickerTarget === 'nextDue') setNextDueDisplay(isoToDisplay(iso));
    setPickerTarget(null);
  };

  const pickerValue = pickerTarget === 'lastPaid' ? displayToISO(lastPaidDisplay) : pickerTarget === 'nextDue' ? displayToISO(nextDueDisplay) : '';

  return (
    <>
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <ScreenHeader title="Add Recurring Bill" onBack={() => router.back()} breadcrumbs={['Finance']}
          rightElement={
            <TouchableOpacity onPress={handleSave} disabled={loading} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary, opacity: loading ? 0.7 : 1, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              {loading && <ActivityIndicator size="small" color="white" />}
              <Text style={{ fontSize: 13, color: Colors.white, fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
            </TouchableOpacity>
          }
        />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
          {error ? <Text style={{ color: Colors.danger, marginBottom: 12, fontSize: 13 }}>{error}</Text> : null}

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={label}>Expense Name *</Text>
              <TextInput value={name} onChangeText={setName} placeholder="e.g. Electricity (HOA)" placeholderTextColor={Colors.textMuted} style={input} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={label}>Vendor / Provider</Text>
              <TextInput value={vendorName} onChangeText={setVendorName} placeholder="e.g. City Power, HomeNet" placeholderTextColor={Colors.textMuted} style={input} />
            </View>
          </View>

          <Text style={label}>Frequency</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {FREQUENCY_OPTIONS.map(opt => (
              <TouchableOpacity key={opt.value} onPress={() => setFrequency(opt.value)} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: frequency === opt.value ? Colors.primary : Colors.border, backgroundColor: frequency === opt.value ? Colors.primaryLight : Colors.card }}>
                <Text style={{ fontSize: 13, color: frequency === opt.value ? Colors.primary : Colors.textSecondary, fontWeight: frequency === opt.value ? '600' : '400' }}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={label}>Amount ($)</Text>
              <TextInput value={amount} onChangeText={setAmount} placeholder="145.00" placeholderTextColor={Colors.textMuted} style={input} keyboardType="decimal-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={label}>Last Paid Date</Text>
              <View style={dateRow}>
                <TouchableOpacity onPress={() => setPickerTarget('lastPaid')} style={calIcon}><Ionicons name="calendar-outline" size={15} color={Colors.textMuted} /></TouchableOpacity>
                <TextInput value={lastPaidDisplay} onChangeText={t => setLastPaidDisplay(formatDateInput(t))} placeholder="MM/DD/YYYY" placeholderTextColor={Colors.textMuted} style={dateInput} keyboardType="numeric" />
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={label}>Next Due Date</Text>
              <View style={dateRow}>
                <TouchableOpacity onPress={() => setPickerTarget('nextDue')} style={calIcon}><Ionicons name="calendar-outline" size={15} color={Colors.textMuted} /></TouchableOpacity>
                <TextInput value={nextDueDisplay} onChangeText={t => setNextDueDisplay(formatDateInput(t))} placeholder="MM/DD/YYYY" placeholderTextColor={Colors.textMuted} style={dateInput} keyboardType="numeric" />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={label}>Notes</Text>
              <TextInput value={notes} onChangeText={setNotes} placeholder="Any additional notes..." placeholderTextColor={Colors.textMuted} style={input} />
            </View>
          </View>

          <View style={{ borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 16, marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="images-outline" size={15} color={Colors.textSecondary} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary }}>PHOTOS / RECEIPTS</Text>
                {photos.length > 0 && <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Text style={{ fontSize: 10, fontWeight: '700', color: Colors.white }}>{photos.length}</Text></View>}
              </View>
              <TouchableOpacity onPress={handlePickPhoto} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primaryLight, borderWidth: 1, borderColor: Colors.primary }}>
                <Ionicons name="camera-outline" size={14} color={Colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.primary }}>Add Photo</Text>
              </TouchableOpacity>
            </View>
            {photos.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {photos.map((uri, i) => (
                  <View key={i} style={{ position: 'relative' }}>
                    <TouchableOpacity onPress={() => setViewerIndex(i)} activeOpacity={0.85}>
                      <Image source={{ uri }} style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: Colors.border }} resizeMode="cover" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setPhotos(prev => prev.filter((_, idx) => idx !== i))} style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.danger, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="close" size={11} color={Colors.white} />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity onPress={handlePickPhoto} style={{ width: 72, height: 72, borderRadius: 8, borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background }}>
                  <Ionicons name="add" size={22} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity onPress={handlePickPhoto} style={{ borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', borderRadius: 8, paddingVertical: 20, alignItems: 'center', gap: 6, backgroundColor: Colors.background }}>
                <Ionicons name="receipt-outline" size={22} color={Colors.textMuted} />
                <Text style={{ fontSize: 12, color: Colors.textMuted }}>Tap to attach a photo or receipt</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>

      <DatePickerModal visible={pickerTarget !== null} value={pickerValue} onSelect={onDatePicked} onClose={() => setPickerTarget(null)} />
      {viewerIndex !== null && <PhotoViewerModal photos={photos} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />}
    </>
  );
}

const label = { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 4 };
const input = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 14 };
const dateRow = { flexDirection: 'row' as const, alignItems: 'center' as const, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.background, marginBottom: 14, overflow: 'hidden' as const };
const calIcon = { paddingHorizontal: 10, paddingVertical: 10, borderRightWidth: 1, borderRightColor: Colors.border };
const dateInput = { flex: 1, paddingHorizontal: 10, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary };
