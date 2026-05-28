import { useState, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Modal,
  ScrollView, useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../constants';
import {
  useBillStore,
  useRepairStore,
  useReminderStore,
  useVendorStore,
  useCategoryStore,
  usePropertyStore,
} from '../stores';

type Props = {
  visible: boolean;
  onClose: () => void;
};

type ResultItem = {
  id: string;
  section: string;
  sectionIcon: string;
  sectionColor: string;
  title: string;
  subtitle?: string;
  badge?: string;
  badgeColor?: string;
  onPress: () => void;
};

export default function SearchModal({ visible, onClose }: Props) {
  const [query, setQuery] = useState('');
  const router = useRouter();
  const { width } = useWindowDimensions();

  const { bills } = useBillStore();
  const { repairs } = useRepairStore();
  const { reminders } = useReminderStore();
  const { vendors } = useVendorStore();
  const { categories } = useCategoryStore();
  const { properties, selectedPropertyId } = usePropertyStore();

  const q = query.trim().toLowerCase();

  const results = useMemo<ResultItem[]>(() => {
    if (!q) return [];
    const items: ResultItem[] = [];

    // Bills
    (bills as any[])
      .filter(b => b.name?.toLowerCase().includes(q))
      .forEach(b => items.push({
        id: `bill-${b.id}`,
        section: 'Recurring Bills',
        sectionIcon: 'refresh-circle-outline',
        sectionColor: Colors.primary,
        title: b.name,
        subtitle: `$${Number(b.amount ?? 0).toFixed(2)} / month`,
        badge: b.next_due_date ? `Due ${new Date(b.next_due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : undefined,
        badgeColor: Colors.warning,
        onPress: () => { onClose(); },
      }));

    // Repairs
    (repairs as any[])
      .filter(r =>
        r.title?.toLowerCase().includes(q) ||
        r.vendor_name?.toLowerCase().includes(q)
      )
      .forEach(r => items.push({
        id: `repair-${r.id}`,
        section: 'Repairs & Projects',
        sectionIcon: 'construct-outline',
        sectionColor: Colors.accentOrange,
        title: r.title,
        subtitle: r.vendor_name ? `Vendor: ${r.vendor_name}` : 'Self-Done',
        badge: r.status === 'done' ? 'Done' : 'Pending',
        badgeColor: r.status === 'done' ? Colors.success : Colors.warning,
        onPress: () => { onClose(); },
      }));

    // Reminders
    (reminders as any[])
      .filter(r =>
        r.title?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q)
      )
      .forEach(r => items.push({
        id: `reminder-${r.id}`,
        section: 'Reminders',
        sectionIcon: 'notifications-outline',
        sectionColor: Colors.warning,
        title: r.title,
        subtitle: r.description || undefined,
        badge: r.due_date ? `Due ${new Date(r.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : undefined,
        badgeColor: Colors.accentBlue,
        onPress: () => { onClose(); },
      }));

    // Vendors
    vendors
      .filter(v =>
        v.name.toLowerCase().includes(q) ||
        v.trade.toLowerCase().includes(q) ||
        v.phone?.toLowerCase().includes(q)
      )
      .forEach(v => items.push({
        id: `vendor-${v.id}`,
        section: 'Vendors',
        sectionIcon: 'people-outline',
        sectionColor: Colors.accentPurple,
        title: v.name,
        subtitle: v.phone ? `${v.trade} · ${v.phone}` : v.trade,
        badge: v.rating ? `★ ${v.rating}` : undefined,
        badgeColor: Colors.warning,
        onPress: () => { onClose(); router.push('/vendors'); },
      }));

    // Categories
    categories
      .filter(c => c.name.toLowerCase().includes(q))
      .forEach(c => items.push({
        id: `category-${c.id}`,
        section: 'Categories',
        sectionIcon: (c.icon as string) ?? 'grid-outline',
        sectionColor: c.color ?? Colors.primary,
        title: c.name,
        subtitle: 'Tap to view appliances & tasks',
        onPress: () => { onClose(); },
      }));

    // Properties
    properties
      .filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q)
      )
      .forEach(p => items.push({
        id: `property-${p.id}`,
        section: 'Properties',
        sectionIcon: 'home-outline',
        sectionColor: Colors.accentBlue,
        title: p.name,
        subtitle: p.address,
        badge: p.id === selectedPropertyId ? 'Active' : undefined,
        badgeColor: Colors.success,
        onPress: () => { onClose(); },
      }));

    return items;
  }, [q, bills, repairs, reminders, vendors, categories, properties]);

  // Group results by section
  const grouped = useMemo(() => {
    const map = new Map<string, ResultItem[]>();
    for (const item of results) {
      if (!map.has(item.section)) map.set(item.section, []);
      map.get(item.section)!.push(item);
    }
    return Array.from(map.entries());
  }, [results]);

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
      <View style={{
        flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'flex-start', alignItems: 'center',
        paddingTop: 60, padding: 16,
      }}>
        <View style={{
          backgroundColor: Colors.card, borderRadius: 16,
          width: '100%', maxWidth: 640,
          maxHeight: '80%',
          shadowColor: '#000', shadowOpacity: 0.3,
          shadowRadius: 20, elevation: 10, overflow: 'hidden',
        }}>
          {/* Search Input Row */}
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 10,
            paddingHorizontal: 16, paddingVertical: 12,
            borderBottomWidth: 1, borderBottomColor: Colors.border,
            backgroundColor: Colors.headerBg,
          }}>
            <Ionicons name="search-outline" size={20} color={Colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search bills, repairs, vendors, reminders..."
              placeholderTextColor={Colors.textMuted}
              autoFocus
              style={{
                flex: 1, fontSize: 15,
                color: Colors.textPrimary, paddingVertical: 4,
              }}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={handleClose}
              style={{
                width: 30, height: 30, borderRadius: 15,
                backgroundColor: Colors.background,
                alignItems: 'center', justifyContent: 'center',
                borderWidth: 1, borderColor: Colors.border,
              }}>
              <Ionicons name="close" size={14} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
            {/* Empty state */}
            {!q && (
              <View style={{ alignItems: 'center', paddingVertical: 40, gap: 10 }}>
                <Ionicons name="search-outline" size={40} color={Colors.textMuted} />
                <Text style={{ fontSize: 15, fontWeight: '600', color: Colors.textSecondary }}>
                  Search your property data
                </Text>
                <Text style={{ fontSize: 13, color: Colors.textMuted, textAlign: 'center', paddingHorizontal: 24 }}>
                  Find bills, repairs, reminders, vendors, categories and more
                </Text>

                {/* Quick hint chips */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 }}>
                  {['HVAC', 'Plumber', 'Electric', 'Repair', 'Insurance'].map(hint => (
                    <TouchableOpacity
                      key={hint}
                      onPress={() => setQuery(hint)}
                      style={{
                        paddingHorizontal: 14, paddingVertical: 6,
                        borderRadius: 20, borderWidth: 1,
                        borderColor: Colors.border, backgroundColor: Colors.background,
                      }}>
                      <Text style={{ fontSize: 13, color: Colors.textSecondary }}>{hint}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* No results */}
            {q.length > 0 && results.length === 0 && (
              <View style={{ alignItems: 'center', paddingVertical: 40, gap: 10 }}>
                <Ionicons name="search-outline" size={40} color={Colors.textMuted} />
                <Text style={{ fontSize: 15, fontWeight: '600', color: Colors.textSecondary }}>
                  No results for "{query}"
                </Text>
                <Text style={{ fontSize: 13, color: Colors.textMuted }}>
                  Try a different search term
                </Text>
              </View>
            )}

            {/* Grouped results */}
            {grouped.map(([section, items]) => (
              <View key={section}>
                {/* Section header */}
                <View style={{
                  flexDirection: 'row', alignItems: 'center', gap: 6,
                  paddingHorizontal: 16, paddingVertical: 8,
                  backgroundColor: Colors.background,
                  borderBottomWidth: 1, borderBottomColor: Colors.border,
                }}>
                  <Ionicons
                    name={items[0].sectionIcon as any}
                    size={13}
                    color={items[0].sectionColor}
                  />
                  <Text style={{
                    fontSize: 11, fontWeight: '700',
                    color: Colors.textSecondary,
                    textTransform: 'uppercase', letterSpacing: 0.5,
                  }}>
                    {section}
                  </Text>
                  <Text style={{ fontSize: 11, color: Colors.textMuted }}>
                    ({items.length})
                  </Text>
                </View>

                {/* Result rows */}
                {items.map(item => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={item.onPress}
                    style={{
                      flexDirection: 'row', alignItems: 'center', gap: 12,
                      paddingHorizontal: 16, paddingVertical: 12,
                      borderBottomWidth: 1, borderBottomColor: Colors.border,
                    }}>
                    {/* Icon dot */}
                    <View style={{
                      width: 36, height: 36, borderRadius: 8,
                      backgroundColor: item.sectionColor + '18',
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Ionicons
                        name={item.sectionIcon as any}
                        size={16}
                        color={item.sectionColor}
                      />
                    </View>

                    {/* Text */}
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 14, fontWeight: '600',
                        color: Colors.textPrimary, marginBottom: 2,
                      }} numberOfLines={1}>
                        {highlightQuery(item.title, query)}
                      </Text>
                      {item.subtitle ? (
                        <Text style={{ fontSize: 12, color: Colors.textSecondary }} numberOfLines={1}>
                          {item.subtitle}
                        </Text>
                      ) : null}
                    </View>

                    {/* Badge */}
                    {item.badge ? (
                      <View style={{
                        backgroundColor: (item.badgeColor ?? Colors.primary) + '18',
                        paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
                      }}>
                        <Text style={{
                          fontSize: 11, fontWeight: '600',
                          color: item.badgeColor ?? Colors.primary,
                        }}>
                          {item.badge}
                        </Text>
                      </View>
                    ) : null}

                    <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>
            ))}

            {/* Result count footer */}
            {results.length > 0 && (
              <View style={{ padding: 16, alignItems: 'center' }}>
                <Text style={{ fontSize: 12, color: Colors.textMuted }}>
                  {results.length} result{results.length !== 1 ? 's' : ''} found
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function highlightQuery(text: string, query: string): string {
  return text;
}
