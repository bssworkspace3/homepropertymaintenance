import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, TextInput, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useVendorStore } from '../../stores';
import type { Vendor } from '../../lib/types';

type Props = {
  visible: boolean;
  onClose: () => void;
  onAddVendor: () => void;
  onSelectVendor: (vendor: Vendor) => void;
};

const AVATAR_COLORS = [
  { bg: '#FEF3C7', text: '#92400E' },
  { bg: '#D1FAE5', text: '#065F46' },
  { bg: '#DBEAFE', text: '#1E40AF' },
  { bg: '#F3E8FF', text: '#6D28D9' },
  { bg: '#FCE7F3', text: '#9D174D' },
  { bg: '#FEE2E2', text: '#991B1B' },
  { bg: '#E0F2FE', text: '#075985' },
  { bg: '#F0FDF4', text: '#14532D' },
];

export default function VendorDirectoryModal({ visible, onClose, onAddVendor, onSelectVendor }: Props) {
  const [search, setSearch] = useState('');
  const { vendors } = useVendorStore();

  const filtered = vendors.filter(v => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return v.name.toLowerCase().includes(q) || (v.trade ?? '').toLowerCase().includes(q);
  });

  const handleClose = () => {
    setSearch('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{
          backgroundColor: Colors.card,
          borderRadius: 16,
          width: '95%',
          maxWidth: 640,
          maxHeight: '88%',
          overflow: 'hidden',
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 20,
          elevation: 10,
        }}>
          {/* Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: 20, paddingVertical: 16,
            borderBottomWidth: 1, borderBottomColor: Colors.border,
            backgroundColor: Colors.headerBg,
          }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>Vendor Directory</Text>
              <Text style={{ fontSize: 12, color: Colors.textMuted, marginTop: 2 }}>
                {vendors.length} trusted vendor{vendors.length !== 1 ? 's' : ''} · sorted by recently used
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border }}
            >
              <Ionicons name="close" size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={{ paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: Colors.background }}>
              <Ionicons name="search-outline" size={15} color={Colors.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search vendors, trades, names..."
                placeholderTextColor={Colors.textMuted}
                style={{ flex: 1, fontSize: 13, color: Colors.textPrimary }}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={15} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Vendor grid */}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
            {filtered.length === 0 ? (
              <Text style={{ textAlign: 'center', color: Colors.textMuted, paddingVertical: 28, fontSize: 13 }}>
                {search ? 'No vendors match your search' : 'No vendors yet — add one below'}
              </Text>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {filtered.map((vendor, idx) => {
                  const ac = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                  return (
                    <TouchableOpacity
                      key={vendor.id}
                      onPress={() => { handleClose(); onSelectVendor(vendor); }}
                      activeOpacity={0.75}
                      style={{
                        width: '48%',
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: Colors.card,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: Colors.border,
                        padding: 10,
                        gap: 8,
                      }}
                    >
                      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: ac.bg, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Text style={{ fontSize: 15, fontWeight: '800', color: ac.text }}>{vendor.name.charAt(0).toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary }} numberOfLines={1}>{vendor.name}</Text>
                        <Text style={{ fontSize: 11, color: Colors.textSecondary }} numberOfLines={1}>
                          {vendor.trade}{vendor.rating ? ` · ${vendor.rating}★` : ''}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 5 }}>
                        <View style={{ width: 28, height: 28, borderRadius: 7, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="chatbubble-outline" size={12} color={Colors.textSecondary} />
                        </View>
                        <TouchableOpacity
                          onPress={() => vendor.phone && Linking.openURL(`tel:${vendor.phone}`)}
                          style={{ width: 28, height: 28, borderRadius: 7, backgroundColor: vendor.phone ? Colors.success : Colors.background, borderWidth: vendor.phone ? 0 : 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Ionicons name="call-outline" size={12} color={vendor.phone ? 'white' : Colors.textMuted} />
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            paddingVertical: 14,
            borderTopWidth: 1,
            borderTopColor: Colors.border,
            backgroundColor: Colors.headerBg,
          }}>
            <TouchableOpacity onPress={handleClose}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary, fontWeight: '600' }}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { handleClose(); onAddVendor(); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.success, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 }}
            >
              <Ionicons name="add" size={16} color="white" />
              <Text style={{ fontSize: 14, color: 'white', fontWeight: '700' }}>Add Vendor</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
