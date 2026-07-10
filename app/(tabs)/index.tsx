import { useEffect, useState, useRef } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, TextInput, useWindowDimensions, Linking, Platform, Modal, Image, Alert, PanResponder } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { seedDemoData } from '../../lib/seed';
import { backfillDefaultCategories, backfillDefaultSubcategories } from '../../lib/propertySetup';
import { usePropertyStore, useBillStore, useRepairStore, useReminderStore, useCategoryStore, useTaskStore, useVendorStore, useBillPhotosStore, useRepairPhotosStore, useAssetStore } from '../../stores';
import { useNotesStore, type Note } from '../../stores/notesStore';
import { CategoryCard } from '../../components';
import AssetLifecycleTracker from '../../components/assets/AssetLifecycleTracker';
import ConfirmDeleteModal from '../../components/finance/ConfirmDeleteModal';
import PhotoViewerModal from '../../components/finance/PhotoViewerModal';
import DatePickerModal from '../../components/finance/DatePickerModal';
import { Colors } from '../../constants';
import { Ionicons } from '@expo/vector-icons';
import TwoColumnLayout from '../../components/layouts/TwoColumnLayout';
import CardRow from '../../components/CardRow';
import BillExpanded from '../../components/expanded/BillExpanded';
import RepairExpanded from '../../components/expanded/RepairExpanded';

type BillFilterState = { monthFilter: string | null; sortBy: string };
type RepairFilterState = { categoryFilter: string | null; sortBy: string };

const BILL_SORT_OPTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'due_date', label: 'Due Date' },
  { value: 'amount', label: 'Amount ↓' },
  { value: 'name', label: 'Name' },
];
const REPAIR_SORT_OPTS = [
  { value: 'date', label: 'Date' },
  { value: 'cost', label: 'Cost ↓' },
  { value: 'title', label: 'Title' },
];
function buildBillMonths() {
  const now = new Date();
  return Array.from({ length: 8 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 1 + i, 1);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    };
  });
}
const BILL_MONTHS = buildBillMonths();

const NOTE_COLORS = [
  { border: Colors.warning, bg: Colors.warningBg, label: Colors.warningDark },
  { border: Colors.successGreen, bg: Colors.noteGreenBg, label: Colors.successGreenDark },
  { border: Colors.accent, bg: Colors.accentBlueBg2, label: Colors.accentBlueDark },
  { border: Colors.notePurple, bg: Colors.accentPurpleBg, label: Colors.notePurpleDark },
  { border: Colors.notePink, bg: Colors.notePinkBg, label: Colors.notePinkDark },
  { border: Colors.noteCyan, bg: Colors.noteCyanBg, label: Colors.noteCyanDark },
];
const NOTE_CAT_MAP: Record<string, number> = {
  hvac: 0, lawn: 1, 'lawn / garden': 1, garden: 1,
  plumbing: 2, electrical: 3, general: 4, security: 5,
};
function getNoteColors(category: string, fallback: number) {
  const key = category.toLowerCase().trim();
  const mapped = NOTE_CAT_MAP[key];
  return NOTE_COLORS[mapped !== undefined ? mapped : fallback % NOTE_COLORS.length];
}
function fmtNoteDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
}

const PREFERRED_ORDER = [
  'appliances', 'hvac', 'plumbing', 'electrical', 'lawn / garden', 'pool / spa', 'interior / exterior', 'exterior / interior',
  'periodic inspection', 'pest control', 'security / camera', 'security', 'garage', 'cleaning', 'miscellaneous',
];

export default function HomeScreen() {
const [seeding, setSeeding] = useState(true);
  const router = useRouter();
  const [billFilters, setBillFilters] = useState<BillFilterState>({ monthFilter: null, sortBy: 'newest' });
  const [showBillFilter, setShowBillFilter] = useState(false);
  const [repairFilters, setRepairFilters] = useState<RepairFilterState>({ categoryFilter: null, sortBy: 'date' });
  const [showRepairFilter, setShowRepairFilter] = useState(false);
  const [selectedBarMonth, setSelectedBarMonth] = useState<number | null>(null);
  const [showChartModal, setShowChartModal] = useState(false);
  const [billSortCol, setBillSortCol] = useState<string | null>(null);
  const [billSortDir, setBillSortDir] = useState<'asc' | 'desc'>('asc');
  const [repairSortCol, setRepairSortCol] = useState<string | null>(null);
  const [repairSortDir, setRepairSortDir] = useState<'asc' | 'desc'>('asc');

  const [repairTypeFilter, setRepairTypeFilter] = useState<'all' | 'repair' | 'service' | 'improvement'>('all');
  const [photoViewerState, setPhotoViewerState] = useState<{ photos: string[]; index: number } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ message: string; onConfirm: () => void } | null>(null);
  const [expandedBillId, setExpandedBillId] = useState<string | null>(null);
  const [expandedRepairId, setExpandedRepairId] = useState<string | null>(null);
  const [showAllPaymentsByBill, setShowAllPaymentsByBill] = useState<Record<string, boolean>>({});
  const [logPaymentBillId, setLogPaymentBillId] = useState<string | null>(null);
  const [logDate, setLogDate] = useState('');
  const [logAmount, setLogAmount] = useState('');
  const [logStatus, setLogStatus] = useState<'Paid' | 'Late' | 'Missed'>('Paid');
  const [logNotes, setLogNotes] = useState('');
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError] = useState('');
  const [logDatePickerVisible, setLogDatePickerVisible] = useState(false);
  const catScrollRef = useRef<any>(null);
  const [catScrollX, setCatScrollX] = useState(0);
  const [catGridWidth, setCatGridWidth] = useState(0);
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const [catOrderIds, setCatOrderIds] = useState<string[]>([]);
  const [dragActiveCatId, setDragActiveCatId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [catScrollEnabled, setCatScrollEnabled] = useState(true);
  const dragIdRef = useRef<string | null>(null);
  const dropTargetIdRef = useRef<string | null>(null);
  const cardRefsMap = useRef<Map<string, any>>(new Map());
  const cardRectsMap = useRef<Map<string, { x: number; y: number; w: number; h: number }>>(new Map());
  const selectedPropertyIdRef = useRef<string | null>(null);

  const carouselPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_e, gs) => !!dragIdRef.current && (Math.abs(gs.dx) > 3 || Math.abs(gs.dy) > 3),
      onMoveShouldSetPanResponderCapture: (_e, gs) => !!dragIdRef.current && (Math.abs(gs.dx) > 3 || Math.abs(gs.dy) > 3),
      onPanResponderMove: (e) => {
        if (!dragIdRef.current) return;
        const { pageX, pageY } = e.nativeEvent;
        setDragPos({ x: pageX, y: pageY });
        let bestId: string | null = null;
        let bestDist = Infinity;
        cardRectsMap.current.forEach((rect, id) => {
          if (id === dragIdRef.current) return;
          const cx = rect.x + rect.w / 2;
          const cy = rect.y + rect.h / 2;
          const dist = Math.sqrt((pageX - cx) ** 2 + (pageY - cy) ** 2);
          if (dist < bestDist) { bestDist = dist; bestId = id; }
        });
        dropTargetIdRef.current = bestId;
        setDropTargetId(bestId);
      },
      onPanResponderRelease: () => {
        const fromId = dragIdRef.current;
        const toId = dropTargetIdRef.current;
        if (fromId && toId && fromId !== toId) {
          setCatOrderIds(prev => {
            const newOrder = [...prev];
            const fromIdx = newOrder.indexOf(fromId);
            const toIdx = newOrder.indexOf(toId);
            if (fromIdx !== -1 && toIdx !== -1) {
              newOrder.splice(fromIdx, 1);
              newOrder.splice(toIdx, 0, fromId);
              const pid = selectedPropertyIdRef.current;
              if (pid) AsyncStorage.setItem(`cat_order_${pid}`, JSON.stringify(newOrder)).catch(() => {});
              return newOrder;
            }
            return prev;
          });
        }
        dragIdRef.current = null;
        dropTargetIdRef.current = null;
        setDragActiveCatId(null);
        setDropTargetId(null);
        setCatScrollEnabled(true);
      },
      onPanResponderTerminate: () => {
        dragIdRef.current = null;
        dropTargetIdRef.current = null;
        setDragActiveCatId(null);
        setDropTargetId(null);
        setCatScrollEnabled(true);
      },
    })
  ).current;

  const [showAddNote, setShowAddNote] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteCategory, setNewNoteCategory] = useState('General');
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editNoteContent, setEditNoteContent] = useState('');
  const [editNoteCategory, setEditNoteCategory] = useState('');

  const { fetchProperties, loadSelectedFromStorage, properties, selectedPropertyId, selectProperty } = usePropertyStore();
  const { bills, fetchBills, deleteBill, fetchPaymentsForBill, paymentsByBillId, paymentsLoadingByBillId, addPayment, fetchAllPaymentsForProperty, propertyPayments } = useBillStore();
  const { repairs, fetchRepairs, allTimeTotal, fetchAllTimeTotal, deleteRepair } = useRepairStore();
  const { fetchReminders } = useReminderStore();
  const { fetchAssets } = useAssetStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { tasks, fetchTasks } = useTaskStore();
  const { vendors, fetchVendors } = useVendorStore();
  const { photosByBillId } = useBillPhotosStore();
  const { photosByRepairId } = useRepairPhotosStore();
  const { notes, addNote, updateNote, togglePin, deleteNote } = useNotesStore();

  const propertyNotes = notes.filter((n) => n.propertyId === (selectedPropertyId ?? ''));

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id) { setSeeding(false); return; }
      await seedDemoData(session.user.id);
      await fetchProperties();
      await loadSelectedFromStorage();
      setSeeding(false);
    }
    init();
  }, []);

  useEffect(() => {
    if (!seeding && properties.length > 0 && !selectedPropertyId) selectProperty(properties[0].id);
  }, [seeding, properties]);

  useEffect(() => {
    selectedPropertyIdRef.current = selectedPropertyId ?? null;
    if (selectedPropertyId) {
      setCatOrderIds([]);
      fetchBills(selectedPropertyId);
      fetchAllPaymentsForProperty(selectedPropertyId);
      fetchRepairs(selectedPropertyId);
      fetchAllTimeTotal(selectedPropertyId);
      fetchReminders(selectedPropertyId);
      fetchCategories(selectedPropertyId);
      fetchTasks(selectedPropertyId);
      fetchVendors(selectedPropertyId);
      fetchAssets(selectedPropertyId);
      (async () => {
        const added = await backfillDefaultCategories(selectedPropertyId);
        if (added) fetchCategories(selectedPropertyId);
        await backfillDefaultSubcategories(selectedPropertyId);
      })();
    }
  }, [selectedPropertyId]);

  useEffect(() => {
    if (categories.length === 0) return;
    const load = async () => {
      let saved: string[] | null = null;
      try {
        const pid = selectedPropertyIdRef.current;
        if (pid) { const v = await AsyncStorage.getItem(`cat_order_${pid}`); if (v) saved = JSON.parse(v); }
      } catch {}
      const allIds = categories.map(c => c.id);
      const sortById = (ids: string[]) => [...ids].sort((a, b) => {
        const ai = PREFERRED_ORDER.indexOf((categories.find(c => c.id === a)?.name ?? '').toLowerCase());
        const bi = PREFERRED_ORDER.indexOf((categories.find(c => c.id === b)?.name ?? '').toLowerCase());
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      });
      if (saved) {
        const filtered = saved.filter(id => allIds.includes(id));
        const missing = sortById(allIds.filter(id => !filtered.includes(id)));
        setCatOrderIds([...filtered, ...missing]);
      } else {
        setCatOrderIds(sortById(allIds));
      }
    };
    load();
  }, [categories]);

  const totalMonthlyBills = bills.reduce((sum, b) => sum + (b.amount ?? 0), 0);
  const billsMonthlyAdjusted = bills.reduce((sum, b) => {
    const freq = ((b as any).frequency ?? 'monthly').toLowerCase();
    const factor = freq === 'yearly' ? 1 / 12 : freq === 'quarterly' ? 1 / 3 : freq === 'weekly' ? 52 / 12 : 1;
    return sum + (b.amount ?? 0) * factor;
  }, 0);
  const billsYtdTotal = propertyPayments.filter(p => {
    const d = (p as any).paid_date ?? p.paidDate;
    return d && new Date(d).getFullYear() === new Date().getFullYear();
  }).reduce((sum, p) => sum + ((p as any).amount_paid ?? p.amountPaid ?? 0), 0);
  const billsAllTimeTotal = propertyPayments.reduce((sum, p) => sum + ((p as any).amount_paid ?? p.amountPaid ?? 0), 0);
  const BILL_STATUS_CONFIG: Record<string, { bg: string; color: string }> = {
    Paid: { bg: Colors.successBg, color: Colors.success },
    Late: { bg: Colors.warningBg, color: Colors.warning },
    Missed: { bg: Colors.dangerBg, color: Colors.danger },
  };
  const handleSaveLogPayment = async () => {
    if (!logPaymentBillId) return;
    if (!logDate.trim()) { setLogError('Date paid is required'); return; }
    const parsed = parseFloat(logAmount);
    if (!logAmount.trim() || isNaN(parsed)) { setLogError('Amount paid is required'); return; }
    const bill = bills.find(b => b.id === logPaymentBillId);
    if (!bill || !selectedPropertyId) return;
    setLogLoading(true);
    setLogError('');
    try {
      await addPayment({
        billId: logPaymentBillId,
        userId: '',
        propertyId: (bill as any).property_id ?? bill.propertyId ?? selectedPropertyId,
        paidDate: logDate,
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

  const CHART_MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();

  const repairTypeTotal = repairs.filter(r => { const rt = (r as any).repair_type; return !rt || rt === 'repair'; }).reduce((s, r) => s + (r.cost ?? 0), 0);
  const serviceTypeTotal = repairs.filter(r => (r as any).repair_type === 'service').reduce((s, r) => s + (r.cost ?? 0), 0);
  const improvementTypeTotal = repairs.filter(r => (r as any).repair_type === 'improvement').reduce((s, r) => s + (r.cost ?? 0), 0);
  const ytdRepairType = repairs.filter(r => { const d = r.date ? new Date(r.date) : null; const rt = (r as any).repair_type; return d?.getFullYear() === currentYear && (!rt || rt === 'repair'); }).reduce((s, r) => s + (r.cost ?? 0), 0);
  const ytdServiceType = repairs.filter(r => { const d = r.date ? new Date(r.date) : null; return d?.getFullYear() === currentYear && (r as any).repair_type === 'service'; }).reduce((s, r) => s + (r.cost ?? 0), 0);
  const ytdImprovementType = repairs.filter(r => { const d = r.date ? new Date(r.date) : null; return d?.getFullYear() === currentYear && (r as any).repair_type === 'improvement'; }).reduce((s, r) => s + (r.cost ?? 0), 0);
  const ytdGrandTotal = totalMonthlyBills + ytdRepairType + ytdServiceType + ytdImprovementType;
  const monthlyChartData = CHART_MONTHS.map((_, i) => {
    const mRepairs = repairs.filter(r => { const d = r.date ? new Date(r.date) : null; return d && d.getFullYear() === currentYear && d.getMonth() === i; });
    const repairTotal = mRepairs.reduce((s, r) => s + (r.cost ?? 0), 0);
    const byCategory = mRepairs.reduce((acc: Record<string, number>, r) => {
      const catName = categories.find(c => c.id === ((r as any).category_id ?? r.categoryId))?.name ?? 'General';
      acc[catName] = (acc[catName] ?? 0) + (r.cost ?? 0);
      return acc;
    }, {});
    return { repairs: repairTotal, bills: totalMonthlyBills, total: repairTotal + totalMonthlyBills, byCategory };
  });

  const currentMonthTotal = monthlyChartData[currentMonth].total;
  const ytdChartTotal = monthlyChartData.slice(0, currentMonth + 1).reduce((s, d) => s + d.total, 0);
  const avgMonthly = Math.round(ytdChartTotal / Math.max(currentMonth + 1, 1));
  const peakMonthIdx = monthlyChartData.reduce((maxIdx, d, i, arr) => d.total > arr[maxIdx].total ? i : maxIdx, 0);
  const peakMonthName = CHART_MONTHS[peakMonthIdx];
  const peakMonthValue = monthlyChartData[peakMonthIdx].total;

  const orderedCategories = catOrderIds.length > 0
    ? catOrderIds.map(id => categories.find(c => c.id === id)).filter((c): c is typeof categories[0] => !!c)
    : [...categories].sort((a, b) => {
        const ai = PREFERRED_ORDER.indexOf(a.name.toLowerCase());
        const bi = PREFERRED_ORDER.indexOf(b.name.toLowerCase());
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      });

  const filteredBills = (() => {
    let list = [...bills] as any[];
    if (billFilters.monthFilter) list = list.filter(b => (b.next_due_date ?? b.nextDueDate ?? '').startsWith(billFilters.monthFilter!));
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
        if (billFilters.sortBy === 'name') return (a.name ?? '').localeCompare(b.name ?? '');
        if (billFilters.sortBy === 'amount') return (b.amount ?? 0) - (a.amount ?? 0);
        if (billFilters.sortBy === 'due_date') return (a.next_due_date ?? a.nextDueDate ?? '') < (b.next_due_date ?? b.nextDueDate ?? '') ? -1 : 1;
        return (b.created_at ?? '').localeCompare(a.created_at ?? '');
      });
    }
    return list;
  })();

  const allFilteredRepairs = (() => {
    let list = [...repairs] as any[];
    if (repairFilters.categoryFilter) list = list.filter(r => ((r as any).category_id ?? r.categoryId) === repairFilters.categoryFilter);
    return list;
  })();

  const filteredRepairs = (() => {
    let list = [...allFilteredRepairs];
    if (repairTypeFilter !== 'all') {
      list = list.filter(r => {
        const rt = (r as any).repair_type;
        if (repairTypeFilter === 'repair') return !rt || rt === 'repair';
        return rt === repairTypeFilter;
      });
    }
    if (repairSortCol) {
      list.sort((a, b) => {
        if (repairSortCol === 'amount') return repairSortDir === 'asc' ? (a.cost ?? 0) - (b.cost ?? 0) : (b.cost ?? 0) - (a.cost ?? 0);
        let aVal = '', bVal = '';
        if (repairSortCol === 'repair') { aVal = a.title ?? ''; bVal = b.title ?? ''; }
        else if (repairSortCol === 'category') { aVal = categories.find((c: any) => c.id === (a.category_id ?? a.categoryId))?.name ?? ''; bVal = categories.find((c: any) => c.id === (b.category_id ?? b.categoryId))?.name ?? ''; }
        else if (repairSortCol === 'date') { aVal = a.date ?? ''; bVal = b.date ?? ''; }
        else if (repairSortCol === 'vendor') { aVal = a.vendor_name ?? a.vendorName ?? ''; bVal = b.vendor_name ?? b.vendorName ?? ''; }
        else if (repairSortCol === 'status') { aVal = a.status ?? ''; bVal = b.status ?? ''; }
        return repairSortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      });
    } else {
      list.sort((a, b) => {
        if (repairFilters.sortBy === 'cost') return (b.cost ?? 0) - (a.cost ?? 0);
        if (repairFilters.sortBy === 'title') return (a.title ?? '').localeCompare(b.title ?? '');
        return (b.date ?? '') < (a.date ?? '') ? -1 : 1;
      });
    }
    return list;
  })();

  const handleBillSort = (col: string) => {
    if (billSortCol === col) setBillSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setBillSortCol(col); setBillSortDir('asc'); }
  };
  const handleRepairSort = (col: string) => {
    if (repairSortCol === col) setRepairSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setRepairSortCol(col); setRepairSortDir('asc'); }
  };

  const filteredBillsTotal = filteredBills.reduce((sum, b) => sum + ((b as any).amount ?? 0), 0);
  const filteredRepairsTotal = filteredRepairs.reduce((sum, r) => sum + ((r as any).cost ?? 0), 0);

  const handleAddNote = () => {
    if (!newNoteContent.trim() || !newNoteCategory.trim()) return;
    addNote(selectedPropertyId ?? '', newNoteContent.trim(), newNoteCategory.trim());
    setNewNoteContent('');
    setNewNoteCategory('General');
    setShowAddNote(false);
  };

  const handleEditNote = () => {
    if (!editingNote || !editNoteContent.trim()) return;
    updateNote(editingNote.id, { content: editNoteContent.trim(), category: editNoteCategory.trim() });
    setEditingNote(null);
  };


  if (seeding) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={{ marginTop: 12, color: Colors.textSecondary }}>Setting up your home...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <TwoColumnLayout
        leftContent={<>

          {/* KPI + Chart Row */}
          <View style={{ flexDirection: isMobile ? 'column' : 'row', gap: 12, marginBottom: 14 }}>

            {/* KPI panel */}
            <View style={{
              flex: isMobile ? undefined : 3,
              backgroundColor: Colors.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: Colors.border,
              paddingHorizontal: 16,
              paddingVertical: 12,
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              gap: isMobile ? 10 : 12,
            }}>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minWidth: isMobile ? undefined : 100 }}>
                <View>
                  <Text style={{ fontSize: 9, color: Colors.textMuted, fontWeight: '800', letterSpacing: 0.8, marginBottom: 2 }}>YTD TOTAL</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 1 }}>
                    <Text style={{ fontSize: isMobile ? 26 : 28, fontWeight: '900', color: Colors.primary, letterSpacing: -1.5, lineHeight: isMobile ? 30 : 32 }}>
                      ${Math.floor(ytdGrandTotal).toLocaleString()}
                    </Text>
                    <Text style={{ fontSize: isMobile ? 12 : 13, fontWeight: '700', color: Colors.primary }}>
                      .{String((ytdGrandTotal % 1).toFixed(2)).slice(2)}
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 9, color: Colors.textMuted, fontWeight: '700', letterSpacing: 0.5, marginBottom: 2 }}>ALL TIME</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 1 }}>
                    <Text style={{ fontSize: isMobile ? 16 : 18, fontWeight: '800', color: Colors.textSecondary, letterSpacing: -0.5 }}>
                      ${Math.floor(allTimeTotal + totalMonthlyBills).toLocaleString()}
                    </Text>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary }}>.00</Text>
                  </View>
                </View>
              </View>

              <View style={isMobile
                ? { height: 1, backgroundColor: Colors.border }
                : { width: 1, alignSelf: 'stretch', backgroundColor: Colors.border, marginVertical: 2 }
              } />

              <View style={{ flexDirection: 'row', flexWrap: isMobile ? 'wrap' : 'nowrap', gap: isMobile ? 8 : 12, flex: isMobile ? undefined : 1 }}>
                {([
                  { label: 'RECURRING', ytd: totalMonthlyBills,  allTime: totalMonthlyBills,   color: Colors.accentBlue2,    bg: Colors.accentBlueBg2,   iconBg: Colors.accentBlueBg,  icon: 'card-outline'        },
                  { label: 'SERVICE',   ytd: ytdServiceType,      allTime: serviceTypeTotal,     color: Colors.accentService,  bg: Colors.accentServiceBg, iconBg: Colors.accentBlueBg2, icon: 'construct-outline'   },
                  { label: 'REPAIRS',   ytd: ytdRepairType,       allTime: repairTypeTotal,      color: Colors.accentRepair,   bg: Colors.accentOrangeBg,  iconBg: Colors.warningLight,  icon: 'build-outline'       },
                  { label: 'IMPROVE',  ytd: ytdImprovementType,  allTime: improvementTypeTotal, color: Colors.accentPurple2,  bg: Colors.accentPurpleBg,  iconBg: Colors.accentPurpleBg2, icon: 'trending-up-outline' },
                ] as const).map(kpi => (
                  <View key={kpi.label} style={{
                    flex: isMobile ? undefined : 1,
                    width: isMobile ? '48%' : undefined,
                    backgroundColor: kpi.bg,
                    borderRadius: 10,
                    padding: 10,
                    minWidth: isMobile ? undefined : 100,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                      <View style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: kpi.iconBg, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name={kpi.icon as any} size={12} color={kpi.color} />
                      </View>
                      <Text style={{ fontSize: 10, fontWeight: '800', color: kpi.color, letterSpacing: 0.4 }}>{kpi.label}</Text>
                    </View>
                    <Text style={{ fontSize: isMobile ? 17 : 19, fontWeight: '900', color: Colors.textPrimary, letterSpacing: -0.5, lineHeight: isMobile ? 21 : 23, marginBottom: 6 }}>
                      ${kpi.ytd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text style={{ fontSize: 8, color: Colors.textMuted, fontWeight: '800', letterSpacing: 0.4, marginBottom: 1 }}>ALL TIME</Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.textSecondary }}>
                      ${kpi.allTime.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Chart card */}
            <TouchableOpacity style={{ flex: isMobile ? undefined : 2, backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 12 }} onPress={() => setShowChartModal(true)} activeOpacity={0.9}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 9, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1 }}>MONTHLY SPENDING</Text>
                  <Text style={{ fontSize: 9, color: Colors.textSecondary, marginTop: 2, fontWeight: '600' }} numberOfLines={1}>
                    {CHART_MONTHS[currentMonth]} ${currentMonthTotal.toLocaleString()} · avg ${avgMonthly.toLocaleString()}/mo · peak {peakMonthName} ${peakMonthValue.toLocaleString()}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                  <Text style={{ fontSize: 15, fontWeight: '900', color: Colors.textPrimary }}>${ytdChartTotal.toLocaleString()}</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 1, height: 34 }}>
                {CHART_MONTHS.map((m, i) => {
                  const maxV = Math.max(...monthlyChartData.map(d => d.total), 100);
                  const hp = Math.max((monthlyChartData[i].total / maxV) * 34, 2);
                  return (
                    <View key={m} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: 34 }}>
                      <View style={{ width: '82%', height: hp, backgroundColor: i === currentMonth ? Colors.primary : i < currentMonth ? Colors.successLight : Colors.border, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
                    </View>
                  );
                })}
              </View>
              <View style={{ flexDirection: 'row', gap: 1, marginTop: 2 }}>
                {CHART_MONTHS.map((m, i) => (
                  <View key={m} style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={{ fontSize: 5.5, color: i === currentMonth ? Colors.primary : Colors.textMuted, fontWeight: i === currentMonth ? '700' : '500' }}>{m.slice(0, 1)}</Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          </View>

          {/* Maintenance Categories */}
          <View style={{ marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }}>Maintenance Categories</Text>
              <TouchableOpacity
                onPress={() => router.push('/category/add')}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary }}>
                <Ionicons name="add" size={14} color="white" />
                <Text style={{ fontSize: 12, color: 'white', fontWeight: '600' }}>+ Add</Text>
              </TouchableOpacity>
            </View>
            {(() => {
              const CARD_GAP = 8;
              const effectiveWidth = catGridWidth > 0 ? catGridWidth : (isMobile ? width - 32 : Math.max(200, width - (width >= 1024 ? 300 : 260) - 25));
              const numCols = isMobile ? 3 : effectiveWidth >= 900 ? 6 : effectiveWidth >= 680 ? 5 : effectiveWidth >= 450 ? 4 : 3;
              const catCardWidth = Math.max(100, Math.floor((effectiveWidth - (numCols - 1) * CARD_GAP) / numCols));
              const BUTTON_COLORS = [Colors.accentBlue2, Colors.teal, Colors.accentPurple2];

              const renderCard = (category: typeof categories[0], flatIdx: number) => {
                const isDragging = dragActiveCatId === category.id;
                const isDropTarget = dropTargetId === category.id;
                const categoryTasks = tasks.filter(t => t.categoryId === category.id);
                const totalSpend = repairs
                  .filter(r => ((r as any).category_id ?? r.categoryId) === category.id)
                  .reduce((sum, r) => sum + (r.cost ?? 0), 0);
                return (
                  <View
                    key={category.id}
                    ref={(ref: any) => cardRefsMap.current.set(category.id, ref)}
                    style={{ width: catCardWidth, opacity: isDragging ? 0.25 : 1 }}
                  >
                    <CategoryCard
                      category={category}
                      tasks={categoryTasks}
                      totalSpend={totalSpend}
                      buttonColor={BUTTON_COLORS[flatIdx % 3]}
                      compact
                      onViewPress={() => { if (!dragIdRef.current) { router.push(`/appliances?categoryId=${category.id}`); } }}
                      onLongPress={() => {
                        orderedCategories.forEach(c => {
                          cardRefsMap.current.get(c.id)?.measure((_x: number, _y: number, w: number, h: number, px: number, py: number) => {
                            cardRectsMap.current.set(c.id, { x: px, y: py, w, h });
                          });
                        });
                        dragIdRef.current = category.id;
                        dropTargetIdRef.current = null;
                        setDragActiveCatId(category.id);
                        setDropTargetId(null);
                        setCatScrollEnabled(false);
                      }}
                    />
                    {isDropTarget && (
                      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 12, borderWidth: 2.5, borderColor: Colors.primary }} />
                    )}
                  </View>
                );
              };

              return (
                <View
                  {...carouselPanResponder.panHandlers}
                  onLayout={(e) => setCatGridWidth(e.nativeEvent.layout.width)}
                >
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: CARD_GAP, paddingVertical: 2 }}>
                    {orderedCategories.map((cat, i) => renderCard(cat, i))}
                  </View>
                </View>
              );
            })()}
          </View>

          {/* Bills + Repairs + Assets */}
          <View style={{ gap: 14 }}>

            {/* Recurring Bills */}
            <View style={{ backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
              {/* Section header */}
              <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8, backgroundColor: Colors.card }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <Ionicons name="calendar-outline" size={17} color={Colors.accentBlue} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>💸 Recurring Bills</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
                    {[
                      `$${billsMonthlyAdjusted.toFixed(0)}/mo`,
                      `$${billsYtdTotal.toFixed(0)} YTD`,
                      `$${billsAllTimeTotal.toFixed(0)} all-time`,
                    ].map(label => (
                      <View key={label} style={{ backgroundColor: Colors.background, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: Colors.border }}>
                        <Text style={{ fontSize: 11, fontWeight: '500', color: Colors.textSecondary }}>{label}</Text>
                      </View>
                    ))}
                  </View>
                  <View style={{ flex: 1 }} />
                  <TouchableOpacity onPress={() => router.push('/bill/add')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 7 }}>
                    <Ionicons name="add" size={14} color={Colors.white} />
                    <Text style={{ fontSize: 12, color: Colors.white, fontWeight: '700' }}>+ Add</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <TouchableOpacity onPress={() => setShowBillFilter(p => !p)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7, borderWidth: 1, borderColor: billFilters.monthFilter ? Colors.primary : Colors.border, backgroundColor: billFilters.monthFilter ? Colors.primaryLight : Colors.background }}>
                    <Ionicons name="filter-outline" size={12} color={billFilters.monthFilter ? Colors.primary : Colors.textSecondary} />
                    {!isMobile && <Text style={{ fontSize: 11, fontWeight: '600', color: billFilters.monthFilter ? Colors.primary : Colors.textSecondary }}>Filter</Text>}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Filter panel */}
              {showBillFilter && (
                <View style={{ paddingHorizontal: 14, paddingVertical: 10, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, width: 44 }}>SORT</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {BILL_SORT_OPTS.map(opt => (
                          <TouchableOpacity key={opt.value} onPress={() => setBillFilters(f => ({ ...f, sortBy: opt.value }))}
                            style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: billFilters.sortBy === opt.value ? Colors.primary : Colors.border, backgroundColor: billFilters.sortBy === opt.value ? Colors.primaryLight : Colors.card }}>
                            <Text style={{ fontSize: 11, color: billFilters.sortBy === opt.value ? Colors.primary : Colors.textSecondary, fontWeight: billFilters.sortBy === opt.value ? '600' : '400' }}>{opt.label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, width: 44 }}>MONTH</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TouchableOpacity onPress={() => setBillFilters(f => ({ ...f, monthFilter: null }))}
                          style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: billFilters.monthFilter === null ? Colors.primary : Colors.border, backgroundColor: billFilters.monthFilter === null ? Colors.primaryLight : Colors.card }}>
                          <Text style={{ fontSize: 11, color: billFilters.monthFilter === null ? Colors.primary : Colors.textSecondary, fontWeight: billFilters.monthFilter === null ? '600' : '400' }}>All</Text>
                        </TouchableOpacity>
                        {BILL_MONTHS.map(m => (
                          <TouchableOpacity key={m.key} onPress={() => setBillFilters(f => ({ ...f, monthFilter: m.key }))}
                            style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: billFilters.monthFilter === m.key ? Colors.primary : Colors.border, backgroundColor: billFilters.monthFilter === m.key ? Colors.primaryLight : Colors.card }}>
                            <Text style={{ fontSize: 11, color: billFilters.monthFilter === m.key ? Colors.primary : Colors.textSecondary, fontWeight: billFilters.monthFilter === m.key ? '600' : '400' }}>{m.label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                </View>
              )}

              {/* Card rows */}
              {filteredBills.slice(0, 5).map((bill: any) => {
                const nextDue = bill.next_due_date ?? bill.nextDueDate;
                const now = Date.now();
                const dueMs = nextDue ? new Date(nextDue).getTime() : null;
                const isOverdue = dueMs != null && dueMs < now;
                const isDueSoon = !isOverdue && dueMs != null && (dueMs - now) < 7 * 86400000;
                const accentColor = isOverdue ? Colors.danger : isDueSoon ? Colors.warning : Colors.border;
                const isOpen = expandedBillId === bill.id;

                const iconBg = isOverdue ? Colors.dangerBg : isDueSoon ? Colors.warningBg : Colors.accentBlueBg2;
                const iconColor = isOverdue ? Colors.danger : isDueSoon ? Colors.warning : Colors.accentBlue;

                const dueBadge = nextDue ? (
                  <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, backgroundColor: isOverdue ? Colors.dangerBg : isDueSoon ? Colors.warningBg : Colors.background, borderWidth: 1, borderColor: accentColor }}>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: accentColor }}>
                      {new Date(nextDue).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Text>
                  </View>
                ) : null;

                return (
                  <CardRow
                    key={bill.id}
                    accentColor={accentColor}
                    icon={
                      <View style={{ width: 34, height: 34, borderRadius: 7, backgroundColor: iconBg, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="calendar-outline" size={16} color={iconColor} />
                      </View>
                    }
                    name={bill.name}
                    subtitle={[bill.vendor_name ?? bill.vendorName, bill.frequency ?? 'Monthly'].filter(Boolean).join(' · ')}
                    primaryValue={`$${Number(bill.amount ?? 0).toFixed(2)}`}
                    badges={dueBadge ?? undefined}
                    notePreview={(bill as any).notes || undefined}
                    isOpen={isOpen}
                    onToggle={() => setExpandedBillId(isOpen ? null : bill.id)}
                    onDelete={() => setDeleteConfirm({
                      message: `Delete "${bill.name}"?`,
                      onConfirm: async () => {
                        setDeleteConfirm(null);
                        try { await deleteBill(bill.id); }
                        catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); }
                      },
                    })}
                    expandedContent={
                      <BillExpanded
                        bill={bill}
                        onLogPayment={() => {
                          setLogPaymentBillId(bill.id);
                          setLogDate('');
                          setLogAmount(String(bill.amount ?? ''));
                          setLogStatus('Paid');
                          setLogNotes('');
                          setLogError('');
                        }}
                        onToggle={() => setExpandedBillId(null)}
                      />
                    }
                  />
                );
              })}

              {filteredBills.length === 0 && (
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <Text style={{ fontSize: 13, color: Colors.textMuted }}>No recurring bills added yet</Text>
                </View>
              )}

              {/* Footer */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background }}>
                <Text style={{ fontSize: 12, color: Colors.textMuted }}>{filteredBills.length} bill{filteredBills.length !== 1 ? 's' : ''}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.success }}>
                    ${filteredBillsTotal.toFixed(0)}/mo total
                  </Text>
                  <TouchableOpacity onPress={() => router.push('/bills')}>
                    <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '800' }}>View All →</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Repair and Maintenance */}
            <View style={{ backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
              {/* Section header */}
              <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8, backgroundColor: Colors.card }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <Ionicons name="construct-outline" size={17} color={Colors.accentOrange} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>🔧 Repair & Maintenance</Text>
                  {(() => {
                    const isRepairFiltered = repairFilters.categoryFilter !== null || repairTypeFilter !== 'all';
                    const ytdAll = repairs.filter(r => { const d = r.date ? new Date(r.date) : null; return d && d.getFullYear() === currentYear; }).reduce((s, r) => s + (r.cost ?? 0), 0);
                    const allTimeAllRepairs = repairs.reduce((s, r) => s + (r.cost ?? 0), 0);
                    const ytdFiltered = filteredRepairs.filter((r: any) => { const d = r.date ? new Date(r.date) : null; return d && d.getFullYear() === currentYear; }).reduce((s: number, r: any) => s + (r.cost ?? 0), 0);
                    return (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
                        {[
                          isRepairFiltered ? `Filtered: $${ytdFiltered.toFixed(0)} of $${ytdAll.toFixed(0)} YTD` : `$${ytdAll.toFixed(0)} YTD`,
                          isRepairFiltered ? `Filtered: $${filteredRepairsTotal.toFixed(0)} of $${allTimeAllRepairs.toFixed(0)}` : `$${allTimeAllRepairs.toFixed(0)} all-time`,
                        ].map(label => (
                          <View key={label} style={{ backgroundColor: Colors.background, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: Colors.border }}>
                            <Text style={{ fontSize: 11, fontWeight: '500', color: Colors.textSecondary }}>{label}</Text>
                          </View>
                        ))}
                      </View>
                    );
                  })()}
                  <View style={{ flex: 1 }} />
                  <TouchableOpacity onPress={() => router.push('/repair/add')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 7 }}>
                    <Ionicons name="add" size={14} color={Colors.white} />
                    <Text style={{ fontSize: 12, color: Colors.white, fontWeight: '700' }}>+ Add</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <TouchableOpacity onPress={() => setShowRepairFilter(p => !p)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7, borderWidth: 1, borderColor: repairFilters.categoryFilter ? Colors.primary : Colors.border, backgroundColor: repairFilters.categoryFilter ? Colors.primaryLight : Colors.background }}>
                    <Ionicons name="filter-outline" size={12} color={repairFilters.categoryFilter ? Colors.primary : Colors.textSecondary} />
                    {!isMobile && <Text style={{ fontSize: 11, fontWeight: '600', color: repairFilters.categoryFilter ? Colors.primary : Colors.textSecondary }}>Filter</Text>}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Filter panel */}
              {showRepairFilter && (
                <View style={{ paddingHorizontal: 14, paddingVertical: 10, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, width: 44 }}>SORT</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {REPAIR_SORT_OPTS.map(opt => (
                          <TouchableOpacity key={opt.value} onPress={() => setRepairFilters(f => ({ ...f, sortBy: opt.value }))}
                            style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: repairFilters.sortBy === opt.value ? Colors.primary : Colors.border, backgroundColor: repairFilters.sortBy === opt.value ? Colors.primaryLight : Colors.card }}>
                            <Text style={{ fontSize: 11, color: repairFilters.sortBy === opt.value ? Colors.primary : Colors.textSecondary, fontWeight: repairFilters.sortBy === opt.value ? '600' : '400' }}>{opt.label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, width: 44 }}>CAT</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TouchableOpacity onPress={() => setRepairFilters(f => ({ ...f, categoryFilter: null }))}
                          style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: repairFilters.categoryFilter === null ? Colors.primary : Colors.border, backgroundColor: repairFilters.categoryFilter === null ? Colors.primaryLight : Colors.card }}>
                          <Text style={{ fontSize: 11, color: repairFilters.categoryFilter === null ? Colors.primary : Colors.textSecondary, fontWeight: repairFilters.categoryFilter === null ? '600' : '400' }}>All</Text>
                        </TouchableOpacity>
                        {categories.map(c => (
                          <TouchableOpacity key={c.id} onPress={() => setRepairFilters(f => ({ ...f, categoryFilter: c.id }))}
                            style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: repairFilters.categoryFilter === c.id ? Colors.primary : Colors.border, backgroundColor: repairFilters.categoryFilter === c.id ? Colors.primaryLight : Colors.card }}>
                            <Text style={{ fontSize: 11, color: repairFilters.categoryFilter === c.id ? Colors.primary : Colors.textSecondary, fontWeight: repairFilters.categoryFilter === c.id ? '600' : '400' }}>{c.name}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                </View>
              )}

              {/* Type tabs */}
              <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.background }}>
                {([
                  { key: 'all', label: 'All', dotColor: null },
                  { key: 'repair', label: 'Repairs', dotColor: Colors.accentOrange },
                  { key: 'service', label: 'Service', dotColor: Colors.accentBlue },
                  { key: 'improvement', label: 'Improvements', dotColor: Colors.accentPurple },
                ] as {key:string,label:string,dotColor:string|null}[]).map(tab => {
                  const count = tab.key === 'all'
                    ? allFilteredRepairs.length
                    : allFilteredRepairs.filter(r => { const rt = (r as any).repair_type; return tab.key === 'repair' ? (!rt || rt === 'repair') : rt === tab.key; }).length;
                  const isActive = repairTypeFilter === tab.key;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      onPress={() => setRepairTypeFilter(tab.key as any)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: isActive ? (tab.key === 'all' ? Colors.textPrimary : Colors.card) : Colors.card, borderWidth: 1, borderColor: isActive ? (tab.key === 'all' ? Colors.textPrimary : tab.dotColor ?? Colors.border) : Colors.border }}
                    >
                      {tab.dotColor && <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: tab.dotColor }} />}
                      <Text style={{ fontSize: 12, fontWeight: '600', color: isActive ? (tab.key === 'all' ? Colors.card : tab.dotColor ?? Colors.textPrimary) : Colors.textSecondary }}>{tab.label}</Text>
                      <View style={{ minWidth: 16, height: 16, borderRadius: 8, backgroundColor: isActive ? (tab.key === 'all' ? 'rgba(255,255,255,0.25)' : (tab.dotColor ?? Colors.primary)) : Colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: isActive ? Colors.card : Colors.textSecondary }}>{count}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Card rows */}
              {filteredRepairs.slice(0, 8).map((repair: any) => {
                const rt = (repair as any).repair_type ?? 'repair';
                const accentColor = rt === 'service' ? Colors.accentBlue : rt === 'improvement' ? Colors.accentPurple : Colors.warning;
                const iconBg = rt === 'service' ? Colors.accentServiceBg : rt === 'improvement' ? Colors.accentPurpleBg : Colors.accentOrangeBg;
                const iconColor = rt === 'service' ? Colors.accentService : rt === 'improvement' ? Colors.accentPurple2 : Colors.accentRepair;
                const iconName = rt === 'service' ? 'settings-outline' : rt === 'improvement' ? 'trending-up-outline' : 'build-outline';
                const matchingCategory = categories.find(c => c.id === ((repair as any).category_id ?? repair.categoryId));
                const rPhotos = photosByRepairId[repair.id] ?? [];
                const isOpen = expandedRepairId === repair.id;

                const typeBadge = (
                  <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, backgroundColor: iconBg }}>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: iconColor, textTransform: 'uppercase' }}>{rt}</Text>
                  </View>
                );

                return (
                  <CardRow
                    key={repair.id}
                    accentColor={accentColor}
                    icon={
                      <View style={{ width: 34, height: 34, borderRadius: 7, backgroundColor: iconBg, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name={iconName} size={16} color={iconColor} />
                      </View>
                    }
                    name={repair.title}
                    subtitle={[matchingCategory?.name, (repair.vendor_name ?? repair.vendorName) ?? 'Self-Done', repair.date ? new Date(repair.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null].filter(Boolean).join(' · ')}
                    primaryValue={`$${Number(repair.cost ?? 0).toFixed(2)}`}
                    badges={typeBadge}
                    notePreview={(repair as any).notes || undefined}
                    isOpen={isOpen}
                    onToggle={() => setExpandedRepairId(isOpen ? null : repair.id)}
                    onDelete={() => setDeleteConfirm({
                      message: `Delete "${repair.title}"?`,
                      onConfirm: async () => {
                        setDeleteConfirm(null);
                        try { await deleteRepair(repair.id); }
                        catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); }
                      },
                    })}
                    expandedContent={
                      <RepairExpanded
                        repair={repair}
                        categories={categories}
                        photoUrls={rPhotos}
                        onDelete={() => setDeleteConfirm({
                          message: `Delete "${repair.title}"?`,
                          onConfirm: async () => {
                            setDeleteConfirm(null);
                            try { await deleteRepair(repair.id); }
                            catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); }
                          },
                        })}
                        onToggle={() => setExpandedRepairId(null)}
                        onViewPhoto={(photos, idx) => setPhotoViewerState({ photos, index: idx })}
                      />
                    }
                  />
                );
              })}

              {filteredRepairs.length === 0 && (
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <Text style={{ fontSize: 13, color: Colors.textMuted }}>No transactions added yet</Text>
                </View>
              )}

              {/* Footer */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background }}>
                <Text style={{ fontSize: 12, color: Colors.textMuted }}>{filteredRepairs.length} item{filteredRepairs.length !== 1 ? 's' : ''}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.success }}>
                    ${filteredRepairsTotal.toFixed(0)} total
                  </Text>
                  <TouchableOpacity onPress={() => router.push('/repairs')}>
                    <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '800' }}>View All →</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Asset Lifecycle Tracker */}
            <AssetLifecycleTracker propertyId={selectedPropertyId} />

          </View>

        </>}
        rightContent={<>

          {/* Notes Panel */}
          <View style={{ backgroundColor: Colors.card, borderRadius: 12, padding: 14, shadowColor: Colors.shadow, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 }}>
              <Ionicons name="document-text-outline" size={18} color={Colors.indigo} />
              <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }}>Notes</Text>
              {propertyNotes.length > 0 && (
                <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: Colors.indigo, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                  <Text style={{ fontSize: 10, color: Colors.white, fontWeight: '700' }}>{propertyNotes.length}</Text>
                </View>
              )}
              <TouchableOpacity
                onPress={() => { setNewNoteContent(''); setNewNoteCategory('General'); setShowAddNote(true); }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.primary, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 6 }}
              >
                <Ionicons name="add" size={13} color="white" />
                <Text style={{ fontSize: 11, color: 'white', fontWeight: '600' }}>Add</Text>
              </TouchableOpacity>
            </View>

            {propertyNotes.length === 0 ? (
              <View style={{ borderRadius: 10, borderLeftWidth: 4, borderLeftColor: Colors.warning, borderWidth: 1, borderColor: Colors.warning + '33', backgroundColor: Colors.warningBg, padding: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ fontSize: 9.5, fontWeight: '700', color: Colors.warningDark, letterSpacing: 0.5 }}>SECURITY</Text>
                  <Ionicons name="bookmark-outline" size={13} color={Colors.border} />
                </View>
                <Text style={{ fontSize: 12, color: Colors.textPrimary, fontWeight: '500', lineHeight: 17 }}>
                  Garage door code: 1000#. Back door spare key under the flower pot by the fence. Security alarm PIN: 4521.
                </Text>
                <Text style={{ fontSize: 10, color: Colors.textMuted, marginTop: 6 }}>Security · tap Add to create your own</Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator nestedScrollEnabled>
                {propertyNotes.map((note, idx) => {
                  const c = getNoteColors(note.category, idx);
                  return (
                    <TouchableOpacity
                      key={note.id}
                      activeOpacity={0.82}
                      onPress={() => { setEditingNote(note); setEditNoteContent(note.content); setEditNoteCategory(note.category); }}
                      style={{ borderRadius: 10, borderLeftWidth: 4, borderLeftColor: c.border, borderWidth: 1, borderColor: c.border + '33', backgroundColor: c.bg, padding: 10, marginBottom: 8 }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '700', color: c.label, letterSpacing: 0.5 }}>
                          {note.category.toUpperCase()}{note.pinned ? ' · PINNED' : ''}
                        </Text>
                        <TouchableOpacity onPress={() => togglePin(note.id)} style={{ padding: 2 }}>
                          <Ionicons name={note.pinned ? 'bookmark' : 'bookmark-outline'} size={13} color={note.pinned ? c.border : Colors.border} />
                        </TouchableOpacity>
                      </View>
                      <Text style={{ fontSize: 12, color: Colors.textPrimary, fontWeight: '500', lineHeight: 17 }} numberOfLines={3}>
                        {note.content}
                      </Text>
                      <Text style={{ fontSize: 10, color: Colors.textMuted, marginTop: 6 }}>
                        {note.category} · added {fmtNoteDate(note.createdAt)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* Vendor Directory */}
          <View style={{ marginTop: 16, backgroundColor: Colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: Colors.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="people-outline" size={16} color={Colors.vendorCardBorder} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginLeft: 6 }}>Vendor Directory</Text>
              <TouchableOpacity onPress={() => router.push('/vendors')}>
                <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>View All →</Text>
              </TouchableOpacity>
            </View>
            {vendors.length === 0 ? (
              <Text style={{ color: Colors.textMuted, textAlign: 'center', paddingVertical: 14, fontSize: 12 }}>No vendors yet</Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator nestedScrollEnabled style={{ maxHeight: 260 }}>
                {vendors.slice(0, 8).map((vendor) => (
                  <View
                    key={vendor.id}
                    style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}
                  >
                    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primary }}>{vendor.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{vendor.name}</Text>
                      <Text style={{ fontSize: 10, color: Colors.textSecondary }} numberOfLines={1}>
                        {vendor.trade}{vendor.rating ? ` · ${vendor.rating}★` : ''}
                      </Text>
                    </View>
                    {vendor.phone ? (
                      <TouchableOpacity onPress={() => Linking.openURL(`tel:${vendor.phone}`)} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="call-outline" size={13} color="white" />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
            )}
            <TouchableOpacity
              onPress={() => router.push('/vendor/add')}
              style={{ marginTop: 12, paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 }}
            >
              <Ionicons name="add" size={14} color={Colors.textSecondary} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary }}>+ Add</Text>
            </TouchableOpacity>
          </View>

        </>}
      />

      {/* Ghost card floating during drag */}
      {dragActiveCatId && (() => {
        const ghostCat = categories.find(c => c.id === dragActiveCatId);
        if (!ghostCat) return null;
        const catCardWidth = width >= 1200 ? 170 : width >= 900 ? 158 : 148;
        const flatIdx = catOrderIds.indexOf(ghostCat.id);
        const BUTTON_COLORS = [Colors.accentBlue2, Colors.teal, Colors.accentPurple2];
        return (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: dragPos.x - catCardWidth / 2,
              top: dragPos.y - 90,
              width: catCardWidth,
              opacity: 0.92,
              zIndex: 9999,
              elevation: 20,
              shadowColor: '#000',
              shadowOpacity: 0.3,
              shadowRadius: 12,
              transform: [{ scale: 1.06 }],
            }}
          >
            <CategoryCard
              category={ghostCat}
              tasks={tasks.filter(t => t.categoryId === ghostCat.id)}
              totalSpend={repairs.filter(r => ((r as any).category_id ?? r.categoryId) === ghostCat.id).reduce((sum, r) => sum + (r.cost ?? 0), 0)}
              buttonColor={BUTTON_COLORS[flatIdx % 3]}
              onViewPress={() => {}}
            />
          </View>
        );
      })()}

      {photoViewerState && (
        <PhotoViewerModal photos={photoViewerState.photos} initialIndex={photoViewerState.index} onClose={() => setPhotoViewerState(null)} />
      )}

      <ConfirmDeleteModal
        visible={deleteConfirm !== null}
        message={deleteConfirm?.message ?? ''}
        onConfirm={deleteConfirm?.onConfirm ?? (() => {})}
        onCancel={() => setDeleteConfirm(null)}
      />

      {/* Log Payment Modal */}
      <Modal visible={logPaymentBillId !== null} animationType="fade" transparent onRequestClose={() => setLogPaymentBillId(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>Log payment</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={handleSaveLogPayment}
                  disabled={logLoading}
                  style={{ backgroundColor: Colors.primary, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, opacity: logLoading ? 0.6 : 1 }}
                >
                  <Text style={{ fontSize: 13, color: Colors.white, fontWeight: '700' }}>{logLoading ? 'Saving…' : 'Save'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setLogPaymentBillId(null)}
                  style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
              {logError ? <Text style={{ fontSize: 13, color: Colors.danger }}>{logError}</Text> : null}
              <View>
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6 }}>Date paid</Text>
                <TouchableOpacity
                  onPress={() => setLogDatePickerVisible(true)}
                  style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: Colors.background, gap: 8 }}
                >
                  <Ionicons name="calendar-outline" size={16} color={Colors.textSecondary} />
                  <Text style={{ fontSize: 14, color: logDate ? Colors.textPrimary : Colors.textMuted }}>
                    {logDate ? new Date(logDate + 'T12:00:00').toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : 'mm/dd/yyyy'}
                  </Text>
                </TouchableOpacity>
              </View>
              <View>
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6 }}>Amount paid</Text>
                <TextInput
                  value={logAmount}
                  onChangeText={setLogAmount}
                  placeholder="0.00"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="decimal-pad"
                  style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background }}
                />
              </View>
              <View>
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6 }}>Status</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['Paid', 'Late', 'Missed'] as const).map(s => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => setLogStatus(s)}
                      style={{ flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: logStatus === s ? (s === 'Paid' ? Colors.success : s === 'Late' ? Colors.warning : Colors.danger) : Colors.border, backgroundColor: logStatus === s ? (s === 'Paid' ? Colors.successBg : s === 'Late' ? Colors.warningBg : Colors.dangerBg) : Colors.background, alignItems: 'center' }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '700', color: logStatus === s ? (s === 'Paid' ? Colors.success : s === 'Late' ? Colors.warning : Colors.danger) : Colors.textSecondary }}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View>
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6 }}>Notes (optional)</Text>
                <TextInput
                  value={logNotes}
                  onChangeText={setLogNotes}
                  placeholder="Any notes about this payment…"
                  placeholderTextColor={Colors.textMuted}
                  multiline
                  style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background, minHeight: 72, textAlignVertical: 'top' }}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <DatePickerModal
        visible={logDatePickerVisible}
        value={logDate}
        onSelect={(iso) => { setLogDate(iso); setLogDatePickerVisible(false); }}
        onClose={() => setLogDatePickerVisible(false)}
      />

      {/* Add Note Modal */}
      <Modal visible={showAddNote} animationType="fade" transparent onRequestClose={() => setShowAddNote(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>New Note</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity onPress={handleAddNote} disabled={!newNoteContent.trim()} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary, opacity: newNoteContent.trim() ? 1 : 0.5 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.white }}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowAddNote(false)} style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ padding: 20 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 }}>Category</Text>
              <TextInput
                value={newNoteCategory}
                onChangeText={setNewNoteCategory}
                placeholder="e.g. HVAC, Plumbing, General..."
                placeholderTextColor={Colors.textMuted}
                style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: Colors.textPrimary, marginBottom: 12 }}
              />
              <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 }}>Note</Text>
              <TextInput
                value={newNoteContent}
                onChangeText={setNewNoteContent}
                placeholder="Write your note..."
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={4}
                style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: Colors.textPrimary, minHeight: 90, textAlignVertical: 'top' }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Note Modal */}
      <Modal visible={editingNote !== null} animationType="fade" transparent onRequestClose={() => setEditingNote(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>Edit Note</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity onPress={() => { if (editingNote) { deleteNote(editingNote.id); setEditingNote(null); } }} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: Colors.dangerLight, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Ionicons name="trash-outline" size={14} color={Colors.danger} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.danger }}>Delete</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleEditNote} disabled={!editNoteContent.trim()} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary, opacity: editNoteContent.trim() ? 1 : 0.5 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.white }}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setEditingNote(null)} style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ padding: 20 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 }}>Category</Text>
              <TextInput
                value={editNoteCategory}
                onChangeText={setEditNoteCategory}
                placeholder="e.g. HVAC, Plumbing, General..."
                placeholderTextColor={Colors.textMuted}
                style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: Colors.textPrimary, marginBottom: 12 }}
              />
              <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 }}>Note</Text>
              <TextInput
                value={editNoteContent}
                onChangeText={setEditNoteContent}
                placeholder="Write your note..."
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={4}
                style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: Colors.textPrimary, minHeight: 90, textAlignVertical: 'top' }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Chart Modal */}
      <Modal visible={showChartModal} animationType="slide" transparent={false} onRequestClose={() => { setShowChartModal(false); setSelectedBarMonth(null); }}>
        <View style={{ flex: 1, backgroundColor: Colors.background }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 14, paddingTop: Platform.OS === 'ios' ? 56 : 20, backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 12 }}>
            <TouchableOpacity onPress={() => { setShowChartModal(false); setSelectedBarMonth(null); }}>
              <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textPrimary }}>Monthly Spending</Text>
              <Text style={{ fontSize: 12, color: Colors.textMuted }}>Tap a bar to see breakdown</Text>
            </View>
            <Text style={{ fontSize: 13, color: Colors.textMuted, fontWeight: '600' }}>{currentYear}</Text>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              {(() => {
                const now = new Date();
                const ytdTotal = monthlyChartData.slice(0, now.getMonth() + 1).reduce((s, d) => s + d.total, 0);
                const avgMonth = Math.round(ytdTotal / Math.max(now.getMonth() + 1, 1));
                return [
                  { label: 'Total YTD', value: `$${ytdTotal.toLocaleString()}`, color: Colors.primary },
                  { label: 'Avg / Month', value: `$${avgMonth.toLocaleString()}`, color: Colors.accentOrange },
                ].map(item => (
                  <View key={item.label} style={{ flex: 1, backgroundColor: Colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', gap: 4 }}>
                    <Text style={{ fontSize: 12, color: Colors.textMuted }}>{item.label}</Text>
                    <Text style={{ fontSize: 20, fontWeight: '800', color: item.color }}>{item.value}</Text>
                  </View>
                ));
              })()}
            </View>
            <View style={{ backgroundColor: Colors.card, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 16, height: 340 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: 10 }}>Monthly Breakdown — {currentYear}</Text>
              <View style={{ flex: 1, flexDirection: 'row' }}>
                <View style={{ width: 42, justifyContent: 'space-between', alignItems: 'flex-end', paddingRight: 8, paddingBottom: 26 }}>
                  {(() => {
                    const maxV = Math.max(...monthlyChartData.map(d => d.total), 100);
                    const topV = Math.ceil(maxV / 1000) * 1000;
                    return [topV, Math.round(topV * 0.75), Math.round(topV * 0.5), Math.round(topV * 0.25), 0].map((v, idx) => (
                      <Text key={idx} style={{ fontSize: 10, color: Colors.textMuted }}>{v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`}</Text>
                    ));
                  })()}
                </View>
                <View style={{ flex: 1, position: 'relative' }}>
                  {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => (
                    <View key={i} style={{ position: 'absolute', top: `${frac * 80}%` as `${number}%`, left: 0, right: 0, height: 0.5, backgroundColor: Colors.border }} />
                  ))}
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 26, gap: 3 }}>
                    {(() => {
                      const maxV = Math.max(...monthlyChartData.map(d => d.total), 100);
                      const cm = new Date().getMonth();
                      return CHART_MONTHS.map((m, i) => {
                        const hp = Math.max((monthlyChartData[i].total / maxV) * 80, 2);
                        const isSel = i === selectedBarMonth;
                        return (
                          <TouchableOpacity key={m} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}
                            onPress={() => setSelectedBarMonth(isSel ? null : i)} activeOpacity={0.7}>
                            <View style={{ width: '80%', height: `${hp}%` as `${number}%`, backgroundColor: isSel ? Colors.accentBlueDark2 : i === cm ? Colors.primary : Colors.accentBlueLight, borderTopLeftRadius: 5, borderTopRightRadius: 5, opacity: selectedBarMonth !== null && !isSel ? 0.45 : 1 }} />
                            <Text style={{ fontSize: 9, color: isSel ? Colors.accentBlueDark2 : Colors.textMuted, marginTop: 5, fontWeight: isSel ? '700' : '400' }}>{m}</Text>
                          </TouchableOpacity>
                        );
                      });
                    })()}
                  </View>
                  {selectedBarMonth !== null && (
                    <View style={{ position: 'absolute', top: 4, left: 4, right: 4, backgroundColor: 'rgba(17,24,39,0.92)', borderRadius: 10, padding: 12, zIndex: 10 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{CHART_MONTHS[selectedBarMonth]} {currentYear}</Text>
                        <Text style={{ color: Colors.accentBlueMedium, fontWeight: '800', fontSize: 13 }}>${monthlyChartData[selectedBarMonth].total.toLocaleString()}</Text>
                      </View>
                      <View style={{ height: 0.5, backgroundColor: 'rgba(255,255,255,0.15)', marginBottom: 6 }} />
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={{ color: Colors.accentBlueLight, fontSize: 12 }}>Recurring Bills</Text>
                        <Text style={{ color: Colors.accentBlueLight, fontSize: 12, fontWeight: '700' }}>${monthlyChartData[selectedBarMonth].bills.toLocaleString()}</Text>
                      </View>
                      {Object.entries(monthlyChartData[selectedBarMonth].byCategory).map(([cat, amt]) => (
                        <View key={cat} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text style={{ color: Colors.dangerLight, fontSize: 12 }}>{cat}</Text>
                          <Text style={{ color: Colors.dangerLight, fontSize: 12, fontWeight: '700' }}>${(amt as number).toLocaleString()}</Text>
                        </View>
                      ))}
                      {Object.keys(monthlyChartData[selectedBarMonth].byCategory).length === 0 && (
                        <Text style={{ color: Colors.textMuted, fontSize: 11, fontStyle: 'italic' }}>No repairs this month</Text>
                      )}
                    </View>
                  )}
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

    </View>
  );
}
