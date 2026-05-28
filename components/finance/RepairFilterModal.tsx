import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useCategoryStore } from '../../stores';

const SORT_OPTIONS = [
  { value: 'date', label: 'Date (Newest)' },
  { value: 'cost', label: 'Cost ↓' },
  { value: 'title', label: 'Title A→Z' },
];

export type RepairFilterState = { categoryFilter: string | null; sortBy: string };

type Props = {
  visible: boolean;
  current: RepairFilterState;
  onApply: (f: RepairFilterState) => void;
  onClose: () => void;
};

export default function RepairFilterModal({ visible, current, onApply, onClose }: Props) {
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState('date');
  const { categories } = useCategoryStore();

  useEffect(() => {
    if (visible) {
      setCategory(current.categoryFilter);
      setSort(current.sortBy);
    }
  }, [visible]);

  const hasFilters = category !== null;

  const handleApply = () => {
    onApply({ categoryFilter: category, sortBy: sort });
    onClose();
  };

  const handleClear = () => {
    setCategory(null);
    setSort('date');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}>
        <View style={{ backgroundColor: Colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '72%' }}>

          {/* Handle */}
          <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.border }} />
          </View>

          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>Filter & Sort Repairs</Text>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              {hasFilters && (
                <TouchableOpacity onPress={handleClear} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 7, backgroundColor: '#FEF2F2' }}>
                  <Text style={{ fontSize: 12, color: Colors.danger, fontWeight: '600' }}>Clear</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={handleApply} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 7, backgroundColor: Colors.primary }}>
                <Text style={{ fontSize: 12, color: 'white', fontWeight: '700' }}>Apply</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={16} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20 }}>

            <SLabel text="FILTER BY CATEGORY" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip label="All Categories" selected={category === null} onPress={() => setCategory(null)} />
                {categories.map(c => (
                  <Chip key={c.id} label={c.name} selected={category === c.id} onPress={() => setCategory(c.id)} />
                ))}
              </View>
            </ScrollView>

            <SLabel text="SORT BY" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SORT_OPTIONS.map(s => (
                <Chip key={s.value} label={s.label} selected={sort === s.value} onPress={() => setSort(s.value)} />
              ))}
            </View>

          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function SLabel({ text }: { text: string }) {
  return <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.6, marginBottom: 10 }}>{text}</Text>;
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: selected ? Colors.primary : Colors.border, backgroundColor: selected ? Colors.primaryLight : Colors.background }}>
      <Text style={{ fontSize: 13, color: selected ? Colors.primary : Colors.textSecondary, fontWeight: selected ? '600' : '400' }}>{label}</Text>
    </TouchableOpacity>
  );
}
