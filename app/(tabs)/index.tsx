import { useEffect, useState, useRef } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, TextInput, useWindowDimensions, Linking, Platform, Modal, Image, Alert, PanResponder } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../lib/supabase';
import { seedDemoData } from '../../lib/seed';
import { backfillDefaultCategories, backfillDefaultSubcategories } from '../../lib/propertySetup';
import { usePropertyStore, useBillStore, useRepairStore, useReminderStore, useCategoryStore, useTaskStore, useVendorStore, useBillPhotosStore, useRepairPhotosStore } from '../../stores';
import { useNotesStore, type Note } from '../../stores/notesStore';
import { ReminderRow, CategoryCard, AddReminderModal, AddCategoryModal, AddBillModal, AddRepairModal, AddVendorModal, VendorDetailModal, VendorDirectoryModal, ApplianceModal, BillDetailModal, RepairDetailModal, BillFilterModal, RepairFilterModal, BillsViewAllModal, RepairsViewAllModal } from '../../components';
import ConfirmDeleteModal from '../../components/finance/ConfirmDeleteModal';
import PhotoViewerModal from '../../components/finance/PhotoViewerModal';
import type { Vendor } from '../../lib/types';
import type { BillFilterState } from '../../components/finance/BillFilterModal';
import type { RepairFilterState } from '../../components/finance/RepairFilterModal';
import { Colors } from '../../constants';
import { Ionicons } from '@expo/vector-icons';

const NOTE_COLORS = [
  { border: '#F59E0B', bg: '#FFFBEB', label: '#92400E' },
  { border: '#16A34A', bg: '#F0FDF4', label: '#14532D' },
  { border: '#2563EB', bg: '#EFF6FF', label: '#1E3A8A' },
  { border: '#7C3AED', bg: '#F5F3FF', label: '#4C1D95' },
  { border: '#EC4899', bg: '#FDF2F8', label: '#9D174D' },
  { border: '#0891B2', bg: '#ECFEFF', label: '#164E63' },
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
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const PREFERRED_ORDER = [
  'appliances', 'hvac', 'plumbing', 'electrical', 'lawn / garden', 'pool / spa', 'interior / exterior', 'exterior / interior',
  'periodic inspection', 'pest control', 'security / camera', 'security', 'garage', 'cleaning', 'miscellaneous',
];

export default function HomeScreen() {
const [seeding, setSeeding] = useState(true);
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddBill, setShowAddBill] = useState(false);
  const [showAddRepair, setShowAddRepair] = useState(false);
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [showApplianceModal, setShowApplianceModal] = useState(false);
  const [applianceCategoryId, setApplianceCategoryId] = useState<string | null>(null);
  const [selectedBill, setSelectedBill] = useState<any>(null);
  const [showBillDetail, setShowBillDetail] = useState(false);
  const [billFilters, setBillFilters] = useState<BillFilterState>({ monthFilter: null, sortBy: 'newest' });
  const [showBillFilter, setShowBillFilter] = useState(false);
  const [showBillsViewAll, setShowBillsViewAll] = useState(false);
  const [selectedRepair, setSelectedRepair] = useState<any>(null);
  const [showRepairDetail, setShowRepairDetail] = useState(false);
  const [repairFilters, setRepairFilters] = useState<RepairFilterState>({ categoryFilter: null, sortBy: 'date' });
  const [showRepairFilter, setShowRepairFilter] = useState(false);
  const [showRepairsViewAll, setShowRepairsViewAll] = useState(false);
  const [selectedBarMonth, setSelectedBarMonth] = useState<number | null>(null);
  const [showChartModal, setShowChartModal] = useState(false);
  const [billSortCol, setBillSortCol] = useState<string | null>(null);
  const [billSortDir, setBillSortDir] = useState<'asc' | 'desc'>('asc');
  const [repairSortCol, setRepairSortCol] = useState<string | null>(null);
  const [repairSortDir, setRepairSortDir] = useState<'asc' | 'desc'>('asc');
  const [billSearch, setBillSearch] = useState('');
  const [repairSearch, setRepairSearch] = useState('');
  const [repairTypeFilter, setRepairTypeFilter] = useState<'all' | 'repair' | 'service' | 'improvement'>('all');
  const [showVendorDirectory, setShowVendorDirectory] = useState(false);
  const [photoViewerState, setPhotoViewerState] = useState<{ photos: string[]; index: number } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ message: string; onConfirm: () => void } | null>(null);
  const catScrollRef = useRef<any>(null);
  const [catScrollX, setCatScrollX] = useState(0);
  const { width } = useWindowDimensions();

  // Drag-and-drop state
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

  // Notes
  const [noteSearch, setNoteSearch] = useState('');
  const [showAddNote, setShowAddNote] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteCategory, setNewNoteCategory] = useState('General');
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editNoteContent, setEditNoteContent] = useState('');
  const [editNoteCategory, setEditNoteCategory] = useState('');

  const { fetchProperties, loadSelectedFromStorage, properties, selectedPropertyId, selectProperty } = usePropertyStore();
  const { bills, fetchBills, deleteBill } = useBillStore();
  const { repairs, fetchRepairs, allTimeTotal, fetchAllTimeTotal, deleteRepair } = useRepairStore();
  const { reminders, fetchReminders } = useReminderStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { tasks, fetchTasks } = useTaskStore();
  const { vendors, fetchVendors } = useVendorStore();
  const { photosByBillId } = useBillPhotosStore();
  const { photosByRepairId } = useRepairPhotosStore();
  const { notes, addNote, updateNote, togglePin, deleteNote } = useNotesStore();

  const propertyNotes = notes.filter((n) => n.propertyId === (selectedPropertyId ?? ''));
  const filteredNotes = propertyNotes.filter(n => {
    if (!noteSearch.trim()) return true;
    const q = noteSearch.toLowerCase();
    return n.content.toLowerCase().includes(q) || n.category.toLowerCase().includes(q);
  });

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
      fetchRepairs(selectedPropertyId);
      fetchAllTimeTotal(selectedPropertyId);
      fetchReminders(selectedPropertyId);
      fetchCategories(selectedPropertyId);
      fetchTasks(selectedPropertyId);
      fetchVendors(selectedPropertyId);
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

  const CHART_MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();

  const repairTypeTotal = repairs.filter(r => { const rt = (r as any).repair_type; return !rt || rt === 'repair'; }).reduce((s, r) => s + (r.cost ?? 0), 0);
  const serviceTypeTotal = repairs.filter(r => (r as any).repair_type === 'service').reduce((s, r) => s + (r.cost ?? 0), 0);
  const improvementTypeTotal = repairs.filter(r => (r as any).repair_type === 'improvement').reduce((s, r) => s + (r.cost ?? 0), 0);
  // YTD per type (current year only)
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
    if (billSearch.trim()) {
      const q = billSearch.toLowerCase();
      list = list.filter(b => (b.name ?? '').toLowerCase().includes(q) || (b.vendor_name ?? b.vendorName ?? '').toLowerCase().includes(q));
    }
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
    if (repairSearch.trim()) {
      const q = repairSearch.toLowerCase();
      list = list.filter(r => (r.title ?? '').toLowerCase().includes(q) || (r.vendor_name ?? r.vendorName ?? '').toLowerCase().includes(q));
    }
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
      <ScrollView contentContainerStyle={{ padding: 16 }}>

        {/* KPI + Chart Row */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>

          {/* KPI panel — single rectangle containing all items */}
          <View style={{
            flex: 3,
            backgroundColor: Colors.card,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: Colors.border,
            paddingHorizontal: 16,
            paddingVertical: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}>

            {/* YTD + All-time text block */}
            <View style={{ justifyContent: 'center', minWidth: 100 }}>
              <Text style={{ fontSize: 9, color: Colors.textMuted, fontWeight: '800', letterSpacing: 0.8, marginBottom: 2 }}>YTD TOTAL</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 1, marginBottom: 10 }}>
                <Text style={{ fontSize: 28, fontWeight: '900', color: Colors.primary, letterSpacing: -1.5, lineHeight: 32 }}>
                  ${Math.floor(ytdGrandTotal).toLocaleString()}
                </Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primary }}>
                  .{String((ytdGrandTotal % 1).toFixed(2)).slice(2)}
                </Text>
              </View>
              <Text style={{ fontSize: 9, color: Colors.textMuted, fontWeight: '700', letterSpacing: 0.5, marginBottom: 2 }}>ALL TIME TOTAL</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 1 }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: Colors.textSecondary, letterSpacing: -0.5 }}>
                  ${Math.floor(allTimeTotal + totalMonthlyBills).toLocaleString()}
                </Text>
                <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary }}>.00</Text>
              </View>
            </View>

            {/* Vertical divider */}
            <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: Colors.border, marginVertical: 2 }} />

            {/* KPI items inside the single card */}
            {([
              { label: 'RECURRING', ytd: totalMonthlyBills,  allTime: totalMonthlyBills,   color: '#1D4ED8', bg: '#EFF6FF', iconBg: '#BFDBFE', icon: 'card-outline'        },
              { label: 'SERVICE',   ytd: ytdServiceType,      allTime: serviceTypeTotal,     color: '#0369A1', bg: '#F0F9FF', iconBg: '#BAE6FD', icon: 'construct-outline'   },
              { label: 'REPAIRS',   ytd: ytdRepairType,       allTime: repairTypeTotal,      color: '#C2410C', bg: '#FFF7ED', iconBg: '#FED7AA', icon: 'build-outline'       },
              { label: 'IMPROVE',  ytd: ytdImprovementType,  allTime: improvementTypeTotal, color: '#6D28D9', bg: '#F5F3FF', iconBg: '#DDD6FE', icon: 'trending-up-outline' },
            ] as const).map(kpi => (
              <View key={kpi.label} style={{
                flex: 1,
                backgroundColor: kpi.bg,
                borderRadius: 10,
                padding: 10,
                minWidth: 100,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: kpi.iconBg, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={kpi.icon as any} size={12} color={kpi.color} />
                  </View>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: kpi.color, letterSpacing: 0.4 }}>{kpi.label}</Text>
                </View>
                <Text style={{ fontSize: 19, fontWeight: '900', color: Colors.textPrimary, letterSpacing: -0.5, lineHeight: 23, marginBottom: 6 }}>
                  ${kpi.ytd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
                <Text style={{ fontSize: 8, color: Colors.textMuted, fontWeight: '800', letterSpacing: 0.4, marginBottom: 1 }}>ALL TIME</Text>
                <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.textSecondary }}>
                  ${kpi.allTime.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
              </View>
            ))}
          </View>

          {/* Chart card */}
          <TouchableOpacity style={{ flex: 2, backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 12 }} onPress={() => setShowChartModal(true)} activeOpacity={0.9}>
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
                    <View style={{ width: '82%', height: hp, backgroundColor: i === currentMonth ? Colors.primary : i < currentMonth ? '#86EFAC' : Colors.border, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 1, marginTop: 2 }}>
              {CHART_MONTHS.map((m, i) => (
                <View key={m} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 5.5, color: i === currentMonth ? Colors.primary : '#9CA3AF', fontWeight: i === currentMonth ? '700' : '500' }}>{m.slice(0, 1)}</Text>
                </View>
              ))}
            </View>
          </TouchableOpacity>
        </View>

        {/* Two-column layout */}
        <View style={{ flexDirection: width >= 1024 ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>

          {/* LEFT COLUMN — Reminders + Notes */}
          <View style={{ width: width >= 1024 ? 300 : '100%', gap: 12 }}>

            {/* Reminders Panel */}
            <View style={{ backgroundColor: Colors.card, borderRadius: 12, padding: 14, shadowColor: Colors.shadow, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Ionicons name="notifications-outline" size={18} color={Colors.warning} />
                  <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }}>Reminders</Text>
                  {reminders.length > 0 && (
                    <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: Colors.warning, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                      <Text style={{ fontSize: 10, color: '#fff', fontWeight: '700' }}>{reminders.length}</Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity onPress={() => setShowAddReminder(true)}>
                  <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
                </TouchableOpacity>
              </View>
              {reminders.length === 0 ? (
                <Text style={{ color: Colors.textMuted, textAlign: 'center', paddingVertical: 10, fontSize: 12 }}>No active reminders</Text>
              ) : (
                reminders.map((reminder) => <ReminderRow key={reminder.id} reminder={reminder} />)
              )}
            </View>

            {/* Notes Panel */}
            <View style={{ backgroundColor: Colors.card, borderRadius: 12, padding: 14, shadowColor: Colors.shadow, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 }}>
              {/* Header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                <Ionicons name="document-text-outline" size={18} color="#6366F1" />
                <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }}>Notes</Text>
                {propertyNotes.length > 0 && (
                  <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#6366F1', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                    <Text style={{ fontSize: 10, color: '#fff', fontWeight: '700' }}>{propertyNotes.length}</Text>
                  </View>
                )}
                {/* Inline search */}
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: Colors.border, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4, backgroundColor: Colors.background }}>
                  <Ionicons name="search-outline" size={12} color={Colors.textMuted} />
                  <TextInput
                    value={noteSearch}
                    onChangeText={setNoteSearch}
                    placeholder="Search..."
                    placeholderTextColor={Colors.textMuted}
                    style={{ flex: 1, fontSize: 11, color: Colors.textPrimary }}
                  />
                  {noteSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setNoteSearch('')}>
                      <Ionicons name="close-circle" size={12} color={Colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>
                <TouchableOpacity
                  onPress={() => { setNewNoteContent(''); setNewNoteCategory('General'); setShowAddNote(true); }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.primary, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 6 }}
                >
                  <Ionicons name="add" size={13} color="white" />
                  <Text style={{ fontSize: 11, color: 'white', fontWeight: '600' }}>Add</Text>
                </TouchableOpacity>
              </View>

              {/* Note cards */}
              {filteredNotes.length === 0 && noteSearch.trim() ? (
                <Text style={{ color: Colors.textMuted, fontSize: 12, textAlign: 'center', paddingVertical: 12 }}>
                  No notes match your search
                </Text>
              ) : filteredNotes.length === 0 ? (
                <View style={{ borderRadius: 10, borderLeftWidth: 4, borderLeftColor: '#F59E0B', borderWidth: 1, borderColor: '#F59E0B33', backgroundColor: '#FFFBEB', padding: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ fontSize: 9.5, fontWeight: '700', color: '#92400E', letterSpacing: 0.5 }}>SECURITY</Text>
                    <Ionicons name="bookmark-outline" size={13} color="#D1D5DB" />
                  </View>
                  <Text style={{ fontSize: 12, color: '#111827', fontWeight: '500', lineHeight: 17 }}>
                    Garage door code: 1000#. Back door spare key under the flower pot by the fence. Security alarm PIN: 4521.
                  </Text>
                  <Text style={{ fontSize: 10, color: '#9CA3AF', marginTop: 6 }}>Security · tap Add to create your own</Text>
                </View>
              ) : (
                <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator nestedScrollEnabled>
                  {filteredNotes.map((note, idx) => {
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
                            <Ionicons name={note.pinned ? 'bookmark' : 'bookmark-outline'} size={13} color={note.pinned ? c.border : '#D1D5DB'} />
                          </TouchableOpacity>
                        </View>
                        <Text style={{ fontSize: 12, color: '#111827', fontWeight: '500', lineHeight: 17 }} numberOfLines={3}>
                          {note.content}
                        </Text>
                        <Text style={{ fontSize: 10, color: '#9CA3AF', marginTop: 6 }}>
                          {note.category} · added {fmtNoteDate(note.createdAt)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>

          </View>

          {/* RIGHT COLUMN — Category Cards + Tables */}
          <View style={{ flex: 1, width: width >= 1024 ? undefined : '100%' }}>

            {/* Carousel + Vendor Directory side by side */}
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14, alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                {/* Maintenance Categories header — above carousel only, not vendor directory */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }}>Maintenance Categories</Text>
                  <TouchableOpacity
                    onPress={() => setShowAddCategory(true)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary }}>
                    <Ionicons name="add" size={14} color="white" />
                    <Text style={{ fontSize: 12, color: 'white', fontWeight: '600' }}>Add Category</Text>
                  </TouchableOpacity>
                </View>
                {(() => {
                  const catCardWidth = width >= 1200 ? 170 : width >= 900 ? 158 : 148;
                  const scrollAmt = (catCardWidth + 10) * 4;
                  const BUTTON_COLORS = ['#1D4ED8', '#0F766E', '#6D28D9'];
                  const mid = Math.ceil(orderedCategories.length / 2);
                  const row1 = orderedCategories.slice(0, mid);
                  const row2 = orderedCategories.slice(mid);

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
                          onViewPress={() => { if (!dragIdRef.current) { setApplianceCategoryId(category.id); setShowApplianceModal(true); } }}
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
                    <View {...carouselPanResponder.panHandlers} style={{ position: 'relative' }}>
                      <ScrollView
                        ref={catScrollRef}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        scrollEventThrottle={16}
                        scrollEnabled={catScrollEnabled}
                        onScroll={(e) => setCatScrollX(e.nativeEvent.contentOffset.x)}
                        style={{ flex: 1 }}
                      >
                        <View style={{ flexDirection: 'column', gap: 10, paddingVertical: 2 }}>
                          <View style={{ flexDirection: 'row', gap: 10 }}>
                            {row1.map((cat, i) => renderCard(cat, i))}
                          </View>
                          <View style={{ flexDirection: 'row', gap: 10 }}>
                            {row2.map((cat, i) => renderCard(cat, mid + i))}
                          </View>
                        </View>
                      </ScrollView>
                      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, justifyContent: 'center' }}>
                        <TouchableOpacity
                          onPress={() => catScrollRef.current?.scrollTo({ x: Math.max(0, catScrollX - scrollAmt), animated: true })}
                          style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, elevation: 4, opacity: catScrollX <= 0 ? 0.35 : 1 }}
                        >
                          <Ionicons name="chevron-back" size={15} color={Colors.textPrimary} />
                        </TouchableOpacity>
                      </View>
                      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, bottom: 0, right: 0, justifyContent: 'center' }}>
                        <TouchableOpacity
                          onPress={() => catScrollRef.current?.scrollTo({ x: catScrollX + scrollAmt, animated: true })}
                          style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, elevation: 4 }}
                        >
                          <Ionicons name="chevron-forward" size={15} color={Colors.textPrimary} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })()}
              </View>

              {/* Vendor Directory — right of carousel */}
              <View style={{ width: 210 }}>
                <View style={{ backgroundColor: Colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: Colors.border }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <Ionicons name="people-outline" size={16} color={Colors.vendorCardBorder} />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginLeft: 6 }}>Vendor Directory</Text>
                    <TouchableOpacity onPress={() => setShowVendorDirectory(true)}>
                      <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>View All →</Text>
                    </TouchableOpacity>
                  </View>
                  {vendors.length === 0 ? (
                    <Text style={{ color: Colors.textMuted, textAlign: 'center', paddingVertical: 14, fontSize: 12 }}>No vendors yet</Text>
                  ) : (
                    <ScrollView showsVerticalScrollIndicator nestedScrollEnabled style={{ maxHeight: 260 }}>
                      {vendors.slice(0, 8).map((vendor) => (
                        <TouchableOpacity
                          key={vendor.id}
                          onPress={() => setSelectedVendor(vendor)}
                          activeOpacity={0.75}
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
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                  <TouchableOpacity
                    onPress={() => setShowAddVendor(true)}
                    style={{ marginTop: 12, paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 }}
                  >
                    <Ionicons name="add" size={14} color={Colors.textSecondary} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary }}>Add Vendor</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Tables — width matches carousel area, blank space below Vendor Directory */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1, gap: 14 }}>

              <View>

                {/* Recurring Bills */}
                <View style={{ marginBottom: 14, backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 10 }}>
                    <Ionicons name="calendar-outline" size={17} color={Colors.accentBlue} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Recurring Bills</Text>
                    </View>
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: Colors.border, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: Colors.background, maxWidth: 160 }}>
                      <Ionicons name="search-outline" size={12} color={Colors.textMuted} />
                      <TextInput value={billSearch} onChangeText={setBillSearch} placeholder="Search bills..." placeholderTextColor={Colors.textMuted} style={{ flex: 1, fontSize: 12, color: Colors.textPrimary }} />
                      {billSearch.length > 0 && <TouchableOpacity onPress={() => setBillSearch('')}><Ionicons name="close-circle" size={11} color={Colors.textMuted} /></TouchableOpacity>}
                    </View>
                    <TouchableOpacity onPress={() => setShowBillFilter(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7, borderWidth: 1, borderColor: billFilters.monthFilter ? Colors.primary : Colors.border, backgroundColor: billFilters.monthFilter ? Colors.primaryLight : Colors.background }}>
                      <Ionicons name="filter-outline" size={12} color={billFilters.monthFilter ? Colors.primary : Colors.textSecondary} />
                      <Text style={{ fontSize: 11, fontWeight: '600', color: billFilters.monthFilter ? Colors.primary : Colors.textSecondary }}>Filter</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setShowAddBill(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 7 }}>
                      <Ionicons name="add" size={14} color="white" />
                      <Text style={{ fontSize: 12, color: 'white', fontWeight: '700' }}>Add</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, backgroundColor: Colors.background, gap: 6 }}>
                    <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
                      {([{ label: 'BILL', flex: 1.2, key: 'bill' }, { label: 'VENDOR', flex: 1.0, key: 'vendor' }, { label: 'FREQUENCY', flex: 0.8, key: 'frequency' }, { label: 'NEXT DUE', flex: 1.0, key: 'nextdue' }, { label: 'AMOUNT', flex: 0.8, key: 'amount' }, { label: 'NOTES', flex: 1.0, key: null }] as {label:string,flex:number,key:string|null}[]).map(col => (
                        <TouchableOpacity key={col.label} style={{ flex: col.flex, flexDirection: 'row', alignItems: 'center', gap: 2 }} onPress={() => col.key && handleBillSort(col.key)} disabled={!col.key}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: billSortCol === col.key ? Colors.primary : Colors.textSecondary, letterSpacing: 0.4 }}>{col.label}</Text>
                          {col.key && billSortCol === col.key && <Ionicons name={billSortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={9} color={Colors.primary} />}
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={{ width: 44 }}><Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.4 }}>PHOTO</Text></View>
                    <View style={{ width: 32 }} />
                  </View>
                  {filteredBills.slice(0, 5).map((bill: any, index: number) => {
                    const nextDue = bill.next_due_date ?? bill.nextDueDate;
                    const billPhotoList = photosByBillId[bill.id] ?? [];
                    const handleDeleteBill = () => setDeleteConfirm({
                      message: `Are you sure you want to delete "${bill.name}"?`,
                      onConfirm: async () => {
                        setDeleteConfirm(null);
                        try { await deleteBill(bill.id); }
                        catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); }
                      },
                    });
                    return (
                      <View key={bill.id} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: index % 2 === 0 ? Colors.card : Colors.rowAlt, gap: 6 }}>
                        <TouchableOpacity onPress={() => { setSelectedBill(bill); setShowBillDetail(true); }} activeOpacity={0.7} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={{ flex: 1.2, fontSize: 13, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{bill.name}</Text>
                          <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary }} numberOfLines={1}>{(bill.vendor_name ?? bill.vendorName) ?? '—'}</Text>
                          <View style={{ flex: 0.8 }}>
                            <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, alignSelf: 'flex-start' }}>
                              <Text style={{ fontSize: 11, color: Colors.textSecondary, fontWeight: '600', textTransform: 'capitalize' }}>{bill.frequency ?? 'Monthly'}</Text>
                            </View>
                          </View>
                          <Text style={{ flex: 1.0, fontSize: 12, color: Colors.textSecondary }}>{nextDue ? new Date(nextDue).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</Text>
                          <Text style={{ flex: 0.8, fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>${Number(bill.amount ?? 0).toFixed(2)}</Text>
                          <Text style={{ flex: 1.0, fontSize: 11, color: Colors.textSecondary, paddingRight: 4 }} numberOfLines={1}>{((bill as any).notes ?? '') || '—'}</Text>
                        </TouchableOpacity>
                        <View style={{ width: 44, alignItems: 'center', justifyContent: 'center' }}>
                          {billPhotoList.length > 0 ? (
                            <TouchableOpacity onPress={() => setPhotoViewerState({ photos: billPhotoList, index: 0 })} style={{ position: 'relative' }}>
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
                        <TouchableOpacity onPress={handleDeleteBill} style={{ width: 32, alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                  {filteredBills.length === 0 && <View style={{ padding: 20, alignItems: 'center' }}><Text style={{ fontSize: 13, color: Colors.textMuted }}>No recurring bills added yet</Text></View>}
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background }}>
                    <View style={{ flex: 1 }}>
                      <TouchableOpacity onPress={() => setShowBillsViewAll(true)}>
                        <Text style={{ fontSize: 14, color: Colors.primary, fontWeight: '800' }}>View All →</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primary }}>Total: ${filteredBillsTotal.toFixed(2)}</Text>
                    <View style={{ flex: 1 }} />
                  </View>
                </View>

                {/* Repair and Maintenance */}
                <View style={{ backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 10 }}>
                    <Ionicons name="construct-outline" size={17} color={Colors.accentOrange} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Repair and Maintenance</Text>
                      <Text style={{ fontSize: 10, color: Colors.textMuted }}>
                        All transactions · this year · {repairs.filter(r => { const d = r.date ? new Date(r.date) : null; return d && d.getFullYear() === currentYear; }).length} entries
                      </Text>
                    </View>
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: Colors.border, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: Colors.background, maxWidth: 160 }}>
                      <Ionicons name="search-outline" size={12} color={Colors.textMuted} />
                      <TextInput value={repairSearch} onChangeText={setRepairSearch} placeholder="Search transaction..." placeholderTextColor={Colors.textMuted} style={{ flex: 1, fontSize: 12, color: Colors.textPrimary }} />
                      {repairSearch.length > 0 && <TouchableOpacity onPress={() => setRepairSearch('')}><Ionicons name="close-circle" size={11} color={Colors.textMuted} /></TouchableOpacity>}
                    </View>
                    <TouchableOpacity onPress={() => setShowRepairFilter(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7, borderWidth: 1, borderColor: repairFilters.categoryFilter ? Colors.primary : Colors.border }}>
                      <Ionicons name="filter-outline" size={12} color={repairFilters.categoryFilter ? Colors.primary : Colors.textSecondary} />
                      <Text style={{ fontSize: 11, fontWeight: '600', color: repairFilters.categoryFilter ? Colors.primary : Colors.textSecondary }}>Filter</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setShowAddRepair(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 7 }}>
                      <Ionicons name="add" size={14} color="white" />
                      <Text style={{ fontSize: 12, color: 'white', fontWeight: '700' }}>Add</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Type filter tabs */}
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

                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, backgroundColor: Colors.card, gap: 6 }}>
                    <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
                      {([{ label: 'ITEM / DESCRIPTION', flex: 1.3, key: 'repair' }, { label: 'TYPE', flex: 0.7, key: null }, { label: 'CATEGORY', flex: 0.9, key: 'category' }, { label: 'VENDOR', flex: 0.9, key: 'vendor' }, { label: 'DATE', flex: 0.9, key: 'date' }, { label: 'AMOUNT', flex: 0.8, key: 'amount' }, { label: 'NOTES', flex: 1.0, key: null }] as {label:string,flex:number,key:string|null}[]).map(col => (
                        <TouchableOpacity key={col.label} style={{ flex: col.flex, flexDirection: 'row', alignItems: 'center', gap: 2 }} onPress={() => col.key && handleRepairSort(col.key)} disabled={!col.key}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: repairSortCol === col.key ? Colors.primary : Colors.textSecondary, letterSpacing: 0.3 }}>{col.label}</Text>
                          {col.key && repairSortCol === col.key && <Ionicons name={repairSortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={9} color={Colors.primary} />}
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={{ width: 44 }}><Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.4 }}>PHOTO</Text></View>
                    <View style={{ width: 32 }} />
                  </View>
                  {filteredRepairs.slice(0, 8).map((repair: any, index: number) => {
                    const matchingCategory = categories.find(c => c.id === ((repair as any).category_id ?? repair.categoryId));
                    const rt = (repair as any).repair_type ?? 'repair';
                    const typeConfig = rt === 'service'
                      ? { label: 'Service', color: Colors.accentBlue, bg: '#EFF6FF' }
                      : rt === 'improvement'
                      ? { label: 'Improve', color: Colors.accentPurple, bg: '#F5F3FF' }
                      : { label: 'Repair', color: Colors.accentOrange, bg: '#FFF7ED' };
                    const handleDeleteRepair = () => setDeleteConfirm({
                      message: `Are you sure you want to delete "${repair.title}"?`,
                      onConfirm: async () => {
                        setDeleteConfirm(null);
                        try { await deleteRepair(repair.id); }
                        catch (err: any) { Alert.alert('Error', err?.message ?? 'Failed to delete'); }
                      },
                    });
                    return (
                      <View key={repair.id} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: index % 2 === 0 ? Colors.card : Colors.rowAlt, gap: 6 }}>
                        <TouchableOpacity onPress={() => { setSelectedRepair(repair); setShowRepairDetail(true); }} activeOpacity={0.7} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={{ flex: 1.3, fontSize: 12, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{repair.title}</Text>
                          <View style={{ flex: 0.7 }}>
                            <View style={{ backgroundColor: typeConfig.bg, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 20, alignSelf: 'flex-start' }}>
                              <Text style={{ fontSize: 10, color: typeConfig.color, fontWeight: '700' }}>{typeConfig.label}</Text>
                            </View>
                          </View>
                          <View style={{ flex: 0.9, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            {matchingCategory && <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: matchingCategory.color ?? Colors.textMuted }} />}
                            <Text style={{ fontSize: 11, color: Colors.textSecondary, flex: 1 }} numberOfLines={1}>{matchingCategory?.name ?? 'General'}</Text>
                          </View>
                          <Text style={{ flex: 0.9, fontSize: 11, color: Colors.textSecondary }} numberOfLines={1}>
                            {(repair.vendor_name ?? repair.vendorName) ?? 'Self-Done'}
                          </Text>
                          <Text style={{ flex: 0.9, fontSize: 11, color: Colors.textSecondary }}>{repair.date ? new Date(repair.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</Text>
                          <Text style={{ flex: 0.8, fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>${Number(repair.cost ?? 0).toFixed(2)}</Text>
                          <Text style={{ flex: 1.0, fontSize: 11, color: Colors.textSecondary, paddingRight: 4 }} numberOfLines={1}>{((repair as any).notes ?? '') || '—'}</Text>
                        </TouchableOpacity>
                        <View style={{ width: 44, alignItems: 'center', justifyContent: 'center' }}>
                          {(() => {
                            const rPhotos = photosByRepairId[repair.id] ?? [];
                            return rPhotos.length > 0 ? (
                              <TouchableOpacity onPress={() => setPhotoViewerState({ photos: rPhotos, index: 0 })} style={{ position: 'relative' }}>
                                <Image source={{ uri: rPhotos[0] }} style={{ width: 34, height: 34, borderRadius: 5, backgroundColor: Colors.border }} resizeMode="cover" />
                                {rPhotos.length > 1 && (
                                  <View style={{ position: 'absolute', bottom: -3, right: -3, backgroundColor: Colors.primary, borderRadius: 7, minWidth: 14, height: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                                    <Text style={{ fontSize: 8, color: Colors.white, fontWeight: '700' }}>+{rPhotos.length - 1}</Text>
                                  </View>
                                )}
                              </TouchableOpacity>
                            ) : <Ionicons name="camera-outline" size={13} color={Colors.border} />;
                          })()}
                        </View>
                        <TouchableOpacity onPress={handleDeleteRepair} style={{ width: 32, alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                  {filteredRepairs.length === 0 && <View style={{ padding: 20, alignItems: 'center' }}><Text style={{ fontSize: 13, color: Colors.textMuted }}>No transactions added yet</Text></View>}
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background }}>
                    <View style={{ flex: 1 }}>
                      <TouchableOpacity onPress={() => setShowRepairsViewAll(true)}>
                        <Text style={{ fontSize: 14, color: Colors.primary, fontWeight: '800' }}>View All →</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primary }}>Filtered Total: ${filteredRepairsTotal.toFixed(2)}</Text>
                    <View style={{ flex: 1 }} />
                  </View>
                </View>

              </View>

              </View>
              <View style={{ width: 210 }} />
            </View>
          </View>

        </View>
      </ScrollView>

      {/* Ghost card floating during drag */}
      {dragActiveCatId && (() => {
        const ghostCat = categories.find(c => c.id === dragActiveCatId);
        if (!ghostCat) return null;
        const catCardWidth = width >= 1200 ? 170 : width >= 900 ? 158 : 148;
        const flatIdx = catOrderIds.indexOf(ghostCat.id);
        const BUTTON_COLORS = ['#1D4ED8', '#0F766E', '#6D28D9'];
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

      <AddReminderModal visible={showAddReminder} onClose={() => setShowAddReminder(false)} />
      <AddCategoryModal visible={showAddCategory} onClose={() => setShowAddCategory(false)} />
      <AddBillModal visible={showAddBill} onClose={() => setShowAddBill(false)} />
      <AddRepairModal visible={showAddRepair} onClose={() => setShowAddRepair(false)} />
      <AddVendorModal visible={showAddVendor} onClose={() => setShowAddVendor(false)} />
      <VendorDetailModal visible={selectedVendor !== null} vendor={selectedVendor} onClose={() => setSelectedVendor(null)} />
      <VendorDirectoryModal
        visible={showVendorDirectory}
        onClose={() => setShowVendorDirectory(false)}
        onAddVendor={() => setShowAddVendor(true)}
        onSelectVendor={(v) => setSelectedVendor(v)}
      />
      <ApplianceModal visible={showApplianceModal} categoryId={applianceCategoryId} onClose={() => { setShowApplianceModal(false); setApplianceCategoryId(null); }} />
      <BillDetailModal visible={showBillDetail} bill={selectedBill} onClose={() => { setShowBillDetail(false); setSelectedBill(null); }} />
      <RepairDetailModal visible={showRepairDetail} repair={selectedRepair} onClose={() => { setShowRepairDetail(false); setSelectedRepair(null); }} />
      <BillFilterModal visible={showBillFilter} current={billFilters} onApply={setBillFilters} onClose={() => setShowBillFilter(false)} />
      <RepairFilterModal visible={showRepairFilter} current={repairFilters} onApply={setRepairFilters} onClose={() => setShowRepairFilter(false)} />
      <BillsViewAllModal visible={showBillsViewAll} onClose={() => setShowBillsViewAll(false)} />
      <RepairsViewAllModal visible={showRepairsViewAll} onClose={() => setShowRepairsViewAll(false)} />

      {photoViewerState && (
        <PhotoViewerModal photos={photoViewerState.photos} initialIndex={photoViewerState.index} onClose={() => setPhotoViewerState(null)} />
      )}

      <ConfirmDeleteModal
        visible={deleteConfirm !== null}
        message={deleteConfirm?.message ?? ''}
        onConfirm={deleteConfirm?.onConfirm ?? (() => {})}
        onCancel={() => setDeleteConfirm(null)}
      />

      {/* Add Note Modal */}
      <Modal visible={showAddNote} animationType="fade" transparent onRequestClose={() => setShowAddNote(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, padding: 20, width: '100%', maxWidth: 420 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>New Note</Text>
              <TouchableOpacity onPress={() => setShowAddNote(false)}>
                <Ionicons name="close" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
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
              style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: Colors.textPrimary, minHeight: 90, textAlignVertical: 'top', marginBottom: 16 }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={() => setShowAddNote(false)} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleAddNote} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: Colors.primary, alignItems: 'center', opacity: newNoteContent.trim() ? 1 : 0.5 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: 'white' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Note Modal */}
      <Modal visible={editingNote !== null} animationType="fade" transparent onRequestClose={() => setEditingNote(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, padding: 20, width: '100%', maxWidth: 420 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>Edit Note</Text>
              <TouchableOpacity onPress={() => { if (editingNote) { deleteNote(editingNote.id); setEditingNote(null); } }} style={{ marginRight: 12 }}>
                <Ionicons name="trash-outline" size={20} color="#EF4444" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingNote(null)}>
                <Ionicons name="close" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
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
              style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: Colors.textPrimary, minHeight: 90, textAlignVertical: 'top', marginBottom: 16 }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={() => setEditingNote(null)} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleEditNote} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: Colors.primary, alignItems: 'center', opacity: editNoteContent.trim() ? 1 : 0.5 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: 'white' }}>Save</Text>
              </TouchableOpacity>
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
                      <Text key={idx} style={{ fontSize: 10, color: '#9CA3AF' }}>{v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`}</Text>
                    ));
                  })()}
                </View>
                <View style={{ flex: 1, position: 'relative' }}>
                  {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => (
                    <View key={i} style={{ position: 'absolute', top: `${frac * 80}%` as `${number}%`, left: 0, right: 0, height: 0.5, backgroundColor: '#E5E7EB' }} />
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
                            <View style={{ width: '80%', height: `${hp}%` as `${number}%`, backgroundColor: isSel ? '#1E40AF' : i === cm ? '#1A5C38' : '#93C5FD', borderTopLeftRadius: 5, borderTopRightRadius: 5, opacity: selectedBarMonth !== null && !isSel ? 0.45 : 1 }} />
                            <Text style={{ fontSize: 9, color: isSel ? '#1E40AF' : '#9CA3AF', marginTop: 5, fontWeight: isSel ? '700' : '400' }}>{m}</Text>
                          </TouchableOpacity>
                        );
                      });
                    })()}
                  </View>
                  {selectedBarMonth !== null && (
                    <View style={{ position: 'absolute', top: 4, left: 4, right: 4, backgroundColor: 'rgba(17,24,39,0.92)', borderRadius: 10, padding: 12, zIndex: 10 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{CHART_MONTHS[selectedBarMonth]} {currentYear}</Text>
                        <Text style={{ color: '#60A5FA', fontWeight: '800', fontSize: 13 }}>${monthlyChartData[selectedBarMonth].total.toLocaleString()}</Text>
                      </View>
                      <View style={{ height: 0.5, backgroundColor: 'rgba(255,255,255,0.15)', marginBottom: 6 }} />
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={{ color: '#93C5FD', fontSize: 12 }}>Recurring Bills</Text>
                        <Text style={{ color: '#93C5FD', fontSize: 12, fontWeight: '700' }}>${monthlyChartData[selectedBarMonth].bills.toLocaleString()}</Text>
                      </View>
                      {Object.entries(monthlyChartData[selectedBarMonth].byCategory).map(([cat, amt]) => (
                        <View key={cat} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text style={{ color: '#FCA5A5', fontSize: 12 }}>{cat}</Text>
                          <Text style={{ color: '#FCA5A5', fontSize: 12, fontWeight: '700' }}>${(amt as number).toLocaleString()}</Text>
                        </View>
                      ))}
                      {Object.keys(monthlyChartData[selectedBarMonth].byCategory).length === 0 && (
                        <Text style={{ color: '#9CA3AF', fontSize: 11, fontStyle: 'italic' }}>No repairs this month</Text>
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
