import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, Image, Alert, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useRepairStore, useCategoryStore, useRepairPhotosStore } from '../../stores';
import RepairDetailModal from './RepairDetailModal';
import AddRepairModal from './AddRepairModal';
import PhotoViewerModal from './PhotoViewerModal';
import ConfirmDeleteModal from './ConfirmDeleteModal';

type Props = { visible: boolean; onClose: () => void };

const SORT_OPTIONS = [
  { value: 'date', label: 'Date' },
  { value: 'cost', label: 'Cost ↓' },
  { value: 'title', label: 'Title' },
];

export default function RepairsViewAllModal({ visible, onClose }: Props) {
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('date');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedRepair, setSelectedRepair] = useState<any>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showAddRepair, setShowAddRepair] = useState(false);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [photoViewer, setPhotoViewer] = useState<{ photos: string[]; index: number } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ message: string; onConfirm: () => void } | null>(null);

  const { repairs, deleteRepair } = useRepairStore();
  const { categories } = useCategoryStore();
  const { photosByRepairId } = useRepairPhotosStore();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  useEffect(() => {
    if (!visible) { setShowDetail(false); setSelectedRepair(null); setShowFilterPanel(false); setShowAddRepair(false); }
  }, [visible]);

  const hasActiveFilter = categoryFilter !== null;

  const handleSort = (col: string) => {
    if (sortCol === col) { setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }
    else { setSortCol(col); setSortDir('asc'); }
  };

  const processed = (() => {
    let list = [...repairs] as any[];
    if (categoryFilter) list = list.filter(r => (r.category_id ?? r.categoryId) === categoryFilter);
    if (sortCol) {
      list.sort((a, b) => {
        if (sortCol === 'amount') return sortDir === 'asc' ? (a.cost ?? 0) - (b.cost ?? 0) : (b.cost ?? 0) - (a.cost ?? 0);
        let aVal = '', bVal = '';
        if (sortCol === 'repair') { aVal = a.title ?? ''; bVal = b.title ?? ''; }
        else if (sortCol === 'category') { aVal = categories.find((c: any) => c.id === (a.category_id ?? a.categoryId))?.name ?? ''; bVal = categories.find((c: any) => c.id === (b.category_id ?? b.categoryId))?.name ?? ''; }
        else if (sortCol === 'date') { aVal = a.date ?? ''; bVal = b.date ?? ''; }
        else if (sortCol === 'vendor') { aVal = a.vendor_name ?? a.vendorName ?? ''; bVal = b.vendor_name ?? b.vendorName ?? ''; }
        return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      });
    } else {
      list.sort((a, b) => {
        if (sortBy === 'cost') return (b.cost ?? 0) - (a.cost ?? 0);
        if (sortBy === 'title') return (a.title ?? '').localeCompare(b.title ?? '');
        return (b.date ?? '') < (a.date ?? '') ? -1 : 1;
      });
    }
    return list;
  })();

  return (
    <>
      <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: isMobile ? 0 : 16 }}>
          <View style={{
            backgroundColor: Colors.card,
            borderRadius: isMobile ? 0 : 16,
            width: isMobile ? '100%' : '98%',
            maxWidth: isMobile ? undefined : 960,
            height: isMobile ? '100%' : undefined,
            maxHeight: isMobile ? '100%' : '88%',
            overflow: 'hidden',
            shadowColor: '#000',
            shadowOpacity: 0.3,
            shadowRadius: 24,
            elevation: 12,
          }}>

            {/* Header */}
            <View style={{ paddingHorizontal: 20, paddingVertical: 14, backgroundColor: Colors.headerBg, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
              <Ionicons name="construct-outline" size={18} color={Colors.accentOrange} />
              <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>All Repair/Maintenance</Text>
              <TouchableOpacity onPress={() => setShowFilterPanel(p => !p)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7, borderWidth: 1, borderColor: hasActiveFilter || showFilterPanel ? Colors.primary : Colors.border, backgroundColor: hasActiveFilter || showFilterPanel ? Colors.primaryLight : Colors.background }}>
                <Ionicons name="options-outline" size={13} color={hasActiveFilter || showFilterPanel ? Colors.primary : Colors.textSecondary} />
                <Text style={{ fontSize: 12, fontWeight: '600', color: hasActiveFilter || showFilterPanel ? Colors.primary : Colors.textSecondary }}>Filter</Text>
                {hasActiveFilter && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: Colors.primary }} />}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowAddRepair(true)} style={{ backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 7 }}>
                <Text style={{ fontSize: 12, color: 'white', fontWeight: '700' }}>+Add</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
              </View>
              {/* Summary badges */}
              {(() => {
                const currentYear = new Date().getFullYear();
                const isFiltered = hasActiveFilter;
                const ytdAll = repairs.reduce((s: number, r: any) => { const d = r.date ?? ''; return d && new Date(d).getFullYear() === currentYear ? s + (r.cost ?? 0) : s; }, 0);
                const allTimeAll = repairs.reduce((s: number, r: any) => s + (r.cost ?? 0), 0);
                const ytdFiltered = processed.reduce((s: number, r: any) => { const d = r.date ?? ''; return d && new Date(d).getFullYear() === currentYear ? s + (r.cost ?? 0) : s; }, 0);
                const allTimeFiltered = processed.reduce((s: number, r: any) => s + (r.cost ?? 0), 0);
                return (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    <Text style={{ fontSize: 11, color: Colors.textMuted, alignSelf: 'center', marginRight: 2 }}>{processed.length} repair{processed.length !== 1 ? 's' : ''}</Text>
                    <View style={{ backgroundColor: Colors.background, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 6, borderWidth: 1, borderColor: Colors.border }}>
                      <Text style={{ fontSize: 11, fontWeight: '500', color: Colors.textSecondary }}>
                        {isFiltered ? `Filtered: $${ytdFiltered.toFixed(2)} of $${ytdAll.toFixed(2)} YTD` : `YTD: $${ytdAll.toFixed(2)}`}
                      </Text>
                    </View>
                    <View style={{ backgroundColor: Colors.background, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 6, borderWidth: 1, borderColor: Colors.border }}>
                      <Text style={{ fontSize: 11, fontWeight: '500', color: Colors.textSecondary }}>
                        {isFiltered ? `All-time: $${allTimeFiltered.toFixed(2)} of $${allTimeAll.toFixed(2)}` : `All-time: $${allTimeAll.toFixed(2)}`}
                      </Text>
                    </View>
                  </View>
                );
              })()}
            </View>

            {/* Inline Filter Panel */}
            {showFilterPanel && (
              <View style={{ paddingHorizontal: 16, paddingVertical: 10, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, width: 56 }}>SORT</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {SORT_OPTIONS.map(opt => (
                        <TouchableOpacity key={opt.value} onPress={() => { setSortBy(opt.value); setSortCol(null); }}
                          style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: sortBy === opt.value && !sortCol ? Colors.primary : Colors.border, backgroundColor: sortBy === opt.value && !sortCol ? Colors.primaryLight : Colors.card }}>
                          <Text style={{ fontSize: 11, color: sortBy === opt.value && !sortCol ? Colors.primary : Colors.textSecondary, fontWeight: sortBy === opt.value && !sortCol ? '600' : '400' }}>{opt.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, width: 56 }}>CATEGORY</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <TouchableOpacity onPress={() => setCategoryFilter(null)}
                        style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: categoryFilter === null ? Colors.primary : Colors.border, backgroundColor: categoryFilter === null ? Colors.primaryLight : Colors.card }}>
                        <Text style={{ fontSize: 11, color: categoryFilter === null ? Colors.primary : Colors.textSecondary, fontWeight: categoryFilter === null ? '600' : '400' }}>All</Text>
                      </TouchableOpacity>
                      {categories.map(c => (
                        <TouchableOpacity key={c.id} onPress={() => setCategoryFilter(c.id)}
                          style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: categoryFilter === c.id ? Colors.primary : Colors.border, backgroundColor: categoryFilter === c.id ? Colors.primaryLight : Colors.card }}>
                          <Text style={{ fontSize: 11, color: categoryFilter === c.id ? Colors.primary : Colors.textSecondary, fontWeight: categoryFilter === c.id ? '600' : '400' }}>{c.name}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              </View>
            )}

            {/* Column Headers — web only */}
            {!isMobile && (
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 9, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 6 }}>
                <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
                  {[
                    { label: 'REPAIR', flex: 1.3, key: 'repair' },
                    { label: 'CATEGORY', flex: 1.0, key: 'category' },
                    { label: 'DATE', flex: 0.9, key: 'date' },
                    { label: 'VENDOR', flex: 1.0, key: 'vendor' },
                    { label: 'AMOUNT', flex: 0.8, key: 'amount' },
                    { label: 'NOTES', flex: 1.0, key: null },
                  ].map(col => (
                    <TouchableOpacity
                      key={col.label}
                      style={{ flex: col.flex, flexDirection: 'row', alignItems: 'center', gap: 2 }}
                      onPress={() => col.key && handleSort(col.key)}
                      disabled={!col.key}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: sortCol === col.key ? Colors.primary : Colors.textPrimary, letterSpacing: 0.3 }}>{col.label}</Text>
                      {col.key && sortCol === col.key && (
                        <Ionicons name={sortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={10} color={Colors.primary} />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={{ width: 44 }}><Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textPrimary, letterSpacing: 0.3 }}>PHOTO</Text></View>
                <View style={{ width: 32 }} />
              </View>
            )}

            {/* Scrollable rows */}
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator>
              {processed.length === 0 ? (
                <View style={{ paddingVertical: 48, alignItems: 'center', gap: 10 }}>
                  <Ionicons name="construct-outline" size={40} color={Colors.border} />
                  <Text style={{ fontSize: 14, color: Colors.textMuted }}>No repairs found</Text>
                  {hasActiveFilter && (
                    <TouchableOpacity onPress={() => { setCategoryFilter(null); }}>
                      <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '600' }}>Clear filters</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : isMobile ? (
                /* Mobile: card layout */
                processed.map((repair: any, index: number) => {
                  const matchingCategory = categories.find((c: any) => c.id === (repair.category_id ?? repair.categoryId));
                  const notes = repair.notes ?? '';
                  const rt = repair.repair_type ?? 'repair';
                  const typeConfig = rt === 'service'
                    ? { label: 'Service', color: Colors.accentBlue, bg: '#EFF6FF' }
                    : rt === 'improvement'
                    ? { label: 'Improve', color: Colors.accentPurple, bg: '#F5F3FF' }
                    : { label: 'Repair', color: Colors.accentOrange, bg: '#FFF7ED' };
                  return (
                    <TouchableOpacity
                      key={repair.id}
                      onPress={() => { setSelectedRepair(repair); setShowDetail(true); }}
                      activeOpacity={0.7}
                      style={{ paddingHorizontal: 16, paddingVertical: 13, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: Colors.border, backgroundColor: index % 2 === 0 ? Colors.card : Colors.background }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 6 }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: 8 }} numberOfLines={2}>{repair.title}</Text>
                        <View style={{ alignItems: 'flex-end', gap: 4 }}>
                          <Text style={{ fontSize: 15, fontWeight: '800', color: Colors.textPrimary }}>${Number(repair.cost ?? 0).toFixed(2)}</Text>
                          <TouchableOpacity
                            onPress={() => setDeleteConfirm({ message: `Delete "${repair.title}"?`, onConfirm: async () => { setDeleteConfirm(null); try { await deleteRepair(repair.id); } catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); } } })}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <View style={{ backgroundColor: typeConfig.bg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 20 }}>
                          <Text style={{ fontSize: 10, color: typeConfig.color, fontWeight: '700' }}>{typeConfig.label}</Text>
                        </View>
                        {matchingCategory && <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{matchingCategory.name}</Text>}
                        <Text style={{ fontSize: 12, color: Colors.textMuted }}>
                          {(repair.vendor_name ?? repair.vendorName) ?? 'Self-Done'}
                        </Text>
                        {repair.date && <Text style={{ fontSize: 12, color: Colors.textMuted }}>· {new Date(repair.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>}
                      </View>
                      {notes ? <Text style={{ fontSize: 11, color: Colors.textMuted, marginTop: 4 }} numberOfLines={1}>{notes}</Text> : null}
                    </TouchableOpacity>
                  );
                })
              ) : (
                /* Web: table layout */
                processed.map((repair: any, index: number) => {
                  const matchingCategory = categories.find((c: any) => c.id === (repair.category_id ?? repair.categoryId));
                  const notes = repair.notes ?? '';
                  const repairPhotoList = photosByRepairId[repair.id] ?? [];
                  return (
                    <View
                      key={repair.id}
                      style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: Colors.border, backgroundColor: index % 2 === 0 ? Colors.card : Colors.background, gap: 6 }}
                    >
                      <TouchableOpacity
                        onPress={() => { setSelectedRepair(repair); setShowDetail(true); }}
                        activeOpacity={0.7}
                        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}
                      >
                        <Text style={{ flex: 1.3, fontSize: 13, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{repair.title}</Text>
                        <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary }} numberOfLines={1}>{matchingCategory?.name ?? 'General'}</Text>
                        <Text style={{ flex: 0.9, fontSize: 12, color: Colors.textSecondary }}>{repair.date ? new Date(repair.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</Text>
                        <Text style={{ flex: 1.0, fontSize: 12, color: repair.vendor_id ? Colors.accentBlue : Colors.textSecondary }} numberOfLines={1}>{(repair.vendor_name ?? repair.vendorName) ?? 'Self-Done'}</Text>
                        <Text style={{ flex: 0.8, fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>${Number(repair.cost ?? 0).toFixed(2)}</Text>
                        <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary, paddingRight: 4 }} numberOfLines={1}>{notes || '—'}</Text>
                      </TouchableOpacity>
                      <View style={{ width: 44, alignItems: 'center', justifyContent: 'center' }}>
                        {repairPhotoList.length > 0 ? (
                          <TouchableOpacity onPress={() => setPhotoViewer({ photos: repairPhotoList, index: 0 })} style={{ position: 'relative' }}>
                            <Image source={{ uri: repairPhotoList[0] }} style={{ width: 34, height: 34, borderRadius: 5, backgroundColor: Colors.border }} resizeMode="cover" />
                            {repairPhotoList.length > 1 && (
                              <View style={{ position: 'absolute', bottom: -3, right: -3, backgroundColor: Colors.primary, borderRadius: 7, minWidth: 14, height: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                <Text style={{ fontSize: 8, color: Colors.white, fontWeight: '700' }}>+{repairPhotoList.length - 1}</Text>
                              </View>
                            )}
                          </TouchableOpacity>
                        ) : (
                          <Ionicons name="camera-outline" size={13} color={Colors.border} />
                        )}
                      </View>
                      <TouchableOpacity
                        onPress={() => setDeleteConfirm({ message: `Delete "${repair.title}"?`, onConfirm: async () => { setDeleteConfirm(null); try { await deleteRepair(repair.id); } catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); } } })}
                        style={{ width: 32, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                      </TouchableOpacity>
                    </View>
                  );
                })
              )}
            </ScrollView>


          </View>
        </View>
      </Modal>

      <RepairDetailModal visible={showDetail} repair={selectedRepair} onClose={() => { setShowDetail(false); setSelectedRepair(null); }} />
      <AddRepairModal visible={showAddRepair} onClose={() => setShowAddRepair(false)} />

      {photoViewer && (
        <PhotoViewerModal photos={photoViewer.photos} initialIndex={photoViewer.index} onClose={() => setPhotoViewer(null)} />
      )}

      <ConfirmDeleteModal
        visible={deleteConfirm !== null}
        message={deleteConfirm?.message ?? ''}
        onConfirm={deleteConfirm?.onConfirm ?? (() => {})}
        onCancel={() => setDeleteConfirm(null)}
      />
    </>
  );
}
