import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useCategoryStore, usePropertyStore } from '../../stores';
import { supabase } from '../../lib/supabase';
import ScreenHeader from '../../components/common/ScreenHeader';

const ICON_OPTIONS = [
  { name: 'snow-outline', label: 'HVAC' }, { name: 'grid-outline', label: 'Appliances' },
  { name: 'leaf-outline', label: 'Lawn' }, { name: 'camera-outline', label: 'Camera' },
  { name: 'water-outline', label: 'Plumbing' }, { name: 'car-outline', label: 'Vehicle' },
  { name: 'home-outline', label: 'General' }, { name: 'flash-outline', label: 'Electric' },
  { name: 'hammer-outline', label: 'Tools' }, { name: 'shield-outline', label: 'Security' },
];

const COLOR_OPTIONS = [
  '#3B82F6', '#10B981', '#F97316', '#EF4444',
  '#8B5CF6', '#F59E0B', '#06B6D4', '#1A5C38',
];

export default function AddCategoryScreen() {
  const router = useRouter();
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
    setLoading(true); setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      await addCategory({ name: name.trim(), icon: selectedIcon, color: selectedColor, propertyId: selectedPropertyId });
      router.back();
    } catch {
      setError('Failed to save category');
    } finally { setLoading(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScreenHeader title="Add Category" onBack={() => router.back()} breadcrumbs={['Maintenance']}
        rightElement={
          <TouchableOpacity onPress={handleSave} disabled={loading} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary, opacity: loading ? 0.7 : 1, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            {loading && <ActivityIndicator size="small" color="white" />}
            <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
          </TouchableOpacity>
        }
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
        {error ? <Text style={{ color: Colors.danger, marginBottom: 12, fontSize: 13 }}>{error}</Text> : null}

        <Text style={lbl}>Category Name *</Text>
        <TextInput value={name} onChangeText={setName} placeholder="e.g. Electrical" placeholderTextColor={Colors.textMuted} style={inp} />

        <Text style={lbl}>Icon</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          {ICON_OPTIONS.map(icon => (
            <TouchableOpacity key={icon.name} onPress={() => setSelectedIcon(icon.name)} style={{ width: 52, height: 52, borderRadius: 10, borderWidth: 2, borderColor: selectedIcon === icon.name ? Colors.primary : Colors.border, backgroundColor: selectedIcon === icon.name ? Colors.primaryLight : Colors.background, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={icon.name as any} size={22} color={selectedIcon === icon.name ? Colors.primary : Colors.textSecondary} />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={lbl}>Color</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
          {COLOR_OPTIONS.map(color => (
            <TouchableOpacity key={color} onPress={() => setSelectedColor(color)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: color, borderWidth: selectedColor === color ? 3 : 0, borderColor: Colors.textPrimary }} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const lbl = { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 4 };
const inp = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 14 };
