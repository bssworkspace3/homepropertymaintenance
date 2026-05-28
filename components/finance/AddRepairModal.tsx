import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, ActivityIndicator, Image, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useRepairStore, usePropertyStore, useVendorStore, useCategoryStore, useRepairPhotosStore, usePhotoStore } from '../../stores';
import DatePickerModal from './DatePickerModal';
import PhotoViewerModal from './PhotoViewerModal';

type Props = { visible: boolean; onClose: () => void; preselectedCategoryId?: string | null; };

const REPAIR_TYPES = [
  { value: 'repair', label: 'Repair', color: '#C2410C', bg: '#FFF7ED' },
  { value: 'service', label: 'Service', color: '#0369A1', bg: '#F0F9FF' },
  { value: 'improvement', label: 'Improvement', color: '#6D28D9', bg: '#F5F3FF' },
];

export default function AddRepairModal({ visible, onClose, preselectedCategoryId }: Props) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [vendorName, setVendorName] = useState('');
  const [vendorType, setVendorType] = useState('self');
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const [cost, setCost] = useState('');
  const [repairType, setRepairType] = useState('repair');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(preselectedCategoryId ?? null);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showVendorDropdown, setShowVendorDropdown] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  useEffect(() => { if (visible) setCategoryId(preselectedCategoryId ?? null); }, [visible, preselectedCategoryId]);

  const { addRepair } = useRepairStore();
  const { selectedPropertyId } = usePropertyStore();
  const { vendors } = useVendorStore();
  const { categories } = useCategoryStore();
  const { setPhotos: saveRepairPhotos } = useRepairPhotosStore();
  const { addPhoto: addToPhotoStore } = usePhotoStore();

  const handleSave = async () => {
    if (!title.trim()) { setError('Title is required'); return; }
    if (!selectedPropertyId) { setError('No property selected'); return; }
    setLoading(true);
    setError('');
    try {
      const newId = await addRepair({
        title: title.trim(),
        date: date || new Date().toISOString().split('T')[0],
        vendorName: vendorType === 'self' ? 'Self-Done' : (vendorName.trim() || 'Self-Done'),
        vendorId: selectedVendorId ?? undefined,
        vendorType: vendorType as any,
        repairType: repairType as any,
        cost: cost ? parseFloat(cost) : 0,
        propertyId: selectedPropertyId,
        categoryId: categoryId ?? undefined,
        notes: notes.trim() || undefined,
      });
      if (newId && photos.length > 0) {
        saveRepairPhotos(newId, photos);
        photos.forEach(uri => {
          addToPhotoStore({
            propertyId: selectedPropertyId,
            category: 'maintenance',
            url: uri,
            filename: uri.split('/').pop() ?? 'photo',
            type: 'photo',
          });
        });
      }
      resetAndClose();
    } catch (err: any) {
      setError(err?.message ?? 'Failed to save repair');
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setTitle(''); setDate(new Date().toISOString().split('T')[0]);
    setVendorName(''); setVendorType('self'); setSelectedVendorId(null);
    setCost(''); setRepairType('repair'); setNotes('');
    setCategoryId(null); setPhotos([]); setError('');
    setShowCategoryDropdown(false); setShowVendorDropdown(false);
    onClose();
  };

  const handlePickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Allow photo library access to attach photos.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled && result.assets[0]) setPhotos(prev => [...prev, result.assets[0].uri]);
  };

  const selectedVendorObj = vendors.find(v => v.id === selectedVendorId);
  const selectedCategory = categories.find(c => c.id === categoryId);

  return (
    <>
      <Modal visible={visible} animationType="fade" transparent onRequestClose={resetAndClose}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '90%', shadowColor: Colors.shadow, shadowOpacity: 0.25, shadowRadius: 20, elevation: 10, overflow: 'hidden' }}>

            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.headerBg }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>Add Repair/Maintenance</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity onPress={handleSave} disabled={loading} style={{ paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.primary, opacity: loading ? 0.7 : 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {loading && <ActivityIndicator size="small" color="white" />}
                  <Text style={{ fontSize: 13, color: Colors.white, fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={resetAndClose} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
              {error ? <Text style={{ color: Colors.danger, marginBottom: 12, fontSize: 13 }}>{error}</Text> : null}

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
                {[{ value: 'self', label: 'Self-Done' }, { value: 'vendor', label: 'Vendor' }].map(vt => (
                  <TouchableOpacity key={vt.value} onPress={() => setVendorType(vt.value)}
                    style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: vendorType === vt.value ? Colors.primary : Colors.border, backgroundColor: vendorType === vt.value ? Colors.primaryLight : Colors.card }}>
                    <Text style={{ fontSize: 13, color: vendorType === vt.value ? Colors.primary : Colors.textSecondary, fontWeight: vendorType === vt.value ? '600' : '400' }}>{vt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Vendor fields — side by side */}
              {vendorType !== 'self' && (
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
                  {/* Left: type vendor name */}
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
                  {/* Right: from Vendor Directory */}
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
                    {photos.length > 0 && (
                      <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.white }}>{photos.length}</Text>
                      </View>
                    )}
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
                        <TouchableOpacity onPress={() => setPhotos(prev => prev.filter((_, idx) => idx !== i))}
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
        <PhotoViewerModal photos={photos} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />
      )}
    </>
  );
}

const labelStyle = { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 4 };
const inputStyle = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 14 };
const dateRowStyle = { flexDirection: 'row' as const, alignItems: 'center' as const, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.background, marginBottom: 14, overflow: 'hidden' as const };
const calIconStyle = { paddingHorizontal: 10, paddingVertical: 10, borderRightWidth: 1, borderRightColor: Colors.border };
const dateInputStyle = { flex: 1, paddingHorizontal: 10, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary };
