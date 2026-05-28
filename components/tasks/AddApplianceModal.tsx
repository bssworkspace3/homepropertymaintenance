import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Modal,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useApplianceStore, usePropertyStore } from '../../stores';
import { supabase } from '../../lib/supabase';
import ScanPhotoModal, { type ScanExtractedFields } from './ScanPhotoModal';

type Props = {
  visible: boolean;
  categoryId: string | null;
  preselectedSubcategoryId?: string | null;
  onClose: () => void;
  onSaved: () => void;
};

export default function AddApplianceModal({
  visible, categoryId, preselectedSubcategoryId, onClose, onSaved,
}: Props) {
  const { subcategories, addAppliance } = useApplianceStore();
  const { selectedPropertyId } = usePropertyStore();

  const [subcategoryId, setSubcategoryId] = useState(preselectedSubcategoryId ?? '');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [location, setLocation] = useState('');
  const [warrantyExpiry, setWarrantyExpiry] = useState('');
  const [notes, setNotes] = useState('');

  const [showScan, setShowScan] = useState(false);
  const [autoFillCount, setAutoFillCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) setSubcategoryId(preselectedSubcategoryId ?? '');
  }, [visible, preselectedSubcategoryId]);

  const catSubcategories = (() => {
    const seen = new Set<string>();
    return subcategories.filter(s => {
      const sCatId = (s as any).category_id ?? s.categoryId;
      if (sCatId !== categoryId) return false;
      if (seen.has(s.name)) return false;
      seen.add(s.name);
      return true;
    });
  })();

  const selectedSub = catSubcategories.find(s => s.id === subcategoryId);

  const handleAutoFilled = (fields: ScanExtractedFields, count: number) => {
    if (fields.name) setName(fields.name);
    if (fields.brand) setBrand(fields.brand);
    if (fields.modelNumber) setModelNumber(fields.modelNumber);
    if (fields.serialNumber) setSerialNumber(fields.serialNumber);
    if (fields.manufacturer) setManufacturer(fields.manufacturer);
    if (fields.purchaseDate) setPurchaseDate(fields.purchaseDate);
    if (fields.warrantyExpiry) setWarrantyExpiry(fields.warrantyExpiry);
    if (fields.location) setLocation(fields.location);
    setAutoFillCount(count);
  };

  const handleSave = async () => {
    if (!name.trim()) { setError('Item name is required'); return; }
    if (!subcategoryId) { setError('Please select a subcategory'); return; }
    if (!selectedPropertyId) { setError('No property selected'); return; }
    setLoading(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      await addAppliance({
        subcategoryId,
        propertyId: selectedPropertyId,
        userId: session.user.id,
        name: name.trim(),
        brand: brand.trim() || undefined,
        modelNumber: modelNumber.trim() || undefined,
        serialNumber: serialNumber.trim() || undefined,
        manufacturer: manufacturer.trim() || undefined,
        purchaseDate: purchaseDate || undefined,
        purchasePrice: purchasePrice ? parseFloat(purchasePrice) : undefined,
        location: location.trim() || undefined,
        warrantyExpiry: warrantyExpiry || undefined,
        notes: notes.trim() || undefined,
        status: 'active',
      });
      onSaved();
      reset();
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setSubcategoryId(preselectedSubcategoryId ?? '');
    setName(''); setBrand(''); setModelNumber(''); setSerialNumber('');
    setManufacturer(''); setPurchaseDate(''); setPurchasePrice('');
    setLocation(''); setWarrantyExpiry(''); setNotes('');
    setAutoFillCount(0); setError('');
  };

  const handleClose = () => { reset(); onClose(); };

  const inputStyle = {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14 as const,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  };

  const labelStyle = {
    fontSize: 11 as const,
    fontWeight: '700' as const,
    color: Colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 4,
    textTransform: 'uppercase' as const,
  };

  return (
    <>
      <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
        <View style={{
          flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'center', alignItems: 'center', padding: 16,
        }}>
          <View style={{
            backgroundColor: Colors.card, borderRadius: 16,
            width: '95%', maxWidth: 560, maxHeight: '90%', overflow: 'hidden',
          }}>
            {/* Header */}
            <View style={{
              flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
              paddingHorizontal: 20, paddingVertical: 16,
              borderBottomWidth: 1, borderBottomColor: Colors.border,
            }}>
              <View>
                <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>Add item</Text>
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                  Add a new item to{selectedSub ? ` ${selectedSub.name}` : ''}. Track its info, photos, and reminders.
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={handleSave}
                  disabled={loading}
                  style={{
                    paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8,
                    backgroundColor: Colors.primary, opacity: loading ? 0.7 : 1,
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                  }}>
                  {loading && <ActivityIndicator size="small" color="white" />}
                  <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>
                    {loading ? 'Saving...' : 'Create item'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleClose}
                  style={{
                    width: 32, height: 32, borderRadius: 16,
                    borderWidth: 1, borderColor: Colors.border,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
              {error ? (
                <Text style={{ color: Colors.danger, marginBottom: 12, fontSize: 13 }}>{error}</Text>
              ) : null}

              {autoFillCount > 0 && (
                <View style={{
                  flexDirection: 'row', alignItems: 'center', gap: 8,
                  backgroundColor: Colors.successBg, borderRadius: 10,
                  padding: 12, marginBottom: 16,
                }}>
                  <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                  <Text style={{ fontSize: 13, color: Colors.success, fontWeight: '600', flex: 1 }}>
                    AI filled {autoFillCount} fields — review and edit below
                  </Text>
                </View>
              )}

              {/* Snap photo banner */}
              <TouchableOpacity
                onPress={() => setShowScan(true)}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 12,
                  backgroundColor: Colors.primaryLight, borderRadius: 10,
                  padding: 14, marginBottom: 20,
                }}>
                <View style={{
                  width: 40, height: 40, borderRadius: 10,
                  backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
                }}>
                  <Ionicons name="camera-outline" size={20} color="white" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>
                    Snap a photo — we'll fill the rest
                  </Text>
                  <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                    Capture the model/serial sticker and auto-fill brand, model, warranty & specs
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Divider */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <View style={{ flex: 1, height: 1, backgroundColor: Colors.border }} />
                <Text style={{ fontSize: 11, color: Colors.textMuted, fontWeight: '600', letterSpacing: 0.5 }}>
                  OR ENTER MANUALLY
                </Text>
                <View style={{ flex: 1, height: 1, backgroundColor: Colors.border }} />
              </View>

              {/* Subcategory selector */}
              {catSubcategories.length > 1 && (
                <>
                  <Text style={labelStyle}>Subcategory *</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {catSubcategories.map(sub => (
                        <TouchableOpacity
                          key={sub.id}
                          onPress={() => setSubcategoryId(sub.id)}
                          style={{
                            paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1,
                            borderColor: subcategoryId === sub.id ? Colors.primary : Colors.border,
                            backgroundColor: subcategoryId === sub.id ? Colors.primaryLight : Colors.card,
                          }}>
                          <Text style={{
                            fontSize: 13,
                            color: subcategoryId === sub.id ? Colors.primary : Colors.textSecondary,
                            fontWeight: subcategoryId === sub.id ? '600' : '400',
                          }}>
                            {sub.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </>
              )}

              {/* ITEM NAME */}
              <Text style={labelStyle}>Item Name *</Text>
              <TextInput
                value={name} onChangeText={setName}
                placeholder="e.g. Refrigerator, Water Heater..."
                placeholderTextColor={Colors.textMuted}
                style={[inputStyle, { marginBottom: 14 }]}
              />

              {/* BRAND + MODEL # */}
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Brand</Text>
                  <TextInput
                    value={brand} onChangeText={setBrand}
                    placeholder="Samsung"
                    placeholderTextColor={Colors.textMuted}
                    style={inputStyle}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Model #</Text>
                  <TextInput
                    value={modelNumber} onChangeText={setModelNumber}
                    placeholder="RF28R7351SR"
                    placeholderTextColor={Colors.textMuted}
                    style={inputStyle}
                  />
                </View>
              </View>

              {/* SERIAL + MANUFACTURER */}
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Serial Number</Text>
                  <TextInput
                    value={serialNumber} onChangeText={setSerialNumber}
                    placeholder="e.g. 0G7H3CBT..."
                    placeholderTextColor={Colors.textMuted}
                    style={inputStyle}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Manufacturer</Text>
                  <TextInput
                    value={manufacturer} onChangeText={setManufacturer}
                    placeholder="e.g. Samsung"
                    placeholderTextColor={Colors.textMuted}
                    style={inputStyle}
                  />
                </View>
              </View>

              {/* PURCHASED + PURCHASE PRICE */}
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Purchased</Text>
                  <TextInput
                    value={purchaseDate} onChangeText={setPurchaseDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={Colors.textMuted}
                    style={inputStyle}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Purchase Price ($)</Text>
                  <TextInput
                    value={purchasePrice} onChangeText={setPurchasePrice}
                    placeholder="2499.00"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="decimal-pad"
                    style={inputStyle}
                  />
                </View>
              </View>

              {/* WARRANTY UNTIL + LOCATION */}
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Warranty Until</Text>
                  <TextInput
                    value={warrantyExpiry} onChangeText={setWarrantyExpiry}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={Colors.textMuted}
                    style={inputStyle}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={labelStyle}>Location</Text>
                  <TextInput
                    value={location} onChangeText={setLocation}
                    placeholder="Kitchen"
                    placeholderTextColor={Colors.textMuted}
                    style={inputStyle}
                  />
                </View>
              </View>

              {/* NOTES */}
              <Text style={labelStyle}>Notes (Optional)</Text>
              <TextInput
                value={notes} onChangeText={setNotes}
                placeholder="Filter spec, serial, warranty info..."
                placeholderTextColor={Colors.textMuted}
                multiline
                style={[inputStyle, { height: 70, textAlignVertical: 'top' }]}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ScanPhotoModal
        visible={showScan}
        onClose={() => setShowScan(false)}
        onAutoFilled={handleAutoFilled}
        subcategoryName={selectedSub?.name}
      />
    </>
  );
}
