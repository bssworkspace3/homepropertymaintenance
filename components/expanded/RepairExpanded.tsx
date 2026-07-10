import { View, Text, TouchableOpacity, Image, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants';
import type { Repair } from '../../lib/types';
import type { Category } from '../../lib/types';

const TYPE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  service: { label: 'Service', color: Colors.accentService, bg: Colors.accentServiceBg },
  improvement: { label: 'Improve', color: Colors.accentPurple2, bg: Colors.accentPurpleBg },
  repair: { label: 'Repair', color: Colors.accentRepair, bg: Colors.accentOrangeBg },
};

interface Props {
  repair: any;
  categories: Category[];
  photoUrls: string[];
  onDelete: () => void;
  onToggle: () => void;
  onViewPhoto?: (photos: string[], idx: number) => void;
}

export default function RepairExpanded({ repair, categories, photoUrls, onDelete, onToggle, onViewPhoto }: Props) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const rt = (repair as any).repair_type ?? 'repair';
  const tc = TYPE_CONFIG[rt] ?? TYPE_CONFIG.repair;
  const catName = categories.find(c => c.id === ((repair as any).category_id ?? repair.categoryId))?.name ?? 'General';
  const vendor = (repair as any).vendor_name ?? repair.vendorName ?? 'Self-Done';

  const fmtDate = (d?: string) =>
    d ? new Date(d).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—';

  const infoFields = [
    { label: 'Type', value: tc.label },
    { label: 'Category', value: catName },
    { label: 'Vendor', value: vendor },
    { label: 'Date', value: fmtDate(repair.date) },
    { label: 'Amount', value: `$${Number(repair.cost ?? 0).toFixed(2)}` },
  ];

  return (
    <View>
      {/* Action strip */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 14, paddingVertical: 10,
        borderBottomWidth: 1, borderBottomColor: Colors.border, flexWrap: 'wrap',
        backgroundColor: Colors.card,
      }}>
        <TouchableOpacity
          onPress={() => router.push(`/repair/edit?id=${repair.id}` as any)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card }}
        >
          <Ionicons name="create-outline" size={14} color={Colors.textSecondary} />
          <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onDelete}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.dangerBg, backgroundColor: Colors.dangerBg }}
        >
          <Ionicons name="trash-outline" size={13} color={Colors.danger} />
          <Text style={{ fontSize: 12, color: Colors.danger, fontWeight: '600' }}>Delete</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onToggle}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 8, marginLeft: 'auto' as any }}
        >
          <Ionicons name="chevron-up" size={13} color={Colors.textSecondary} />
          <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Minimize</Text>
        </TouchableOpacity>
      </View>

      <View style={{ padding: 14, gap: 12 }}>
        {/* Info card */}
        <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, padding: 14 }}>
          <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.5, marginBottom: 10 }}>
            REPAIR DETAILS
          </Text>
          <View style={{ flexDirection: isWide ? 'row' : 'column', flexWrap: 'wrap', gap: 14 }}>
            {infoFields.map(f => (
              <View key={f.label} style={{ minWidth: 100 }}>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.4, marginBottom: 2 }}>
                  {f.label.toUpperCase()}
                </Text>
                {f.label === 'Type' ? (
                  <View style={{ backgroundColor: tc.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, alignSelf: 'flex-start' }}>
                    <Text style={{ fontSize: 11, color: tc.color, fontWeight: '700' }}>{f.value}</Text>
                  </View>
                ) : (
                  <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{f.value}</Text>
                )}
              </View>
            ))}
          </View>
          {((repair as any).notes ?? '').length > 0 && (
            <Text style={{ fontSize: 12, color: Colors.textSecondary, fontStyle: 'italic', marginTop: 10 }}>
              {(repair as any).notes}
            </Text>
          )}
        </View>

        {/* Photos */}
        {photoUrls.length > 0 && (
          <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, padding: 14 }}>
            <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.5, marginBottom: 10 }}>PHOTOS</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {photoUrls.map((uri, i) => (
                <TouchableOpacity key={i} onPress={() => onViewPhoto?.(photoUrls, i)}>
                  <Image
                    source={{ uri }}
                    style={{ width: 60, height: 60, borderRadius: 6, backgroundColor: Colors.border }}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
