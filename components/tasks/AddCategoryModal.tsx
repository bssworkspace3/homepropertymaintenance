import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useCategoryStore, usePropertyStore } from '../../stores';
import { supabase } from '../../lib/supabase';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const ICON_OPTIONS = [
  { name: 'snow-outline', label: 'HVAC' },
  { name: 'grid-outline', label: 'Appliances' },
  { name: 'leaf-outline', label: 'Lawn' },
  { name: 'camera-outline', label: 'Camera' },
  { name: 'water-outline', label: 'Plumbing' },
  { name: 'car-outline', label: 'Vehicle' },
  { name: 'home-outline', label: 'General' },
  { name: 'flash-outline', label: 'Electric' },
  { name: 'hammer-outline', label: 'Tools' },
  { name: 'shield-outline', label: 'Security' },
];

const COLOR_OPTIONS = [
  '#3B82F6', '#10B981', '#F97316', '#EF4444',
  '#8B5CF6', '#F59E0B', '#06B6D4', '#1A5C38',
];

export default function AddCategoryModal({ visible, onClose }: Props) {
  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('home-outline');
  const [selectedColor, setSelectedColor] = useState('#3B82F6');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { addCategory } = useCategoryStore();
  const { selectedPropertyId } = usePropertyStore();

  const handleSave = async () => {
    if (!name.trim()) { setError('Category name is required'); return; }
    if (!selectedPropertyId) { setError('No property selected'); return; }

    setLoading(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      await addCategory({
        name: name.trim(),
        icon: selectedIcon,
        color: selectedColor,
        propertyId: selectedPropertyId,
      });
      resetAndClose();
    } catch {
      setError('Failed to save category');
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setName('');
    setSelectedIcon('home-outline');
    setSelectedColor('#3B82F6');
    setError('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={resetAndClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{
          backgroundColor: Colors.card,
          borderRadius: 16,
          width: '95%',
          maxWidth: 560,
          maxHeight: '85%',
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 20,
          elevation: 10,
          overflow: 'hidden',
        }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            paddingHorizontal: 20, paddingVertical: 16,
            borderBottomWidth: 1, borderBottomColor: Colors.border,
            backgroundColor: Colors.headerBg,
          }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>
              Add Category
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TouchableOpacity
                onPress={handleSave}
                disabled={loading}
                style={{ paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.primary, opacity: loading ? 0.7 : 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {loading && <ActivityIndicator size="small" color="white" />}
                <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={resetAndClose}
                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>

            {error ? (
              <Text style={{ color: Colors.danger, marginBottom: 12, fontSize: 13 }}>{error}</Text>
            ) : null}

            {/* Name */}
            <Text style={labelStyle}>Category Name *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Electrical"
              placeholderTextColor={Colors.textMuted}
              style={inputStyle}
            />

            {/* Icon Picker */}
            <Text style={labelStyle}>Icon</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              {ICON_OPTIONS.map((icon) => (
                <TouchableOpacity
                  key={icon.name}
                  onPress={() => setSelectedIcon(icon.name)}
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 10,
                    borderWidth: 2,
                    borderColor: selectedIcon === icon.name ? Colors.primary : Colors.border,
                    backgroundColor: selectedIcon === icon.name ? Colors.primaryLight : Colors.background,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons
                    name={icon.name as any}
                    size={22}
                    color={selectedIcon === icon.name ? Colors.primary : Colors.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Color Picker */}
            <Text style={labelStyle}>Color</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
              {COLOR_OPTIONS.map((color) => (
                <TouchableOpacity
                  key={color}
                  onPress={() => setSelectedColor(color)}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: color,
                    borderWidth: selectedColor === color ? 3 : 0,
                    borderColor: Colors.textPrimary,
                  }}
                />
              ))}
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

const inputStyle = {
  borderWidth: 1,
  borderColor: Colors.border,
  borderRadius: 8,
  paddingHorizontal: 12,
  paddingVertical: 10,
  fontSize: 14,
  color: Colors.textPrimary,
  backgroundColor: Colors.background,
  marginBottom: 14,
};
