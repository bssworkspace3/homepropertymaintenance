import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, Image, Alert, ActivityIndicator, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants';
import { useBillStore, useBillPhotosStore, usePropertyStore } from '../../stores';
import AddBillModal from './AddBillModal';
import PhotoViewerModal from './PhotoViewerModal';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import DatePickerModal from './DatePickerModal';

type Props = { visible: boolean; onClose: () => void };

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'due_date', label: 'Due Date' },
  { value: 'name', label: 'Name' },
  { value: 'amount', label: 'Amount ↓' },
];

function isoToDisplay(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[1]}/${parts[2]}/${parts[0]}`;
}

function displayToISO(display: string): string {
  const v = display.trim();
  if (!v) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const parts = v.split('/');
  if (parts.length === 3) {
    const [m, d, y] = parts;
    return `${y.padStart(4, '0')}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return v;
}

function formatDateInput(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

const badgeStyle = {
  backgroundColor: Colors.background,
  paddingVertical: 2 as const,
  paddingHorizontal: 8 as const,
  borderRadius: 6,
  borderWidth: 1,
  borderColor: Colors.border,
};
const badgeTextStyle = { fontSize: 11 as const, fontWeight: '500' as const, color: Colors.textSecondary };
const labelStyle = { fontSize: 13 as const, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 4 };
const inputStyle = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 as const, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 14 };
const dateRowStyle = { flexDirection: 'row' as const, alignItems: 'center' as const, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.background, marginBottom: 14, overflow: 'hidden' as const };
const calIconStyle = { paddingHorizontal: 10, paddingVertical: 10, borderRightWidth: 1, borderRightColor: Colors.border };
const dateInputStyle = { flex: 1, paddingHorizontal: 10, paddingVertical: 10, fontSize: 14 as const, color: Colors.textPrimary };

const STATUS_CONFIG: Record<string, { bg: string; color: string }> = {
  Paid: { bg: Colors.successBg, color: Colors.success },
  Late: { bg: Colors.warningBg, color: Colors.warning },
  Missed: { bg: Colors.dangerBg, color: Colors.danger },
};

export default function BillsViewAllModal({ visible, onClose }: Props) {
  const router = useRouter();
  const [sortBy, setSortBy] = useState('newest');
  const [monthFilter, setMonthFilter] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showAddBill, setShowAddBill] = useState(false);
  const [billSortCol, setBillSortCol] = useState<string | null>(null);
  const [billSortDir, setBillSortDir] = useState<'asc' | 'desc'>('asc');
  const [photoViewer, setPhotoViewer] = useState<{ photos: string[]; index: number } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ message: string; onConfirm: () => void } | null>(null);

  // Expandable rows
  const [expandedBillId, setExpandedBillId] = useState<string | null>(null);
  const [showAllPayments, setShowAllPayments] = useState<Record<string, boolean>>({});

  // Log payment modal
  const [logPaymentBillId, setLogPaymentBillId] = useState<string | null>(null);
  const [logDate, setLogDate] = useState('');
  const [logAmount, setLogAmount] = useState('');
  const [logStatus, setLogStatus] = useState<'Paid' | 'Late' | 'Missed'>('Paid');
  const [logNotes, setLogNotes] = useState('');
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError] = useState('');
  const [logDatePickerVisible, setLogDatePickerVisible] = useState(false);

  const {
    bills, deleteBill,
    paymentsByBillId, paymentsLoadingByBillId,
    propertyPayments,
    fetchPaymentsForBill, fetchAllPaymentsForProperty, addPayment,
  } = useBillStore();
  const { photosByBillId } = useBillPhotosStore();
  const { selectedPropertyId } = usePropertyStore();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  useEffect(() => {
    if (!visible) {
      setShowFilterPanel(false);
      setShowAddBill(false);
      setExpandedBillId(null);
      setShowAllPayments({});
      setLogPaymentBillId(null);
    } else if (selectedPropertyId) {
      fetchAllPaymentsForProperty(selectedPropertyId);
    }
  }, [visible, selectedPropertyId]);

  const hasActiveFilter = monthFilter.trim().length > 0;

  const handleSort = (col: string) => {
    if (billSortCol === col) { setBillSortDir(d => d === 'asc' ? 'desc' : 'asc'); }
    else { setBillSortCol(col); setBillSortDir('asc'); }
  };

  const processed = (() => {
    let list = [...bills] as any[];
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

  // Header badge computations
  const monthlyTotal = processed.reduce((sum, b) => {
    const freq = (b.frequency ?? 'monthly').toLowerCase();
    const factor = freq === 'yearly' ? 1 / 12 : freq === 'quarterly' ? 1 / 3 : freq === 'weekly' ? 52 / 12 : 1;
    return sum + (b.amount ?? 0) * factor;
  }, 0);

  const currentYear = new Date().getFullYear();
  const ytdTotal = propertyPayments
    .filter(p => {
      const d = (p as any).paid_date ?? p.paidDate;
      return d && new Date(d).getFullYear() === currentYear;
    })
    .reduce((sum, p) => sum + ((p as any).amount_paid ?? p.amountPaid ?? 0), 0);

  const allTimeTotal = propertyPayments.reduce((sum, p) => sum + ((p as any).amount_paid ?? p.amountPaid ?? 0), 0);

  const toggleExpand = (billId: string) => {
    if (expandedBillId === billId) {
      setExpandedBillId(null);
    } else {
      setExpandedBillId(billId);
      if (!paymentsLoadingByBillId[billId]) {
        fetchPaymentsForBill(billId);
      }
    }
  };

  const openLogPayment = (bill: any) => {
    setLogPaymentBillId(bill.id);
    setLogDate('');
    setLogAmount(String(bill.amount ?? ''));
    setLogStatus('Paid');
    setLogNotes('');
    setLogError('');
  };

  const handleSavePayment = async () => {
    if (!logPaymentBillId) return;
    if (!logDate.trim()) { setLogError('Date paid is required'); return; }
    const parsed = parseFloat(logAmount);
    if (!logAmount.trim() || isNaN(parsed)) { setLogError('Amount paid is required'); return; }
    const bill = bills.find(b => b.id === logPaymentBillId);
    if (!bill) return;
    setLogLoading(true);
    setLogError('');
    try {
      await addPayment({
        billId: logPaymentBillId,
        userId: '',
        propertyId: (bill as any).property_id ?? bill.propertyId,
        paidDate: displayToISO(logDate),
        amountPaid: parsed,
        status: logStatus,
        receiptPhotoUrl: undefined,
        notes: logNotes.trim() || undefined,
      });
      setLogPaymentBillId(null);
    } catch (err: any) {
      setLogError(err?.message ?? 'Failed to save payment');
    } finally {
      setLogLoading(false);
    }
  };

  const renderExpandedContent = (bill: any) => {
    const nextDue = bill.next_due_date ?? bill.nextDueDate;
    const lastPaid = bill.last_paid_date ?? bill.lastPaidDate;
    const freq = bill.frequency ?? 'monthly';
    const notes = bill.notes ?? '';
    const payMethod = bill.payment_method ?? bill.paymentMethod;
    const billPhotoList = photosByBillId[bill.id] ?? [];
    const payments = paymentsByBillId[bill.id] ?? [];
    const isLoading = paymentsLoadingByBillId[bill.id] ?? false;
    const showAll = showAllPayments[bill.id] ?? false;
    const displayPayments = showAll ? payments : payments.slice(0, 5);

    return (
      <View style={{ backgroundColor: Colors.background, borderTopWidth: 1, borderTopColor: Colors.border, padding: 16 }}>
        {/* Section 1 — Bill summary */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginBottom: 10 }}>
          {(bill.vendor_name ?? bill.vendorName) ? (
            <View style={{ minWidth: 110 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary, marginBottom: 2 }}>VENDOR</Text>
              <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{bill.vendor_name ?? bill.vendorName}</Text>
            </View>
          ) : null}
          <View style={{ minWidth: 80 }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary, marginBottom: 2 }}>FREQUENCY</Text>
            <Text style={{ fontSize: 13, color: Colors.textPrimary, textTransform: 'capitalize' }}>{freq}</Text>
          </View>
          <View style={{ minWidth: 80 }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary, marginBottom: 2 }}>AMOUNT</Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>${Number(bill.amount ?? 0).toFixed(2)}</Text>
          </View>
          {nextDue ? (
            <View style={{ minWidth: 100 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary, marginBottom: 2 }}>NEXT DUE</Text>
              <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{new Date(nextDue).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
            </View>
          ) : null}
          {lastPaid ? (
            <View style={{ minWidth: 100 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary, marginBottom: 2 }}>LAST PAID</Text>
              <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{new Date(lastPaid).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
            </View>
          ) : null}
          {payMethod ? (
            <View style={{ minWidth: 110 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary, marginBottom: 2 }}>PAYMENT METHOD</Text>
              <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{payMethod}</Text>
            </View>
          ) : null}
        </View>
        {notes ? <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 10 }}>{notes}</Text> : null}
        {billPhotoList.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {billPhotoList.map((uri: string, i: number) => (
                <TouchableOpacity key={i} onPress={() => setPhotoViewer({ photos: billPhotoList, index: i })}>
                  <Image source={{ uri }} style={{ width: 52, height: 52, borderRadius: 6, backgroundColor: Colors.border }} resizeMode="cover" />
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        )}

        {/* Divider */}
        <View style={{ height: 1, backgroundColor: Colors.border, marginBottom: 12 }} />

        {/* Section 2 — Payment history */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>Payment history</Text>
          {!isLoading && (
            <View style={{ backgroundColor: Colors.background, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, borderWidth: 1, borderColor: Colors.border }}>
              <Text style={{ fontSize: 11, color: Colors.textSecondary, fontWeight: '600' }}>{payments.length} payment{payments.length !== 1 ? 's' : ''}</Text>
            </View>
          )}
        </View>

        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 12 }} />
        ) : payments.length === 0 ? (
          <Text style={{ fontSize: 13, color: Colors.textSecondary, textAlign: 'center', paddingVertical: 10 }}>
            No payments logged yet — tap to record a payment.
          </Text>
        ) : (
          <View>
            {displayPayments.map((payment: any, i: number) => {
              const paidDate = payment.paid_date ?? payment.paidDate;
              const amountPaid = payment.amount_paid ?? payment.amountPaid ?? 0;
              const status = payment.status ?? 'Paid';
              const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.Paid;
              const receiptUri = payment.receipt_photo_url ?? payment.receiptPhotoUrl;
              return (
                <View key={payment.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: Colors.border, gap: 6 }}>
                  <Text style={{ flex: 1, fontSize: 12, color: Colors.textSecondary }}>
                    {paidDate ? new Date(paidDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                  </Text>
                  <Text style={{ width: 72, fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>${Number(amountPaid).toFixed(2)}</Text>
                  <View style={{ backgroundColor: config.bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: config.color }}>{status}</Text>
                  </View>
                  {receiptUri ? (
                    <TouchableOpacity onPress={() => setPhotoViewer({ photos: [receiptUri], index: 0 })}>
                      <Image source={{ uri: receiptUri }} style={{ width: 30, height: 30, borderRadius: 4, backgroundColor: Colors.border }} resizeMode="cover" />
                    </TouchableOpacity>
                  ) : <View style={{ width: 30 }} />}
                </View>
              );
            })}
            {payments.length > 5 && (
              <TouchableOpacity onPress={() => setShowAllPayments(prev => ({ ...prev, [bill.id]: !showAll }))} style={{ marginTop: 4, paddingVertical: 4 }}>
                <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>
                  {showAll ? 'Show less ←' : `Show all → (${payments.length - 5} more)`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <TouchableOpacity
          onPress={() => openLogPayment(bill)}
          style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: Colors.primary, backgroundColor: Colors.primaryLight }}
        >
          <Ionicons name="add" size={14} color={Colors.primary} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primary }}>+ Log payment</Text>
        </TouchableOpacity>

        {/* Open full detail link */}
        <TouchableOpacity
          onPress={() => { onClose(); router.push(`/bill/edit?id=${bill.id}` as any); }}
          style={{ marginTop: 10, alignItems: 'flex-end' }}
        >
          <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>Open full detail →</Text>
        </TouchableOpacity>
      </View>
    );
  };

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
            shadowColor: Colors.shadow,
            shadowOpacity: 0.3,
            shadowRadius: 24,
            elevation: 12,
          }}>

            {/* Header */}
            <View style={{ paddingHorizontal: 20, paddingVertical: 14, backgroundColor: Colors.headerBg, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                <Ionicons name="calendar-outline" size={18} color={Colors.accentBlue} />
                <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>All Recurring Bills</Text>
                <TouchableOpacity onPress={() => setShowFilterPanel(p => !p)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7, borderWidth: 1, borderColor: hasActiveFilter || showFilterPanel ? Colors.primary : Colors.border, backgroundColor: hasActiveFilter || showFilterPanel ? Colors.primaryLight : Colors.background }}>
                  <Ionicons name="options-outline" size={13} color={hasActiveFilter || showFilterPanel ? Colors.primary : Colors.textSecondary} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: hasActiveFilter || showFilterPanel ? Colors.primary : Colors.textSecondary }}>Filter</Text>
                  {hasActiveFilter && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: Colors.primary }} />}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowAddBill(true)} style={{ backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 7 }}>
                  <Text style={{ fontSize: 12, color: Colors.white, fontWeight: '700' }}>+Add</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onClose} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
              {/* Summary badges */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                <Text style={{ fontSize: 11, color: Colors.textMuted, alignSelf: 'center', marginRight: 2 }}>{processed.length} bill{processed.length !== 1 ? 's' : ''}</Text>
                <View style={badgeStyle}><Text style={badgeTextStyle}>Monthly: ${monthlyTotal.toFixed(2)}</Text></View>
                <View style={badgeStyle}><Text style={badgeTextStyle}>YTD: ${ytdTotal.toFixed(2)}</Text></View>
                <View style={badgeStyle}><Text style={badgeTextStyle}>All-time: ${allTimeTotal.toFixed(2)}</Text></View>
              </View>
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
                    {monthFilter.length > 0 && <TouchableOpacity onPress={() => setMonthFilter('')}><Ionicons name="close-circle" size={13} color={Colors.textMuted} /></TouchableOpacity>}
                  </View>
                </View>
              </View>
            )}

            {/* Column Headers — web only */}
            {!isMobile && (
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 9, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 6 }}>
                <View style={{ width: 24 }} />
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
            )}

            {/* Scrollable rows */}
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator>
              {processed.length === 0 ? (
                <View style={{ paddingVertical: 48, alignItems: 'center', gap: 10 }}>
                  <Ionicons name="calendar-outline" size={40} color={Colors.border} />
                  <Text style={{ fontSize: 14, color: Colors.textMuted }}>No bills found</Text>
                  {hasActiveFilter && (
                    <TouchableOpacity onPress={() => { setMonthFilter(''); }}>
                      <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '600' }}>Clear filters</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : isMobile ? (
                processed.map((bill: any, index: number) => {
                  const nextDue = bill.next_due_date ?? bill.nextDueDate;
                  const freq = bill.frequency ?? 'monthly';
                  const notes = bill.notes ?? '';
                  const isExpanded = expandedBillId === bill.id;
                  return (
                    <View key={bill.id}>
                      <TouchableOpacity
                        onPress={() => toggleExpand(bill.id)}
                        activeOpacity={0.7}
                        style={{ paddingHorizontal: 16, paddingVertical: 13, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: Colors.border, backgroundColor: isExpanded ? Colors.primaryLight : (index % 2 === 0 ? Colors.card : Colors.background) }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 4 }}>
                          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 8 }}>
                            <Ionicons name={isExpanded ? 'chevron-down' : 'chevron-forward'} size={14} color={Colors.textSecondary} />
                            <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1 }} numberOfLines={2}>{bill.name}</Text>
                          </View>
                          <View style={{ alignItems: 'flex-end', gap: 4 }}>
                            <Text style={{ fontSize: 15, fontWeight: '800', color: Colors.textPrimary }}>${Number(bill.amount ?? 0).toFixed(2)}</Text>
                            <TouchableOpacity
                              onPress={() => setDeleteConfirm({ message: `Delete "${bill.name}"?`, onConfirm: async () => { setDeleteConfirm(null); try { await deleteBill(bill.id); } catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); } } })}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                            </TouchableOpacity>
                          </View>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', paddingLeft: 22 }}>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary, textTransform: 'capitalize' }}>{freq}</Text>
                          {(bill.vendor_name ?? bill.vendorName) && (
                            <><Text style={{ fontSize: 12, color: Colors.textMuted }}>·</Text><Text style={{ fontSize: 12, color: Colors.textSecondary }} numberOfLines={1}>{bill.vendor_name ?? bill.vendorName}</Text></>
                          )}
                          {nextDue && (
                            <><Text style={{ fontSize: 12, color: Colors.textMuted }}>·</Text><Text style={{ fontSize: 12, color: Colors.textMuted }}>Due {new Date(nextDue).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text></>
                          )}
                        </View>
                        {notes ? <Text style={{ fontSize: 11, color: Colors.textMuted, marginTop: 4, paddingLeft: 22 }} numberOfLines={1}>{notes}</Text> : null}
                      </TouchableOpacity>
                      {isExpanded && renderExpandedContent(bill)}
                    </View>
                  );
                })
              ) : (
                processed.map((bill: any, index: number) => {
                  const nextDue = bill.next_due_date ?? bill.nextDueDate;
                  const lastPaid = bill.last_paid_date ?? bill.lastPaidDate;
                  const freq = bill.frequency ?? 'monthly';
                  const notes = bill.notes ?? '';
                  const billPhotoList = photosByBillId[bill.id] ?? [];
                  const isExpanded = expandedBillId === bill.id;
                  return (
                    <View key={bill.id}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: Colors.border, backgroundColor: isExpanded ? Colors.primaryLight : (index % 2 === 0 ? Colors.card : Colors.background), gap: 6 }}>
                        <TouchableOpacity onPress={() => toggleExpand(bill.id)} style={{ width: 24, alignItems: 'center' }}>
                          <Ionicons name={isExpanded ? 'chevron-down' : 'chevron-forward'} size={14} color={Colors.textSecondary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => toggleExpand(bill.id)}
                          activeOpacity={0.7}
                          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}
                        >
                          <Text style={{ flex: 1.1, fontSize: 13, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{bill.name}</Text>
                          <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary }} numberOfLines={1}>{(bill.vendor_name ?? bill.vendorName) ?? '—'}</Text>
                          <Text style={{ flex: 0.8, fontSize: 12, color: Colors.textSecondary, textTransform: 'capitalize' }}>{freq}</Text>
                          <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary }}>{nextDue ? new Date(nextDue).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</Text>
                          <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary }}>{lastPaid ? new Date(lastPaid).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</Text>
                          <Text style={{ flex: 0.8, fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>${Number(bill.amount ?? 0).toFixed(2)}</Text>
                          <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary, paddingRight: 4 }} numberOfLines={1}>{notes || '—'}</Text>
                        </TouchableOpacity>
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
                        <TouchableOpacity
                          onPress={() => setDeleteConfirm({ message: `Delete "${bill.name}"?`, onConfirm: async () => { setDeleteConfirm(null); try { await deleteBill(bill.id); } catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); } } })}
                          style={{ width: 32, alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                        </TouchableOpacity>
                      </View>
                      {isExpanded && renderExpandedContent(bill)}
                    </View>
                  );
                })
              )}
            </ScrollView>

          </View>
        </View>
      </Modal>

      {/* Log Payment Modal */}
      <Modal visible={logPaymentBillId !== null} animationType="fade" transparent onRequestClose={() => setLogPaymentBillId(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 480, maxHeight: '85%', overflow: 'hidden', shadowColor: Colors.shadow, shadowOpacity: 0.25, shadowRadius: 20, elevation: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.headerBg }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textPrimary }}>Log payment</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity onPress={handleSavePayment} disabled={logLoading} style={{ paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.primary, opacity: logLoading ? 0.7 : 1 }}>
                  <Text style={{ fontSize: 13, color: Colors.white, fontWeight: '700' }}>{logLoading ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setLogPaymentBillId(null)} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20 }}>
              {logError ? <Text style={{ color: Colors.danger, fontSize: 13, marginBottom: 12 }}>{logError}</Text> : null}
              <Text style={labelStyle}>Date paid *</Text>
              <View style={dateRowStyle}>
                <TouchableOpacity onPress={() => setLogDatePickerVisible(true)} style={calIconStyle}>
                  <Ionicons name="calendar-outline" size={15} color={Colors.textMuted} />
                </TouchableOpacity>
                <TextInput value={logDate} onChangeText={t => setLogDate(formatDateInput(t))} placeholder="MM/DD/YYYY" placeholderTextColor={Colors.textMuted} style={dateInputStyle} keyboardType="numeric" />
              </View>
              <Text style={labelStyle}>Amount paid ($) *</Text>
              <TextInput value={logAmount} onChangeText={setLogAmount} placeholder="0.00" placeholderTextColor={Colors.textMuted} style={inputStyle} keyboardType="decimal-pad" />
              <Text style={labelStyle}>Status</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {(['Paid', 'Late', 'Missed'] as const).map(s => (
                  <TouchableOpacity key={s} onPress={() => setLogStatus(s)}
                    style={{ flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: logStatus === s ? Colors.primary : Colors.border, backgroundColor: logStatus === s ? Colors.primaryLight : Colors.card, alignItems: 'center' }}>
                    <Text style={{ fontSize: 13, fontWeight: logStatus === s ? '700' : '400', color: logStatus === s ? Colors.primary : Colors.textSecondary }}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={labelStyle}>Notes (optional)</Text>
              <TextInput value={logNotes} onChangeText={setLogNotes} placeholder="Any notes about this payment..." placeholderTextColor={Colors.textMuted} style={[inputStyle, { minHeight: 60, textAlignVertical: 'top' }]} multiline />
            </ScrollView>
          </View>
        </View>
      </Modal>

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

      <DatePickerModal
        visible={logDatePickerVisible}
        value={displayToISO(logDate)}
        onSelect={(iso) => { setLogDate(isoToDisplay(iso)); setLogDatePickerVisible(false); }}
        onClose={() => setLogDatePickerVisible(false)}
      />
    </>
  );
}
