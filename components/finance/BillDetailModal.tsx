import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, ActivityIndicator, Alert, Image } from 'react-native';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useBillStore, useBillPhotosStore, usePhotoStore, usePropertyStore } from '../../stores';
import { RecurringBill } from '../../lib/types';
import DatePickerModal from './DatePickerModal';
import PhotoViewerModal from './PhotoViewerModal';

type Props = { visible: boolean; bill: RecurringBill | null; onClose: () => void; };

const FREQUENCY_OPTIONS = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'weekly', label: 'Weekly' },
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
  if (parts.length === 3) {
    const [m, d, y] = parts;
    return `${y.padStart(4, '0')}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return v;
}

function formatDateInput(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function getRaw(bill: RecurringBill) {
  const b = bill as any;
  return {
    vendorName: b.vendor_name ?? bill.vendorName ?? '',
    frequency: b.frequency ?? bill.frequency ?? 'monthly',
    lastPaidDate: b.last_paid_date ?? bill.lastPaidDate ?? '',
    nextDueDate: b.next_due_date ?? bill.nextDueDate ?? '',
    notes: b.notes ?? bill.notes ?? '',
  };
}

export default function BillDetailModal({ visible, bill, onClose }: Props) {
  const [name, setName] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('monthly');
  const [lastPaidDisplay, setLastPaidDisplay] = useState('');
  const [nextDueDisplay, setNextDueDisplay] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pickerTarget, setPickerTarget] = useState<'lastPaid' | 'nextDue' | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const { updateBill, deleteBill } = useBillStore();
  const { photosByBillId, addPhoto, removePhoto, clearPhotos } = useBillPhotosStore();
  const { addPhoto: addToPhotoStore } = usePhotoStore();
  const { selectedPropertyId } = usePropertyStore();

  const billPhotos = bill ? (photosByBillId[bill.id] ?? []) : [];

  useEffect(() => {
    if (visible && bill) {
      const raw = getRaw(bill);
      setName(bill.name);
      setVendorName(raw.vendorName);
      setAmount(String(bill.amount));
      setFrequency(raw.frequency);
      setLastPaidDisplay(isoToDisplay(raw.lastPaidDate));
      setNextDueDisplay(isoToDisplay(raw.nextDueDate));
      setNotes(raw.notes);
      setError('');
    }
  }, [visible, bill]);

  const handleSave = async () => {
    if (!bill) return;
    if (!name.trim()) { setError('Name is required'); return; }
    setLoading(true);
    setError('');
    try {
      await updateBill(bill.id, {
        name: name.trim(),
        amount: amount ? parseFloat(amount) : bill.amount,
        vendorName: vendorName.trim() || undefined,
        frequency,
        lastPaidDate: displayToISO(lastPaidDisplay) || undefined,
        nextDueDate: displayToISO(nextDueDisplay) || undefined,
        notes: notes.trim() || undefined,
      } as any);
      onClose();
    } catch (err: any) {
      setError(err?.message ?? 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => { if (!bill) return; setShowConfirmDelete(true); };

  const doDelete = async () => {
    if (!bill) return;
    setShowConfirmDelete(false);
    try {
      await deleteBill(bill.id);
      clearPhotos(bill.id);
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'Failed to delete bill');
    }
  };

  const handlePickPhoto = async () => {
    if (!bill) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Allow photo library access to attach photos.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      addPhoto(bill.id, uri);
      if (selectedPropertyId) {
        addToPhotoStore({ propertyId: selectedPropertyId, category: 'maintenance', url: uri, filename: uri.split('/').pop() ?? 'photo', type: 'photo' });
      }
    }
  };

  const handleClose = () => { setError(''); onClose(); };

  const onDatePicked = (iso: string) => {
    if (pickerTarget === 'lastPaid') setLastPaidDisplay(isoToDisplay(iso));
    else if (pickerTarget === 'nextDue') setNextDueDisplay(isoToDisplay(iso));
    setPickerTarget(null);
  };

  const pickerValue = pickerTarget === 'lastPaid'
    ? displayToISO(lastPaidDisplay)
    : pickerTarget === 'nextDue' ? displayToISO(nextDueDisplay) : '';

  if (!bill) return null;

  return (
    <>
      <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden', shadowColor: Colors.shadow, shadowOpacity: 0.25, shadowRadius: 20, elevation: 10 }}>

            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.headerBg }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>Edit Recurring Bill</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity onPress={handleSave} disabled={loading} style={{ paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: loading ? 0.7 : 1 }}>
                  {loading && <ActivityIndicator size="small" color="white" />}
                  <Text style={{ fontSize: 13, color: Colors.white, fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleDelete} style={{ width: 34, height: 34, borderRadius: 8, borderWidth: 1, borderColor: Colors.danger, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.card }}>
                  <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                </TouchableOpacity>
                <TouchableOpacity onPress={handleClose} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
              {error ? <Text style={{ color: Colors.danger, fontSize: 13, marginBottom: 12 }}>{error}</Text> : null}

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Expense Name *</Text>
                  <TextInput value={name} onChangeText={setName} placeholder="e.g. Electricity (HOA)" placeholderTextColor={Colors.textMuted} style={inputStyle} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Vendor / Provider</Text>
                  <TextInput value={vendorName} onChangeText={setVendorName} placeholder="e.g. City Power, HomeNet" placeholderTextColor={Colors.textMuted} style={inputStyle} />
                </View>
              </View>

              <Text style={labelStyle}>Frequency</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {FREQUENCY_OPTIONS.map(opt => (
                  <TouchableOpacity key={opt.value} onPress={() => setFrequency(opt.value)}
                    style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: frequency === opt.value ? Colors.primary : Colors.border, backgroundColor: frequency === opt.value ? Colors.primaryLight : Colors.card }}>
                    <Text style={{ fontSize: 13, color: frequency === opt.value ? Colors.primary : Colors.textSecondary, fontWeight: frequency === opt.value ? '600' : '400' }}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Amount ($)</Text>
                  <TextInput value={amount} onChangeText={setAmount} placeholder="145.00" placeholderTextColor={Colors.textMuted} style={inputStyle} keyboardType="decimal-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Last Paid Date</Text>
                  <View style={dateRowStyle}>
                    <TouchableOpacity onPress={() => setPickerTarget('lastPaid')} style={calIconStyle}>
                      <Ionicons name="calendar-outline" size={15} color={Colors.textMuted} />
                    </TouchableOpacity>
                    <TextInput value={lastPaidDisplay} onChangeText={t => setLastPaidDisplay(formatDateInput(t))} placeholder="MM/DD/YYYY" placeholderTextColor={Colors.textMuted} style={dateInputStyle} keyboardType="numeric" />
                  </View>
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Next Due Date</Text>
                  <View style={dateRowStyle}>
                    <TouchableOpacity onPress={() => setPickerTarget('nextDue')} style={calIconStyle}>
                      <Ionicons name="calendar-outline" size={15} color={Colors.textMuted} />
                    </TouchableOpacity>
                    <TextInput value={nextDueDisplay} onChangeText={t => setNextDueDisplay(formatDateInput(t))} placeholder="MM/DD/YYYY" placeholderTextColor={Colors.textMuted} style={dateInputStyle} keyboardType="numeric" />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Notes</Text>
                  <TextInput value={notes} onChangeText={setNotes} placeholder="Any additional notes..." placeholderTextColor={Colors.textMuted} style={inputStyle} />
                </View>
              </View>

              {/* Photos / Receipts */}
              <View style={{ borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 16, marginBottom: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="images-outline" size={15} color={Colors.textSecondary} />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary }}>PHOTOS / RECEIPTS</Text>
                    {billPhotos.length > 0 && (
                      <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.white }}>{billPhotos.length}</Text>
                      </View>
                    )}
                  </View>
                  <TouchableOpacity onPress={handlePickPhoto} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primaryLight, borderWidth: 1, borderColor: Colors.primary }}>
                    <Ionicons name="camera-outline" size={14} color={Colors.primary} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.primary }}>Add Photo</Text>
                  </TouchableOpacity>
                </View>
                {billPhotos.length > 0 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {billPhotos.map((uri, i) => (
                      <View key={i} style={{ position: 'relative' }}>
                        <TouchableOpacity onPress={() => setViewerIndex(i)} activeOpacity={0.85}>
                          <Image source={{ uri }} style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: Colors.border }} resizeMode="cover" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => removePhoto(bill.id, i)}
                          style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.danger, alignItems: 'center', justifyContent: 'center' }}>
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
        </View>
      </Modal>

      <DatePickerModal visible={pickerTarget !== null} value={pickerValue} onSelect={onDatePicked} onClose={() => setPickerTarget(null)} />

      {viewerIndex !== null && (
        <PhotoViewerModal photos={billPhotos} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />
      )}

      <ConfirmDeleteModal
        visible={showConfirmDelete}
        message={`Are you sure you want to delete "${bill.name}"?`}
        onConfirm={doDelete}
        onCancel={() => setShowConfirmDelete(false)}
      />
    </>
  );
}

const labelStyle = { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 4 };
const inputStyle = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 14 };
const dateRowStyle = { flexDirection: 'row' as const, alignItems: 'center' as const, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.background, marginBottom: 14, overflow: 'hidden' as const };
const calIconStyle = { paddingHorizontal: 10, paddingVertical: 10, borderRightWidth: 1, borderRightColor: Colors.border };
const dateInputStyle = { flex: 1, paddingHorizontal: 10, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary };
