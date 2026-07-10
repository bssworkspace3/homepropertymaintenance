import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useAssetStore } from '../../stores';
import type { Asset } from '../../stores/assetStore';

const CATEGORIES = ['HVAC', 'Appliances', 'Electrical', 'Plumbing', 'Roofing', 'Exterior', 'Interior', 'Landscaping', 'Security', 'Structural'];

const CATEGORY_ICONS: Record<string, string> = {
  'HVAC': 'thermometer-outline',
  'Appliances': 'cube-outline',
  'Electrical': 'flash-outline',
  'Plumbing': 'water-outline',
  'Roofing': 'home-outline',
  'Exterior': 'sunny-outline',
  'Interior': 'bed-outline',
  'Landscaping': 'leaf-outline',
  'Security': 'shield-outline',
  'Structural': 'build-outline',
};

type Props = {
  visible: boolean;
  onClose: () => void;
  editAsset?: Asset | null;
  propertyId: string;
};

export default function AddAssetModal({ visible, onClose, editAsset, propertyId }: Props) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Appliances');
  const [installedYear, setInstalledYear] = useState('');
  const [expectedLifeYears, setExpectedLifeYears] = useState('');
  const [warrantyExpiry, setWarrantyExpiry] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { addAsset, updateAsset } = useAssetStore();

  useEffect(() => {
    if (editAsset) {
      setName(editAsset.name);
      setCategory(editAsset.category);
      setInstalledYear(String(editAsset.installedYear ?? ''));
      setExpectedLifeYears(String(editAsset.expectedLifeYears ?? ''));
      setWarrantyExpiry(editAsset.warrantyExpiry ?? '');
      setNotes(editAsset.notes ?? '');
    } else {
      resetFields();
    }
  }, [editAsset, visible]);

  function resetFields() {
    setName('');
    setCategory('Appliances');
    setInstalledYear('');
    setExpectedLifeYears('');
    setWarrantyExpiry('');
    setNotes('');
    setError('');
  }

  async function handleSave() {
    if (!name.trim()) { setError('Asset name is required'); return; }
    const yr = parseInt(installedYear);
    if (!installedYear || isNaN(yr) || yr < 1900 || yr > new Date().getFullYear()) {
      setError('Enter a valid installed year (e.g. 2018)');
      return;
    }
    const life = parseInt(expectedLifeYears);
    if (!expectedLifeYears || isNaN(life) || life < 1 || life > 100) {
      setError('Enter expected life in years (e.g. 15)');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        category,
        icon: CATEGORY_ICONS[category] ?? 'cube-outline',
        installedYear: yr,
        expectedLifeYears: life,
        warrantyExpiry: warrantyExpiry.trim() || undefined,
        notes: notes.trim() || undefined,
        propertyId,
      };
      if (editAsset) {
        await updateAsset(editAsset.id, payload);
      } else {
        await addAsset(payload);
      }
      resetFields();
      onClose();
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    resetFields();
    onClose();
  }

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden' }}>

          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textPrimary }}>
              {editAsset ? 'Edit Asset' : 'Add Asset'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TouchableOpacity
                onPress={handleSave}
                disabled={loading}
                style={{ backgroundColor: Colors.primary, paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: loading ? 0.7 : 1 }}
              >
                {loading && <ActivityIndicator size="small" color="white" />}
                <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleClose} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border }}>
                <Ionicons name="close" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, gap: 14 }}>
            {error ? <Text style={{ color: Colors.danger, fontSize: 13, marginBottom: 4 }}>{error}</Text> : null}

            <View>
              <Text style={label}>Asset / Item Name *</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. HVAC System, Water Heater, Roof"
                placeholderTextColor={Colors.textMuted}
                style={input}
              />
            </View>

            <View>
              <Text style={label}>Category *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 2 }}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={{
                        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
                        borderWidth: 1,
                        borderColor: category === cat ? Colors.primary : Colors.border,
                        backgroundColor: category === cat ? Colors.primaryLight : Colors.card,
                      }}
                    >
                      <Text style={{ fontSize: 12, color: category === cat ? Colors.primary : Colors.textSecondary, fontWeight: category === cat ? '700' : '400' }}>{cat}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={label}>Year Installed *</Text>
                <TextInput
                  value={installedYear}
                  onChangeText={setInstalledYear}
                  placeholder="e.g. 2018"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="numeric"
                  maxLength={4}
                  style={input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={label}>Expected Life (years) *</Text>
                <TextInput
                  value={expectedLifeYears}
                  onChangeText={setExpectedLifeYears}
                  placeholder="e.g. 15"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="numeric"
                  maxLength={3}
                  style={input}
                />
              </View>
            </View>

            <View>
              <Text style={label}>Warranty Expiry (YYYY-MM-DD)</Text>
              <TextInput
                value={warrantyExpiry}
                onChangeText={setWarrantyExpiry}
                placeholder="e.g. 2028-12-31 (optional)"
                placeholderTextColor={Colors.textMuted}
                style={input}
              />
            </View>

            <View>
              <Text style={label}>Notes</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Optional notes about this asset..."
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={3}
                style={[input, { height: 72, textAlignVertical: 'top' }]}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const label = {
  fontSize: 12,
  fontWeight: '600' as const,
  color: Colors.textSecondary,
  marginBottom: 6,
};

const input = {
  borderWidth: 1,
  borderColor: Colors.border,
  borderRadius: 8,
  paddingHorizontal: 12,
  paddingVertical: 10,
  fontSize: 14,
  color: Colors.textPrimary,
  backgroundColor: Colors.background,
};
