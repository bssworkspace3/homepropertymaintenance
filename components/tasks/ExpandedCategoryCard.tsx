import { useState } from 'react';
import {
  View, Text, TouchableOpacity, Alert, TextInput, Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useApplianceStore } from '../../stores';
import { Category } from '../../lib/types';
import SubcategoryRow from './SubcategoryRow';
import { supabase } from '../../lib/supabase';

type Props = {
  category: Category;
  propertyId: string;
  onAddAppliance: (subcategoryId: string) => void;
};

const ICON_OPTIONS = [
  'cube-outline', 'thermometer-outline', 'flame-outline',
  'water-outline', 'sunny-outline', 'sparkles-outline',
  'snow-outline', 'wine-outline', 'radio-outline', 'cloud-outline',
];

export default function ExpandedCategoryCard({ category, propertyId, onAddAppliance }: Props) {
  const {
    subcategories,
    appliances,
    applianceTasks,
    addSubcategory,
    deleteSubcategory,
    seedDefaultSubcategories,
  } = useApplianceStore();

  const [showAddSub, setShowAddSub] = useState(false);
  const [newSubName, setNewSubName] = useState('');
  const [newSubIcon, setNewSubIcon] = useState('cube-outline');
  const [addSubLoading, setAddSubLoading] = useState(false);
  const [seedLoading, setSeedLoading] = useState(false);

  const catSubcategories = (subcategories as any[]).filter(s => s.category_id === category.id);

  const handleDeleteSubcategory = (id: string, name: string) => {
    Alert.alert(
      'Delete Sub-category',
      `Delete "${name}" and all its appliances?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteSubcategory(id) },
      ]
    );
  };

  const handleAddSubcategory = async () => {
    if (!newSubName.trim()) return;
    setAddSubLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setAddSubLoading(false); return; }
    await addSubcategory({
      categoryId: category.id,
      propertyId,
      userId: session.user.id,
      name: newSubName.trim(),
      icon: newSubIcon,
      isDefault: false,
    });
    setNewSubName('');
    setNewSubIcon('cube-outline');
    setShowAddSub(false);
    setAddSubLoading(false);
  };

  const handleSeedDefaults = async () => {
    setSeedLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { Alert.alert('Error', 'Not logged in'); return; }
      console.log('Seeding for categoryId:', category.id, 'propertyId:', propertyId, 'userId:', session.user.id);
      await seedDefaultSubcategories(category.id, propertyId, session.user.id);
      console.log('Seed complete. Store subcategories:', useApplianceStore.getState().subcategories.length);
    } catch (e: any) {
      Alert.alert('Seed Error', e?.message ?? String(e));
    } finally {
      setSeedLoading(false);
    }
  };

  const accentColor = category.color ?? Colors.primary;
  const accentBg = accentColor + '20';

  return (
    <View style={{
      backgroundColor: Colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.border,
      padding: 16,
      shadowColor: '#000',
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    }}>

      {/* Card Header */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{
            width: 32, height: 32, borderRadius: 8,
            backgroundColor: accentBg,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <Ionicons name={(category.icon ?? 'cube-outline') as any} size={16} color={accentColor} />
          </View>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>
            {category.name}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 12, color: Colors.textMuted }}>
            {catSubcategories.length} sub-categories
          </Text>
          <TouchableOpacity
            onPress={() => setShowAddSub(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: Colors.primaryLight,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 7,
            }}>
            <Ionicons name="add" size={14} color={Colors.primary} />
            <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>
              Sub-category
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Seed defaults prompt — only if no subcategories yet */}
      {catSubcategories.length === 0 && (
        <TouchableOpacity
          onPress={handleSeedDefaults}
          disabled={seedLoading}
          style={{
            backgroundColor: Colors.primaryLight,
            borderRadius: 8,
            padding: 12,
            alignItems: 'center',
            marginBottom: 12,
            gap: 4,
            opacity: seedLoading ? 0.6 : 1,
          }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.primary }}>
            {seedLoading ? 'Loading...' : 'Load Default Sub-categories'}
          </Text>
          <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
            Refrigerator, Oven, Washer, Dryer and more
          </Text>
        </TouchableOpacity>
      )}

      {/* Sub-category Rows */}
      {catSubcategories.map((sub: any) => (
        <SubcategoryRow
          key={sub.id}
          subcategory={sub}
          appliances={(appliances as any[]).filter(a => a.subcategory_id === sub.id)}
          tasks={applianceTasks}
          onAddAppliance={onAddAppliance}
          onDeleteSubcategory={handleDeleteSubcategory}
        />
      ))}

      {/* Add Sub-category Modal */}
      <Modal visible={showAddSub} animationType="slide" transparent onRequestClose={() => setShowAddSub(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{
            backgroundColor: Colors.card,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            padding: 24,
          }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
            }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>
                New Sub-category
              </Text>
              <TouchableOpacity onPress={() => setShowAddSub(false)}>
                <Ionicons name="close" size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6 }}>
              Name
            </Text>
            <TextInput
              value={newSubName}
              onChangeText={setNewSubName}
              placeholder="e.g. Pool Equipment"
              placeholderTextColor={Colors.textMuted}
              style={{
                borderWidth: 1,
                borderColor: Colors.border,
                borderRadius: 8,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                color: Colors.textPrimary,
                backgroundColor: Colors.background,
                marginBottom: 16,
              }}
            />

            <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 8 }}>
              Icon
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
              {ICON_OPTIONS.map((icon) => (
                <TouchableOpacity
                  key={icon}
                  onPress={() => setNewSubIcon(icon)}
                  style={{
                    width: 44, height: 44, borderRadius: 8,
                    borderWidth: 2,
                    borderColor: newSubIcon === icon ? Colors.primary : Colors.border,
                    backgroundColor: newSubIcon === icon ? Colors.primaryLight : Colors.background,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                  <Ionicons
                    name={icon as any}
                    size={20}
                    color={newSubIcon === icon ? Colors.primary : Colors.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              onPress={handleAddSubcategory}
              disabled={addSubLoading || !newSubName.trim()}
              style={{
                backgroundColor: Colors.primary,
                paddingVertical: 14,
                borderRadius: 10,
                alignItems: 'center',
                opacity: addSubLoading || !newSubName.trim() ? 0.6 : 1,
              }}>
              <Text style={{ color: 'white', fontSize: 15, fontWeight: '700' }}>
                {addSubLoading ? 'Saving...' : 'Create Sub-category'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
