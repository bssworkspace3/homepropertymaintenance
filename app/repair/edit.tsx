import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Image } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useRepairStore, useCategoryStore, useRepairPhotosStore, usePhotoStore, usePropertyStore, useVendorStore } from '../../stores';
import ScreenHeader from '../../components/common/ScreenHeader';
import DatePickerModal from '../../components/finance/DatePickerModal';
import PhotoViewerModal from '../../components/finance/PhotoViewerModal';
import ConfirmDeleteModal from '../../components/finance/ConfirmDeleteModal';

const REPAIR_TYPES = [
  { value: 'repair', label: 'Repair', color: Colors.accentRepair, bg: Colors.accentOrangeBg },
  { value: 'service', label: 'Service', color: Colors.accentService, bg: Colors.accentServiceBg },
  { value: 'improvement', label: 'Improvement', color: Colors.accentPurple2, bg: Colors.accentPurpleBg },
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

export default function EditRepairScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { repairs, updateRepair, deleteRepair } = useRepairStore();
  const { categories } = useCategoryStore();
  const { vendors } = useVendorStore();
  const { photosByRepairId, addPhoto: addRepairPhoto, removePhoto: removeRepairPhoto } = useRepairPhotosStore();
  const { addPhoto: addToPhotoStore } = usePhotoStore();
  const { selectedPropertyId } = usePropertyStore();

  const repair = repairs.find(r => r.id === id) as any;

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [vendorType, setVendorType] = useState('self');
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const [showVendorDropdown, setShowVendorDropdown] = useState(false);
  const [cost, setCost] = useState('');
  const [repairType, setRepairType] = useState('repair');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const repairPhotos = repair ? (photosByRepairId[repair.id] ?? []) : [];
  const selectedVendorObj = vendors.find(v => v.id === selectedVendorId);
  const selectedCategory = categories.find(c => c.id === categoryId);

  useEffect(() => {
    if (repair) {
      const r = repair as any;
      setTitle(repair.title ?? '');
      setDate(isoToDisplay(r.date ?? ''));
      setVendorName(r.vendor_name ?? repair.vendorName ?? '');
      setVendorType(repair.vendorType ?? 'self');
      setSelectedVendorId(r.vendor_id ?? repair.vendorId ?? null);
      setCost(String(repair.cost ?? ''));
      setRepairType(r.repair_type ?? repair.repairType ?? 'repair');
      setCategoryId(r.category_id ?? repair.categoryId ?? null);
      setNotes(r.notes ?? (repair as any).notes ?? '');
      setError(''); setShowCategoryDropdown(false); setShowVendorDropdown(false);
    }
  }, [id]);

  const handleSave = async () => {
    if (!repair) return;
    if (!title.trim()) { setError('Title is required'); return; }
    setLoading(true); setError('');
    try {
      await updateRepair(repair.id, {
        title: title.trim(), date: displayToISO(date).trim() || undefined,
        vendorName: vendorType === 'self' ? 'Self-Done' : vendorName.trim(),
        vendorId: selectedVendorId ?? undefined, vendorType: vendorType as any,
        repairType: repairType as any, cost: cost ? parseFloat(cost) : repair.cost,
        categoryId: categoryId ?? undefined, notes: notes.trim() || undefined,
      });
      router.back();
    } catch (err: any) {
      setError(err?.message ?? 'Failed to save');
    } finally { setLoading(false); }
  };

  const doDelete = async () => {
    if (!repair) return;
    setShowConfirmDelete(false);
    try {
      await deleteRepair(repair.id);
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'Failed to delete');
    }
  };

  const handlePickPhoto = async () => {
    if (!repair) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Allow photo library access.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      addRepairPhoto(repair.id, uri);
      if (selectedPropertyId) addToPhotoStore({ propertyId: selectedPropertyId, category: 'maintenance', url: uri, filename: uri.split('/').pop() ?? 'photo', type: 'photo' });
    }
  };

  if (!repair) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <ScreenHeader title="Edit Repair" onBack={() => router.back()} breadcrumbs={['Finance']} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: Colors.textMuted }}>Repair not found</Text></View>
      </View>
    );
  }

  return (
    <>
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <ScreenHeader title="Edit Repair/Maintenance" onBack={() => router.back()} breadcrumbs={['Finance']}
          rightElement={
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TouchableOpacity onPress={handleSave} disabled={loading} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary, opacity: loading ? 0.7 : 1, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                {loading && <ActivityIndicator size="small" color="white" />}
                <Text style={{ fontSize: 13, color: Colors.white, fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowConfirmDelete(true)} style={{ width: 34, height: 34, borderRadius: 8, borderWidth: 1, borderColor: Colors.danger, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.card }}>
                <Ionicons name="trash-outline" size={16} color={Colors.danger} />
              </TouchableOpacity>
            </View>
          }
        />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
          {error ? <Text style={{ color: Colors.danger, fontSize: 13, marginBottom: 12 }}>{error}</Text> : null}

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={lbl}>Title *</Text>
              <TextInput value={title} onChangeText={setTitle} placeholder="e.g. Deck Reseal" placeholderTextColor={Colors.textMuted} style={inp} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={lbl}>Date</Text>
              <View style={dRow}>
                <TouchableOpacity onPress={() => setShowDatePicker(true)} style={cIcon}><Ionicons name="calendar-outline" size={15} color={Colors.textMuted} /></TouchableOpacity>
                <TextInput value={date} onChangeText={t => setDate(formatDateInput(t))} placeholder="MM/DD/YYYY" placeholderTextColor={Colors.textMuted} style={dInput} keyboardType="numeric" />
              </View>
            </View>
          </View>

          <Text style={lbl}>Type</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            {REPAIR_TYPES.map(t => (
              <TouchableOpacity key={t.value} onPress={() => setRepairType(t.value)} style={{ flex: 1, paddingVertical: 9, borderRadius: 8, borderWidth: 1.5, borderColor: repairType === t.value ? t.color : Colors.border, backgroundColor: repairType === t.value ? t.bg : Colors.card, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: repairType === t.value ? t.color : Colors.textSecondary }}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={lbl}>Category</Text>
              <TouchableOpacity onPress={() => setShowCategoryDropdown(p => !p)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: categoryId ? Colors.primary : Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: Colors.background }}>
                <Text style={{ fontSize: 14, color: selectedCategory ? Colors.textPrimary : Colors.textMuted }} numberOfLines={1}>{selectedCategory ? selectedCategory.name : 'Select category'}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {categoryId && <TouchableOpacity onPress={() => { setCategoryId(null); setShowCategoryDropdown(false); }}><Ionicons name="close-circle" size={15} color={Colors.textMuted} /></TouchableOpacity>}
                  <Ionicons name={showCategoryDropdown ? 'chevron-up-outline' : 'chevron-down-outline'} size={15} color={Colors.textMuted} />
                </View>
              </TouchableOpacity>
              {showCategoryDropdown && (
                <View style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, marginTop: 4, backgroundColor: Colors.card, maxHeight: 180, overflow: 'hidden' }}>
                  <ScrollView nestedScrollEnabled showsVerticalScrollIndicator>
                    {categories.map(cat => (
                      <TouchableOpacity key={cat.id} onPress={() => { setCategoryId(cat.id); setShowCategoryDropdown(false); }} style={{ paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: categoryId === cat.id ? Colors.primaryLight : Colors.card }}>
                        <Text style={{ fontSize: 13, color: categoryId === cat.id ? Colors.primary : Colors.textPrimary, fontWeight: categoryId === cat.id ? '600' : '400' }}>{cat.name}</Text>
                      </TouchableOpacity>
                    ))}
                    {categories.length === 0 && <Text style={{ padding: 12, color: Colors.textMuted, fontSize: 13 }}>No categories yet</Text>}
                  </ScrollView>
                </View>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={lbl}>Subcategory</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: Colors.background }}>
                <Text style={{ fontSize: 14, color: Colors.textMuted }}>Optional</Text>
                <Ionicons name="chevron-down-outline" size={15} color={Colors.textMuted} />
              </View>
            </View>
          </View>

          <Text style={lbl}>Cost ($)</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.background, marginBottom: 14, overflow: 'hidden' }}>
            <View style={{ paddingHorizontal: 12, paddingVertical: 10, borderRightWidth: 1, borderRightColor: Colors.border }}><Text style={{ fontSize: 14, color: Colors.textSecondary, fontWeight: '600' }}>$</Text></View>
            <TextInput value={cost} onChangeText={setCost} placeholder="850.00" placeholderTextColor={Colors.textMuted} style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary }} keyboardType="decimal-pad" />
          </View>

          <Text style={lbl}>Vendor Type</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            {[{ value: 'self', label: 'Self-Done' }, { value: 'vendor', label: 'Vendor' }].map(vt => (
              <TouchableOpacity key={vt.value} onPress={() => setVendorType(vt.value)} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: vendorType === vt.value ? Colors.primary : Colors.border, backgroundColor: vendorType === vt.value ? Colors.primaryLight : Colors.card }}>
                <Text style={{ fontSize: 13, color: vendorType === vt.value ? Colors.primary : Colors.textSecondary, fontWeight: vendorType === vt.value ? '600' : '400' }}>{vt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {vendorType !== 'self' && (
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
              <View style={{ flex: 1 }}>
                <Text style={lbl}>Type Vendor Name</Text>
                <TextInput value={vendorName} onChangeText={t => { setVendorName(t); setSelectedVendorId(null); }} placeholder="e.g. ABC Plumbing" placeholderTextColor={Colors.textMuted} style={inp} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={lbl}>From Vendor Directory</Text>
                <TouchableOpacity onPress={() => setShowVendorDropdown(p => !p)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: selectedVendorId ? Colors.primary : Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: Colors.background, marginBottom: 14 }}>
                  <Text style={{ fontSize: 13, color: selectedVendorObj ? Colors.textPrimary : Colors.textMuted }} numberOfLines={1}>{selectedVendorObj ? selectedVendorObj.name : 'Pick vendor...'}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {selectedVendorId && <TouchableOpacity onPress={() => { setSelectedVendorId(null); setVendorName(''); setShowVendorDropdown(false); }}><Ionicons name="close-circle" size={15} color={Colors.textMuted} /></TouchableOpacity>}
                    <Ionicons name={showVendorDropdown ? 'chevron-up-outline' : 'chevron-down-outline'} size={15} color={Colors.textMuted} />
                  </View>
                </TouchableOpacity>
                {showVendorDropdown && (
                  <View style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, marginTop: -10, backgroundColor: Colors.card, maxHeight: 180, overflow: 'hidden', zIndex: 10 }}>
                    <ScrollView nestedScrollEnabled showsVerticalScrollIndicator>
                      {vendors.map(v => (
                        <TouchableOpacity key={v.id} onPress={() => { setSelectedVendorId(v.id); setVendorName(v.name); setShowVendorDropdown(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
                          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 12 }}>{v.name.charAt(0)}</Text></View>
                          <View style={{ flex: 1, minWidth: 0 }}><Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{v.name}</Text><Text style={{ fontSize: 11, color: Colors.textSecondary }}>{v.trade}</Text></View>
                        </TouchableOpacity>
                      ))}
                      {vendors.length === 0 && <Text style={{ padding: 12, color: Colors.textMuted, fontSize: 13 }}>No vendors in directory yet</Text>}
                    </ScrollView>
                  </View>
                )}
              </View>
            </View>
          )}

          <Text style={lbl}>Notes (optional)</Text>
          <TextInput value={notes} onChangeText={setNotes} placeholder="Any additional notes..." placeholderTextColor={Colors.textMuted} style={[inp, { minHeight: 72, textAlignVertical: 'top' }]} multiline />

          <View style={{ borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 16, marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="images-outline" size={15} color={Colors.textSecondary} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary }}>PHOTOS / RECEIPTS</Text>
                {repairPhotos.length > 0 && <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Text style={{ fontSize: 10, fontWeight: '700', color: Colors.white }}>{repairPhotos.length}</Text></View>}
              </View>
              <TouchableOpacity onPress={handlePickPhoto} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primaryLight, borderWidth: 1, borderColor: Colors.primary }}>
                <Ionicons name="camera-outline" size={14} color={Colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.primary }}>Add Photo</Text>
              </TouchableOpacity>
            </View>
            {repairPhotos.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {repairPhotos.map((uri, i) => (
                  <View key={i} style={{ position: 'relative' }}>
                    <TouchableOpacity onPress={() => setViewerIndex(i)} activeOpacity={0.85}><Image source={{ uri }} style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: Colors.border }} resizeMode="cover" /></TouchableOpacity>
                    <TouchableOpacity onPress={() => removeRepairPhoto(repair.id, i)} style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.danger, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={11} color={Colors.white} /></TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity onPress={handlePickPhoto} style={{ width: 72, height: 72, borderRadius: 8, borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background }}><Ionicons name="add" size={22} color={Colors.textMuted} /></TouchableOpacity>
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

      <DatePickerModal visible={showDatePicker} value={displayToISO(date)} onSelect={d => { setDate(isoToDisplay(d)); setShowDatePicker(false); }} onClose={() => setShowDatePicker(false)} />
      {viewerIndex !== null && <PhotoViewerModal photos={repairPhotos} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />}
      <ConfirmDeleteModal visible={showConfirmDelete} message={`Are you sure you want to delete "${repair.title}"?`} onConfirm={doDelete} onCancel={() => setShowConfirmDelete(false)} />
    </>
  );
}

const lbl = { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 4 };
const inp = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 14 };
const dRow = { flexDirection: 'row' as const, alignItems: 'center' as const, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.background, marginBottom: 14, overflow: 'hidden' as const };
const cIcon = { paddingHorizontal: 10, paddingVertical: 10, borderRightWidth: 1, borderRightColor: Colors.border };
const dInput = { flex: 1, paddingHorizontal: 10, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary };
