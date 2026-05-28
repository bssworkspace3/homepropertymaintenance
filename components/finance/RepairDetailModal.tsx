import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, ActivityIndicator, Alert, Image } from 'react-native';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useRepairStore, useCategoryStore, useRepairPhotosStore, usePhotoStore, usePropertyStore, useVendorStore } from '../../stores';
import { Repair } from '../../lib/types';
import DatePickerModal from './DatePickerModal';
import PhotoViewerModal from './PhotoViewerModal';

type Props = { visible: boolean; repair: Repair | null; onClose: () => void; };

const REPAIR_TYPES = [
  { value: 'repair', label: 'Repair', color: '#C2410C', bg: '#FFF7ED' },
  { value: 'service', label: 'Service', color: '#0369A1', bg: '#F0F9FF' },
  { value: 'improvement', label: 'Improvement', color: '#6D28D9', bg: '#F5F3FF' },
];

const VENDOR_TYPES = [
  { value: 'self', label: 'Self-Done' },
  { value: 'vendor', label: 'Vendor' },
];

function getRaw(repair: Repair) {
  const r = repair as any;
  return {
    vendorName: r.vendor_name ?? repair.vendorName ?? '',
    vendorId: r.vendor_id ?? repair.vendorId ?? null,
    categoryId: r.category_id ?? repair.categoryId ?? null,
    date: r.date ?? '',
    repairType: r.repair_type ?? repair.repairType ?? 'repair',
    notes: r.notes ?? (repair as any).notes ?? '',
  };
}

export default function RepairDetailModal({ visible, repair, onClose }: Props) {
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

  const { updateRepair, deleteRepair } = useRepairStore();
  const { categories } = useCategoryStore();
  const { vendors } = useVendorStore();
  const { photosByRepairId, addPhoto: addRepairPhoto, removePhoto: removeRepairPhoto } = useRepairPhotosStore();
  const { addPhoto: addToPhotoStore } = usePhotoStore();
  const { selectedPropertyId } = usePropertyStore();

  const repairPhotos = repair ? (photosByRepairId[repair.id] ?? []) : [];
  const selectedVendorObj = vendors.find(v => v.id === selectedVendorId);
  const selectedCategory = categories.find(c => c.id === categoryId);

  useEffect(() => {
    if (visible && repair) {
      const raw = getRaw(repair);
      setTitle(repair.title);
      setDate(raw.date);
      setVendorName(raw.vendorName);
      setVendorType(repair.vendorType ?? 'self');
      setSelectedVendorId(raw.vendorId);
      setCost(String(repair.cost ?? ''));
      setRepairType(raw.repairType);
      setCategoryId(raw.categoryId);
      setNotes(raw.notes);
      setError('');
      setShowCategoryDropdown(false);
      setShowVendorDropdown(false);
    }
  }, [visible, repair]);

  const handleSave = async () => {
    if (!repair) return;
    if (!title.trim()) { setError('Title is required'); return; }
    setLoading(true);
    setError('');
    try {
      await updateRepair(repair.id, {
        title: title.trim(),
        date: date.trim() || undefined,
        vendorName: vendorType === 'self' ? 'Self-Done' : vendorName.trim(),
        vendorId: selectedVendorId ?? undefined,
        vendorType: vendorType as any,
        repairType: repairType as any,
        cost: cost ? parseFloat(cost) : repair.cost,
        categoryId: categoryId ?? undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message ?? 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => { if (!repair) return; setShowConfirmDelete(true); };

  const doDelete = async () => {
    if (!repair) return;
    setShowConfirmDelete(false);
    try {
      await deleteRepair(repair.id);
      onClose();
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
      if (selectedPropertyId) {
        addToPhotoStore({
          propertyId: selectedPropertyId,
          category: 'maintenance',
          url: uri,
          filename: uri.split('/').pop() ?? 'photo',
          type: 'photo',
        });
      }
    }
  };

  const handleClose = () => { setError(''); onClose(); };

  if (!repair) return null;

  return (
    <>
      <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '90%', overflow: 'hidden', shadowColor: Colors.shadow, shadowOpacity: 0.25, shadowRadius: 20, elevation: 10 }}>

            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.headerBg }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>Edit Repair/Maintenance</Text>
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

              {/* Title + Date row */}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Title *</Text>
                  <TextInput value={title} onChangeText={setTitle} placeholder="e.g. Deck Reseal" placeholderTextColor={Colors.textMuted} style={inputStyle} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Date</Text>
                  <View style={dateRowStyle}>
                    <TouchableOpacity onPress={() => setShowDatePicker(true)} style={calIconStyle}>
                      <Ionicons name="calendar-outline" size={15} color={Colors.textMuted} />
                    </TouchableOpacity>
                    <TextInput value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.textMuted} style={dateInputStyle} />
                  </View>
                </View>
              </View>

              {/* Type */}
              <Text style={labelStyle}>Type</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {REPAIR_TYPES.map(t => (
                  <TouchableOpacity key={t.value} onPress={() => setRepairType(t.value)}
                    style={{ flex: 1, paddingVertical: 9, borderRadius: 8, borderWidth: 1.5, borderColor: repairType === t.value ? t.color : Colors.border, backgroundColor: repairType === t.value ? t.bg : Colors.card, alignItems: 'center' }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: repairType === t.value ? t.color : Colors.textSecondary }}>{t.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Category + Subcategory side by side */}
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Category</Text>
                  <TouchableOpacity
                    onPress={() => setShowCategoryDropdown(p => !p)}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: categoryId ? Colors.primary : Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: Colors.background }}>
                    <Text style={{ fontSize: 14, color: selectedCategory ? Colors.textPrimary : Colors.textMuted }} numberOfLines={1}>
                      {selectedCategory ? selectedCategory.name : 'Select category'}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      {categoryId && (
                        <TouchableOpacity onPress={() => { setCategoryId(null); setShowCategoryDropdown(false); }}>
                          <Ionicons name="close-circle" size={15} color={Colors.textMuted} />
                        </TouchableOpacity>
                      )}
                      <Ionicons name={showCategoryDropdown ? 'chevron-up-outline' : 'chevron-down-outline'} size={15} color={Colors.textMuted} />
                    </View>
                  </TouchableOpacity>
                  {showCategoryDropdown && (
                    <View style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, marginTop: 4, backgroundColor: Colors.card, maxHeight: 180, overflow: 'hidden' }}>
                      <ScrollView nestedScrollEnabled showsVerticalScrollIndicator>
                        {categories.map(cat => (
                          <TouchableOpacity
                            key={cat.id}
                            onPress={() => { setCategoryId(cat.id); setShowCategoryDropdown(false); }}
                            style={{ paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: categoryId === cat.id ? Colors.primaryLight : Colors.card }}>
                            <Text style={{ fontSize: 13, color: categoryId === cat.id ? Colors.primary : Colors.textPrimary, fontWeight: categoryId === cat.id ? '600' : '400' }}>{cat.name}</Text>
                          </TouchableOpacity>
                        ))}
                        {categories.length === 0 && <Text style={{ padding: 12, color: Colors.textMuted, fontSize: 13 }}>No categories yet</Text>}
                      </ScrollView>
                    </View>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Subcategory</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: Colors.background }}>
                    <Text style={{ fontSize: 14, color: Colors.textMuted }}>Optional</Text>
                    <Ionicons name="chevron-down-outline" size={15} color={Colors.textMuted} />
                  </View>
                </View>
              </View>

              {/* Cost */}
              <Text style={labelStyle}>Cost ($)</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.background, marginBottom: 14, overflow: 'hidden' }}>
                <View style={{ paddingHorizontal: 12, paddingVertical: 10, borderRightWidth: 1, borderRightColor: Colors.border }}>
                  <Text style={{ fontSize: 14, color: Colors.textSecondary, fontWeight: '600' }}>$</Text>
                </View>
                <TextInput value={cost} onChangeText={setCost} placeholder="850.00" placeholderTextColor={Colors.textMuted} style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary }} keyboardType="decimal-pad" />
              </View>

              {/* Vendor Type */}
              <Text style={labelStyle}>Vendor Type</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {VENDOR_TYPES.map(vt => (
                  <TouchableOpacity key={vt.value} onPress={() => setVendorType(vt.value)}
                    style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: vendorType === vt.value ? Colors.primary : Colors.border, backgroundColor: vendorType === vt.value ? Colors.primaryLight : Colors.card }}>
                    <Text style={{ fontSize: 13, color: vendorType === vt.value ? Colors.primary : Colors.textSecondary, fontWeight: vendorType === vt.value ? '600' : '400' }}>{vt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Vendor fields — side by side (matches Add modal) */}
              {vendorType !== 'self' && (
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={labelStyle}>Type Vendor Name</Text>
                    <TextInput
                      value={vendorName}
                      onChangeText={t => { setVendorName(t); setSelectedVendorId(null); }}
                      placeholder="e.g. ABC Plumbing"
                      placeholderTextColor={Colors.textMuted}
                      style={inputStyle}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={labelStyle}>From Vendor Directory</Text>
                    <TouchableOpacity
                      onPress={() => setShowVendorDropdown(p => !p)}
                      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: selectedVendorId ? Colors.primary : Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: Colors.background, marginBottom: 14 }}>
                      <Text style={{ fontSize: 13, color: selectedVendorObj ? Colors.textPrimary : Colors.textMuted }} numberOfLines={1}>
                        {selectedVendorObj ? selectedVendorObj.name : 'Pick vendor...'}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        {selectedVendorId && (
                          <TouchableOpacity onPress={() => { setSelectedVendorId(null); setVendorName(''); setShowVendorDropdown(false); }}>
                            <Ionicons name="close-circle" size={15} color={Colors.textMuted} />
                          </TouchableOpacity>
                        )}
                        <Ionicons name={showVendorDropdown ? 'chevron-up-outline' : 'chevron-down-outline'} size={15} color={Colors.textMuted} />
                      </View>
                    </TouchableOpacity>
                    {showVendorDropdown && (
                      <View style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, marginTop: -10, backgroundColor: Colors.card, maxHeight: 180, overflow: 'hidden', zIndex: 10 }}>
                        <ScrollView nestedScrollEnabled showsVerticalScrollIndicator>
                          {vendors.map(v => (
                            <TouchableOpacity
                              key={v.id}
                              onPress={() => { setSelectedVendorId(v.id); setVendorName(v.name); setShowVendorDropdown(false); }}
                              style={{ flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
                              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                                <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 12 }}>{v.name.charAt(0)}</Text>
                              </View>
                              <View style={{ flex: 1, minWidth: 0 }}>
                                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{v.name}</Text>
                                <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{v.trade}</Text>
                              </View>
                            </TouchableOpacity>
                          ))}
                          {vendors.length === 0 && <Text style={{ padding: 12, color: Colors.textMuted, fontSize: 13 }}>No vendors in directory yet</Text>}
                        </ScrollView>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* Notes */}
              <Text style={labelStyle}>Notes (optional)</Text>
              <TextInput value={notes} onChangeText={setNotes} placeholder="Any additional notes..." placeholderTextColor={Colors.textMuted} style={[inputStyle, { minHeight: 72, textAlignVertical: 'top' }]} multiline />

              {/* Photos / Receipts */}
              <View style={{ borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 16, marginBottom: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="images-outline" size={15} color={Colors.textSecondary} />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textSecondary }}>PHOTOS / RECEIPTS</Text>
                    {repairPhotos.length > 0 && (
                      <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.white }}>{repairPhotos.length}</Text>
                      </View>
                    )}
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
                        <TouchableOpacity onPress={() => setViewerIndex(i)} activeOpacity={0.85}>
                          <Image source={{ uri }} style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: Colors.border }} resizeMode="cover" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => removeRepairPhoto(repair.id, i)}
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

      <DatePickerModal visible={showDatePicker} value={date} onSelect={d => { setDate(d); setShowDatePicker(false); }} onClose={() => setShowDatePicker(false)} />

      {viewerIndex !== null && (
        <PhotoViewerModal photos={repairPhotos} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />
      )}

      <ConfirmDeleteModal
        visible={showConfirmDelete}
        message={`Are you sure you want to delete "${repair.title}"?`}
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
