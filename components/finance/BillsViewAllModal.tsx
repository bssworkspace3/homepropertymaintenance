import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useBillStore, useBillPhotosStore } from '../../stores';
import BillDetailModal from './BillDetailModal';
import AddBillModal from './AddBillModal';
import PhotoViewerModal from './PhotoViewerModal';
import ConfirmDeleteModal from './ConfirmDeleteModal';

type Props = { visible: boolean; onClose: () => void };

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'due_date', label: 'Due Date' },
  { value: 'name', label: 'Name' },
  { value: 'amount', label: 'Amount ↓' },
];

export default function BillsViewAllModal({ visible, onClose }: Props) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [monthFilter, setMonthFilter] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedBill, setSelectedBill] = useState<any>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showAddBill, setShowAddBill] = useState(false);
  const [billSortCol, setBillSortCol] = useState<string | null>(null);
  const [billSortDir, setBillSortDir] = useState<'asc' | 'desc'>('asc');
  const [photoViewer, setPhotoViewer] = useState<{ photos: string[]; index: number } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ message: string; onConfirm: () => void } | null>(null);

  const { bills, deleteBill } = useBillStore();
  const { photosByBillId } = useBillPhotosStore();

  useEffect(() => {
    if (!visible) { setShowDetail(false); setSelectedBill(null); setShowFilterPanel(false); setShowAddBill(false); }
  }, [visible]);

  const hasActiveFilter = monthFilter.trim().length > 0;

  const handleSort = (col: string) => {
    if (billSortCol === col) { setBillSortDir(d => d === 'asc' ? 'desc' : 'asc'); }
    else { setBillSortCol(col); setBillSortDir('asc'); }
  };

  const processed = (() => {
    let list = [...bills] as any[];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(b =>
        (b.name ?? '').toLowerCase().includes(q) ||
        (b.vendor_name ?? b.vendorName ?? '').toLowerCase().includes(q)
      );
    }
    if (monthFilter.trim()) list = list.filter(b => (b.next_due_date ?? b.nextDueDate ?? '').startsWith(monthFilter.trim()));
    if (billSortCol) {
      list.sort((a, b) => {
        if (billSortCol === 'amount') return billSortDir === 'asc' ? (a.amount ?? 0) - (b.amount ?? 0) : (b.amount ?? 0) - (a.amount ?? 0);
        let aVal = '', bVal = '';
        if (billSortCol === 'bill') { aVal = a.name ?? ''; bVal = b.name ?? ''; }
        else if (billSortCol === 'vendor') { aVal = a.vendor_name ?? a.vendorName ?? ''; bVal = b.vendor_name ?? b.vendorName ?? ''; }
        else if (billSortCol === 'frequency') { aVal = a.frequency ?? ''; bVal = b.frequency ?? ''; }
        else if (billSortCol === 'nextdue') { aVal = a.next_due_date ?? a.nextDueDate ?? ''; bVal = b.next_due_date ?? b.nextDueDate ?? ''; }
        return billSortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      });
    } else {
      list.sort((a, b) => {
        if (sortBy === 'name') return (a.name ?? '').localeCompare(b.name ?? '');
        if (sortBy === 'amount') return (b.amount ?? 0) - (a.amount ?? 0);
        if (sortBy === 'due_date') return (a.next_due_date ?? a.nextDueDate ?? '') < (b.next_due_date ?? b.nextDueDate ?? '') ? -1 : 1;
        return (b.created_at ?? '').localeCompare(a.created_at ?? '');
      });
    }
    return list;
  })();

  const total = processed.reduce((sum, b) => sum + (b.amount ?? 0), 0);

  return (
    <>
      <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{
            backgroundColor: Colors.card,
            borderRadius: 16,
            width: '98%',
            maxWidth: 960,
            maxHeight: '88%',
            overflow: 'hidden',
            shadowColor: '#000',
            shadowOpacity: 0.3,
            shadowRadius: 24,
            elevation: 12,
          }}>

            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, backgroundColor: Colors.headerBg, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 12 }}>
              <Ionicons name="calendar-outline" size={18} color={Colors.accentBlue} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textPrimary }}>All Recurring Bills</Text>
                <Text style={{ fontSize: 12, color: Colors.textMuted }}>{processed.length} bill{processed.length !== 1 ? 's' : ''}</Text>
              </View>
              {/* Search */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.background, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderColor: Colors.border, maxWidth: 180 }}>
                <Ionicons name="search-outline" size={14} color={Colors.textMuted} />
                <TextInput value={search} onChangeText={setSearch} placeholder="Search bills..." placeholderTextColor={Colors.textMuted} style={{ flex: 1, fontSize: 13, color: Colors.textPrimary }} />
                {search.length > 0 && (
                  <TouchableOpacity onPress={() => setSearch('')}>
                    <Ionicons name="close-circle" size={14} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
              <TouchableOpacity onPress={() => setShowFilterPanel(p => !p)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7, borderWidth: 1, borderColor: hasActiveFilter || showFilterPanel ? Colors.primary : Colors.border, backgroundColor: hasActiveFilter || showFilterPanel ? Colors.primaryLight : Colors.background }}>
                <Ionicons name="options-outline" size={13} color={hasActiveFilter || showFilterPanel ? Colors.primary : Colors.textSecondary} />
                <Text style={{ fontSize: 12, fontWeight: '600', color: hasActiveFilter || showFilterPanel ? Colors.primary : Colors.textSecondary }}>Filter</Text>
                {hasActiveFilter && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: Colors.primary }} />}
              </TouchableOpacity>
              {/* Add Bill button */}
              <TouchableOpacity onPress={() => setShowAddBill(true)} style={{ backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 7 }}>
                <Text style={{ fontSize: 12, color: 'white', fontWeight: '700' }}>+Add</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Inline Filter Panel */}
            {showFilterPanel && (
              <View style={{ paddingHorizontal: 16, paddingVertical: 10, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, width: 48 }}>SORT</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {SORT_OPTIONS.map(opt => (
                        <TouchableOpacity key={opt.value} onPress={() => { setSortBy(opt.value); setBillSortCol(null); }}
                          style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: sortBy === opt.value && !billSortCol ? Colors.primary : Colors.border, backgroundColor: sortBy === opt.value && !billSortCol ? Colors.primaryLight : Colors.card }}>
                          <Text style={{ fontSize: 11, color: sortBy === opt.value && !billSortCol ? Colors.primary : Colors.textSecondary, fontWeight: sortBy === opt.value && !billSortCol ? '600' : '400' }}>{opt.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, width: 48 }}>MONTH</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.card, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: Colors.border, maxWidth: 220 }}>
                    <TextInput value={monthFilter} onChangeText={setMonthFilter} placeholder="YYYY-MM (e.g. 2026-05)" placeholderTextColor={Colors.textMuted} style={{ fontSize: 12, color: Colors.textPrimary, minWidth: 160 }} />
                    {monthFilter.length > 0 && (
                      <TouchableOpacity onPress={() => setMonthFilter('')}>
                        <Ionicons name="close-circle" size={13} color={Colors.textMuted} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            )}

            {/* Column Headers */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 9, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 6 }}>
              <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
                {[
                  { label: 'BILL', flex: 1.1, key: 'bill' },
                  { label: 'VENDOR', flex: 1.0, key: 'vendor' },
                  { label: 'FREQUENCY', flex: 0.8, key: 'frequency' },
                  { label: 'NEXT DUE', flex: 1.0, key: 'nextdue' },
                  { label: 'LAST PAID', flex: 1.0, key: null },
                  { label: 'AMOUNT', flex: 0.8, key: 'amount' },
                  { label: 'NOTES', flex: 1.0, key: null },
                ].map(col => (
                  <TouchableOpacity
                    key={col.label}
                    style={{ flex: col.flex, flexDirection: 'row', alignItems: 'center', gap: 2 }}
                    onPress={() => col.key && handleSort(col.key)}
                    disabled={!col.key}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: billSortCol === col.key ? Colors.primary : Colors.textPrimary, letterSpacing: 0.3 }}>{col.label}</Text>
                    {col.key && billSortCol === col.key && (
                      <Ionicons name={billSortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={10} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ width: 44 }}><Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textPrimary, letterSpacing: 0.3 }}>PHOTO</Text></View>
              <View style={{ width: 32 }} />
            </View>

            {/* Scrollable rows */}
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator>
              {processed.length === 0 ? (
                <View style={{ paddingVertical: 48, alignItems: 'center', gap: 10 }}>
                  <Ionicons name="calendar-outline" size={40} color={Colors.border} />
                  <Text style={{ fontSize: 14, color: Colors.textMuted }}>No bills found</Text>
                  {(hasActiveFilter || search) && (
                    <TouchableOpacity onPress={() => { setMonthFilter(''); setSearch(''); }}>
                      <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '600' }}>Clear filters</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                processed.map((bill: any, index: number) => {
                  const nextDue = bill.next_due_date ?? bill.nextDueDate;
                  const lastPaid = bill.last_paid_date ?? bill.lastPaidDate;
                  const freq = bill.frequency ?? 'monthly';
                  const notes = bill.notes ?? '';
                  const billPhotoList = photosByBillId[bill.id] ?? [];
                  return (
                    <View
                      key={bill.id}
                      style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: Colors.border, backgroundColor: index % 2 === 0 ? Colors.card : Colors.background, gap: 6 }}
                    >
                      <TouchableOpacity
                        onPress={() => { setSelectedBill(bill); setShowDetail(true); }}
                        activeOpacity={0.7}
                        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}
                      >
                        <Text style={{ flex: 1.1, fontSize: 13, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{bill.name}</Text>
                        <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary }} numberOfLines={1}>{(bill.vendor_name ?? bill.vendorName) ?? '—'}</Text>
                        <Text style={{ flex: 0.8, fontSize: 12, color: Colors.textSecondary, textTransform: 'capitalize' }}>{freq}</Text>
                        <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary }}>
                          {nextDue ? new Date(nextDue).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                        </Text>
                        <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary }}>
                          {lastPaid ? new Date(lastPaid).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                        </Text>
                        <Text style={{ flex: 0.8, fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>${Number(bill.amount ?? 0).toFixed(2)}</Text>
                        <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary, paddingRight: 4 }} numberOfLines={1}>{notes || '—'}</Text>
                      </TouchableOpacity>
                      {/* Photo thumbnail */}
                      <View style={{ width: 44, alignItems: 'center', justifyContent: 'center' }}>
                        {billPhotoList.length > 0 ? (
                          <TouchableOpacity onPress={() => setPhotoViewer({ photos: billPhotoList, index: 0 })} style={{ position: 'relative' }}>
                            <Image source={{ uri: billPhotoList[0] }} style={{ width: 34, height: 34, borderRadius: 5, backgroundColor: Colors.border }} resizeMode="cover" />
                            {billPhotoList.length > 1 && (
                              <View style={{ position: 'absolute', bottom: -3, right: -3, backgroundColor: Colors.primary, borderRadius: 7, minWidth: 14, height: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                <Text style={{ fontSize: 8, color: Colors.white, fontWeight: '700' }}>+{billPhotoList.length - 1}</Text>
                              </View>
                            )}
                          </TouchableOpacity>
                        ) : (
                          <Ionicons name="camera-outline" size={13} color={Colors.border} />
                        )}
                      </View>
                      {/* Delete icon */}
                      <TouchableOpacity
                        onPress={() => setDeleteConfirm({
                          message: `Delete "${bill.name}"?`,
                          onConfirm: async () => {
                            setDeleteConfirm(null);
                            try { await deleteBill(bill.id); }
                            catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); }
                          },
                        })}
                        style={{ width: 32, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                      </TouchableOpacity>
                    </View>
                  );
                })
              )}
            </ScrollView>

            {/* Footer */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background }}>
              <Text style={{ fontSize: 13, color: Colors.textSecondary }}>{processed.length} bill{processed.length !== 1 ? 's' : ''}</Text>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primary }}>
                  Total Estimated Monthly: ${total.toFixed(2)}
                </Text>
              </View>
            </View>

          </View>
        </View>
      </Modal>

      <BillDetailModal visible={showDetail} bill={selectedBill} onClose={() => { setShowDetail(false); setSelectedBill(null); }} />
      <AddBillModal visible={showAddBill} onClose={() => setShowAddBill(false)} />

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
