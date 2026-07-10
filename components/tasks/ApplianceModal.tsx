import { useState, useEffect } from 'react';
import {
  View, Text, Modal, TouchableOpacity, ScrollView,
  TextInput, useWindowDimensions, Alert, ActivityIndicator, Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors, SubcategoryColors } from '../../constants';
import CardRow from '../CardRow';
import {
  useApplianceStore,
  useCategoryStore,
  usePropertyStore,
  useRepairStore,
  useRepairPhotosStore,
  useAssetStore,
} from '../../stores';
import { supabase } from '../../lib/supabase';
import AddApplianceModal from './AddApplianceModal';
import ScanPhotoModal, { type ScanExtractedFields } from './ScanPhotoModal';
import AddRepairModal from '../finance/AddRepairModal';
import RepairDetailModal from '../finance/RepairDetailModal';

const SUBCATEGORY_ICONS: Record<string, string> = {
  // Appliances
  Refrigerator: 'thermometer-outline', Oven: 'flame-outline', Microwave: 'radio-outline',
  Washer: 'water-outline', Dryer: 'sunny-outline', Dishwasher: 'sparkles-outline',
  Cooktop: 'flame-outline', Chimney: 'cloud-outline', 'Wine Cooler': 'wine-outline', 'Ice Maker': 'snow-outline',
  // HVAC
  'Central Air Conditioner': 'snow-outline', Furnace: 'flame-outline', 'Heat Pump': 'sync-outline',
  'Air Purifier': 'sparkles-outline', Thermostat: 'thermometer-outline',
  // Lawn / Garden
  'Lawn Mower': 'cut-outline', 'Lawn Trimmer': 'cut-outline', 'Sprinkler System': 'water-outline',
  'Garden Tools': 'hammer-outline', 'Outdoor Furniture': 'bed-outline',
  // Plumbing
  'Water Heaters': 'thermometer-outline', Faucets: 'water-outline', Toilets: 'water-outline',
  Sinks: 'water-outline', 'Garbage Disposals': 'trash-outline', 'Pipes & Drains': 'git-network-outline', 'Sump Pumps': 'arrow-down-circle-outline',
  // Electrical
  'Electrical Panel': 'server-outline', 'Outlets & Switches': 'power-outline', Lighting: 'bulb-outline',
  'Circuit Breakers': 'git-network-outline', 'Ceiling Fans': 'sync-outline', 'Smoke Detectors': 'alert-circle-outline', 'Surge Protectors': 'shield-outline',
  // Security / Camera
  Cameras: 'camera-outline', 'Doorbell Cameras': 'videocam-outline', 'Security System': 'shield-checkmark-outline',
  'Smart Locks': 'lock-closed-outline', 'Motion Sensors': 'walk-outline', 'Keypad / Control Panel': 'apps-outline', 'Window Sensors': 'tablet-landscape-outline',
  // Pool / Spa
  'Pool Pump': 'refresh-outline', 'Pool Filter': 'filter-outline', Heater: 'flame-outline',
  Chlorinator: 'flask-outline', 'Pool Lights': 'bulb-outline', Spa: 'sparkles-outline', 'Pool Cleaner': 'brush-outline',
  // Garage
  'Garage Door Opener': 'home-outline', 'Garage Door': 'home-outline', 'Springs & Cables': 'link-outline',
  'Sensors & Remotes': 'radio-outline', 'Storage Systems': 'cube-outline', Flooring: 'layers-outline',
  // Interior / Exterior
  Doors: 'home-outline', Windows: 'tablet-landscape-outline', 'Walls & Ceilings': 'layers-outline',
  Paint: 'color-palette-outline', 'Decks & Patios': 'home-outline', Fences: 'git-network-outline',
  // Cleaning
  'Vacuum Cleaners': 'filter-outline', 'Carpet Cleaners': 'brush-outline', 'Pressure Washers': 'water-outline',
  'Air Purifiers': 'sparkles-outline', 'Robot Cleaners': 'phone-portrait-outline', 'Brooms & Mops': 'construct-outline', 'Other Cleaning Tools': 'construct-outline',
  // Pest Control
  Indoor: 'home-outline', Outdoor: 'leaf-outline', Structural: 'construct-outline',
  // Periodic Inspection
  'HVAC Filter Change': 'snow-outline', 'Water Filter Replacement': 'water-outline', 'Dryer Vent Cleaning': 'sunny-outline',
  'Pest Control': 'bug-outline', 'Lawn Maintenance': 'leaf-outline', 'HVAC Service': 'construct-outline',
  'Water Heater Flush': 'thermometer-outline', 'Termite Inspection': 'search-outline',
  // Miscellaneous
  Ladders: 'reorder-four-outline', 'Toolbox / Tools': 'construct-outline', Generators: 'battery-charging-outline',
  Workbenches: 'hammer-outline', Shelving: 'layers-outline', 'Safety Equipment': 'shield-outline', 'Other Items': 'ellipsis-horizontal-circle-outline',
};

// Default expected lifespan (years) by subcategory name
const DEFAULT_LIFE_YEARS: Record<string, number> = {
  // Appliances
  Refrigerator: 13, Oven: 15, Microwave: 9, Washer: 10, Dryer: 13,
  Dishwasher: 9, Cooktop: 15, Chimney: 30, 'Wine Cooler': 10, 'Ice Maker': 10,
  // HVAC
  'Central Air Conditioner': 15, Furnace: 20, 'Heat Pump': 15,
  'Air Purifier': 10, Thermostat: 10,
  // Lawn / Garden
  'Lawn Mower': 10, 'Lawn Trimmer': 8, 'Sprinkler System': 20,
  'Garden Tools': 15, 'Outdoor Furniture': 10,
  // Plumbing
  'Water Heaters': 12, Faucets: 20, Toilets: 50,
  Sinks: 25, 'Garbage Disposals': 12, 'Pipes & Drains': 50, 'Sump Pumps': 10,
  // Electrical
  'Electrical Panel': 25, 'Outlets & Switches': 15, Lighting: 10,
  'Circuit Breakers': 25, 'Ceiling Fans': 15, 'Smoke Detectors': 10, 'Surge Protectors': 5,
  // Security
  Cameras: 7, 'Doorbell Cameras': 7, 'Security System': 10,
  'Smart Locks': 8, 'Motion Sensors': 10, 'Keypad / Control Panel': 10, 'Window Sensors': 10,
  // Garage
  'Garage Door Opener': 12, 'Garage Door': 30, 'Springs & Cables': 7,
  'Sensors & Remotes': 10, 'Storage Systems': 20, Flooring: 20,
  // Pool / Spa
  'Pool Pump': 10, 'Pool Filter': 8, Heater: 10,
  Chlorinator: 7, 'Pool Lights': 8, Spa: 15, 'Pool Cleaner': 5,
};

const OVERVIEW_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'attention', label: 'Needs attention' },
  { key: 'warranty', label: 'In warranty' },
] as const;
type OverviewFilter = typeof OVERVIEW_FILTERS[number]['key'];

type Props = { visible: boolean; categoryId: string | null; onClose: () => void; screenMode?: boolean; };

// ─ Edit appliance field state ─
type EditFields = {
  name: string; brand: string; modelNumber: string; serialNumber: string;
  manufacturer: string; purchaseDate: string; purchasePrice: string;
  warrantyExpiry: string; location: string; notes: string;
};

export default function ApplianceModal({ visible, categoryId, onClose, screenMode = false }: Props) {
  const { width, height } = useWindowDimensions();
  const isWide = width >= 768;

  const { categories } = useCategoryStore();
  const { selectedPropertyId } = usePropertyStore();
  const {
    subcategories, appliances, applianceTasks, applianceMedia,
    fetchSubcategories, fetchAppliances, fetchApplianceTasks, fetchApplianceMedia,
    seedDefaultSubcategories, addSubcategory, updateSubcategory, deleteSubcategory,
    updateAppliance, deleteAppliance, updateApplianceTaskStatus, deleteApplianceTask,
    addApplianceMedia, deleteApplianceMedia,
  } = useApplianceStore();
  const { repairs, fetchRepairs } = useRepairStore();
  const { photosByRepairId } = useRepairPhotosStore();

  // ── Core state
  const [selectedApplianceId, setSelectedApplianceId] = useState<string | null>(null);

  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [allCollapsed, setAllCollapsed] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  // ── Appliance add
  const [showAddAppliance, setShowAddAppliance] = useState(false);
  const [addSubcategoryId, setAddSubcategoryId] = useState<string | null>(null);

  // ── Scan / log service
  const [showScan, setShowScan] = useState(false);
  const [scanFillCount, setScanFillCount] = useState(0);
  const [showLogService, setShowLogService] = useState(false);
  const [selectedRepair, setSelectedRepair] = useState<any>(null);
  const [showRepairDetail, setShowRepairDetail] = useState(false);
  const [repairTypeFilter, setRepairTypeFilter] = useState<'all' | 'repair' | 'service' | 'improvement'>('all');

  // ── Subcategory CRUD
  const [showAddSub, setShowAddSub] = useState(false);
  const [newSubName, setNewSubName] = useState('');
  const [addSubLoading, setAddSubLoading] = useState(false);
  const [openSubMenu, setOpenSubMenu] = useState<string | null>(null);   // sub.id whose menu is open
  const [editSubId, setEditSubId] = useState<string | null>(null);       // sub being renamed
  const [editSubName, setEditSubName] = useState('');
  const [editSubLoading, setEditSubLoading] = useState(false);

  // ── Appliance context menu (3-dot)
  const [openApplianceMenu, setOpenApplianceMenu] = useState<string | null>(null);
  const [renameApplianceId, setRenameApplianceId] = useState<string | null>(null);
  const [renameApplianceName, setRenameApplianceName] = useState('');
  const [renameApplianceLoading, setRenameApplianceLoading] = useState(false);

  // ── Appliance edit (inline)
  const [editMode, setEditMode] = useState(false);
  const [editFields, setEditFields] = useState<EditFields>({
    name: '', brand: '', modelNumber: '', serialNumber: '',
    manufacturer: '', purchaseDate: '', purchasePrice: '',
    warrantyExpiry: '', location: '', notes: '',
  });
  const [editSaving, setEditSaving] = useState(false);

  // ── Overview mode
  const [viewMode, setViewMode] = useState<'overview' | 'tree'>('overview');
  const [overviewFilter, setOverviewFilter] = useState<OverviewFilter>('all');
  const [overviewSortCol, setOverviewSortCol] = useState<string | null>(null);
  const [overviewSortDir, setOverviewSortDir] = useState<'asc' | 'desc'>('asc');
  const [overviewDeleteTarget, setOverviewDeleteTarget] = useState<any>(null);

  const { assets } = useAssetStore();

  const category = categories.find(c => c.id === categoryId);

  // Assets from the lifecycle tracker that belong to this category
  const categoryAssets = assets.filter(a => {
    const ac = a.category.toLowerCase();
    const cn = (category?.name ?? '').toLowerCase();
    return ac === cn || cn.includes(ac) || ac.includes(cn);
  });

  useEffect(() => {
    if (!visible || !selectedPropertyId || !categoryId) return;
    const init = async () => {
      await fetchSubcategories(selectedPropertyId);
      await fetchAppliances(selectedPropertyId);
      await fetchApplianceTasks(selectedPropertyId);
      await fetchRepairs(selectedPropertyId);
      const { data: { session } } = await supabase.auth.getSession();
      if (session) await seedDefaultSubcategories(categoryId, selectedPropertyId, session.user.id, category?.name ?? '');
    };
    init();
  }, [visible, selectedPropertyId, categoryId]);

  useEffect(() => {
    if (selectedApplianceId) fetchApplianceMedia(selectedApplianceId);
  }, [selectedApplianceId]);

  // Cancel edit mode when appliance changes
  useEffect(() => { setEditMode(false); setScanFillCount(0); }, [selectedApplianceId]);

  // ── Derived data
  const catSubcategories = subcategories.filter(s => {
    const sCatId = (s as any).category_id ?? s.categoryId;
    return sCatId === categoryId;
  });
  const applianceSubIds = new Set(appliances.map(a => (a as any).subcategory_id ?? a.subcategoryId).filter(Boolean));
  const subcatsByName = new Map<string, typeof catSubcategories[0]>();
  for (const sub of catSubcategories) {
    const existing = subcatsByName.get(sub.name);
    if (!existing || applianceSubIds.has(sub.id)) subcatsByName.set(sub.name, sub);
  }
  const displaySubcategories = Array.from(subcatsByName.values());

  const filteredAppliances = appliances.filter(a => {
    const subIds = catSubcategories.map(s => s.id);
    return subIds.includes((a as any).subcategory_id ?? a.subcategoryId);
  });

  const selectedAppliance = appliances.find(a => a.id === selectedApplianceId) as any;

  const tasksForSelected = applianceTasks.filter(t =>
    (t as any).appliance_id === selectedApplianceId || t.applianceId === selectedApplianceId
  );
  const mediaForSelected = applianceMedia.filter(m =>
    (m as any).appliance_id === selectedApplianceId || m.applianceId === selectedApplianceId
  );
  const photosForSelected = mediaForSelected.filter(m => m.type === 'photo');
  const docsForSelected = mediaForSelected.filter(m => m.type === 'receipt' || m.type === 'manual');

  const categoryRepairs = repairs.filter(r => {
    const repCatId = (r as any).category_id ?? (r as any).categoryId ?? r.categoryId;
    return repCatId === categoryId;
  });
  const filteredCategoryRepairs = repairTypeFilter === 'all'
    ? categoryRepairs
    : categoryRepairs.filter(r => {
        const rt = (r as any).repair_type;
        return repairTypeFilter === 'repair' ? (!rt || rt === 'repair') : rt === repairTypeFilter;
      });

  // ── Helpers
  const getWarrantyStatus = (a: any) => {
    const exp = a?.warranty_expiry ?? a?.warrantyExpiry;
    if (!exp) return { label: 'Active', color: Colors.success };
    const days = Math.ceil((new Date(exp).getTime() - Date.now()) / 86400000);
    if (days < 0) return { label: 'Warranty Expired', color: Colors.danger };
    if (days <= 60) return { label: 'Expiring Soon', color: Colors.warning };
    return { label: 'In warranty', color: Colors.success };
  };

  const fmtDate = (d?: string) =>
    d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  const daysText = (due?: string) => {
    if (!due) return '';
    const d = Math.ceil((new Date(due).getTime() - Date.now()) / 86400000);
    if (d < 0) return `${Math.abs(d)}d overdue`;
    if (d === 0) return 'today';
    if (d < 7) return `in ${d} days`;
    if (d < 30) return `in ${Math.round(d / 7)} wk${Math.round(d / 7) !== 1 ? 's' : ''}`;
    return `in ${Math.round(d / 30)} mo`;
  };

  const taskDateColor = (task: any) => {
    const due = (task as any).next_due_date ?? task.nextDueDate;
    if (!due) return Colors.textMuted;
    const d = Math.ceil((new Date(due).getTime() - Date.now()) / 86400000);
    if (d < 0) return Colors.danger;
    if (d <= 14) return Colors.warning;
    return Colors.textSecondary;
  };

  const repairTypeConfig = (rt: string) => {
    if (rt === 'service') return { label: 'Service', color: Colors.accentBlue, bg: Colors.accentBlueBg2 };
    if (rt === 'improvement') return { label: 'Improve', color: Colors.accentPurple, bg: Colors.accentPurpleBg };
    return { label: 'Repair', color: Colors.accentOrange, bg: Colors.accentOrangeBg };
  };

  const toggleGroup = (id: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ── Subcategory actions
  const handleAddSubcategory = async () => {
    if (!newSubName.trim() || !selectedPropertyId || !categoryId) return;
    setAddSubLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      await addSubcategory({
        categoryId, propertyId: selectedPropertyId, userId: session.user.id,
        name: newSubName.trim(), icon: 'cube-outline', isDefault: false,
      });
      setNewSubName(''); setShowAddSub(false);
    } catch { Alert.alert('Error', 'Could not add subcategory.'); }
    finally { setAddSubLoading(false); }
  };

  const handleRenameSubcategory = async () => {
    if (!editSubId || !editSubName.trim()) return;
    setEditSubLoading(true);
    try {
      await updateSubcategory(editSubId, editSubName.trim());
      setEditSubId(null); setEditSubName('');
    } catch { Alert.alert('Error', 'Could not rename subcategory.'); }
    finally { setEditSubLoading(false); }
  };

  const handleDeleteSubcategory = (subId: string, subName: string) => {
    const appsInSub = appliances.filter(a => (a as any).subcategory_id === subId || a.subcategoryId === subId);
    const msg = appsInSub.length > 0
      ? `Delete "${subName}" and its ${appsInSub.length} appliance${appsInSub.length !== 1 ? 's' : ''}? This cannot be undone.`
      : `Delete "${subName}"? This cannot be undone.`;
    Alert.alert('Delete Subcategory', msg, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await deleteSubcategory(subId);
          setOpenSubMenu(null);
        },
      },
    ]);
  };

  // ── Appliance actions
  const openEditMode = (a: any) => {
    setEditFields({
      name: a.name ?? '',
      brand: a.brand ?? '',
      modelNumber: (a as any).model_number ?? a.modelNumber ?? '',
      serialNumber: (a as any).serial_number ?? a.serialNumber ?? '',
      manufacturer: a.manufacturer ?? '',
      purchaseDate: (a as any).purchase_date ?? a.purchaseDate ?? '',
      purchasePrice: String((a as any).purchase_price ?? a.purchasePrice ?? ''),
      warrantyExpiry: (a as any).warranty_expiry ?? a.warrantyExpiry ?? '',
      location: a.location ?? '',
      notes: a.notes ?? '',
    });
    setEditMode(true);
  };

  const handleSaveAppliance = async () => {
    if (!selectedApplianceId || !editFields.name.trim()) return;
    setEditSaving(true);
    try {
      await updateAppliance(selectedApplianceId, {
        name: editFields.name.trim(),
        brand: editFields.brand.trim() || undefined,
        modelNumber: editFields.modelNumber.trim() || undefined,
        serialNumber: editFields.serialNumber.trim() || undefined,
        manufacturer: editFields.manufacturer.trim() || undefined,
        purchaseDate: editFields.purchaseDate || undefined,
        purchasePrice: editFields.purchasePrice ? parseFloat(editFields.purchasePrice) : undefined,
        warrantyExpiry: editFields.warrantyExpiry || undefined,
        location: editFields.location.trim() || undefined,
        notes: editFields.notes.trim() || undefined,
      });
      setEditMode(false);
    } catch { Alert.alert('Error', 'Could not save changes.'); }
    finally { setEditSaving(false); }
  };

  const handleDeleteAppliance = (applianceId: string) => {
    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            await deleteAppliance(applianceId);
            if (selectedApplianceId === applianceId) {
              setSelectedApplianceId(null);
              setShowDetail(false);
              setEditMode(false);
            }
          },
        },
      ]
    );
  };

  const handleRenameAppliance = async () => {
    if (!renameApplianceId || !renameApplianceName.trim()) return;
    setRenameApplianceLoading(true);
    try {
      await updateAppliance(renameApplianceId, { name: renameApplianceName.trim() });
      setRenameApplianceId(null); setRenameApplianceName('');
    } catch { Alert.alert('Error', 'Could not rename item.'); }
    finally { setRenameApplianceLoading(false); }
  };

  const handleDeleteTask = (taskId: string, taskName: string) => {
    Alert.alert('Delete Reminder', `Remove "${taskName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteApplianceTask(taskId) },
    ]);
  };

  // ── Media upload helpers
  const handleUploadPhoto = async () => {
    if (!selectedApplianceId) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission needed', 'Allow photo library access to upload photos.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8, base64: false });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await addApplianceMedia({
      applianceId: selectedApplianceId,
      userId: session.user.id,
      type: 'photo',
      url: asset.uri,
      filename: asset.uri.split('/').pop() ?? 'photo',
      fileSize: asset.fileSize ?? undefined,
    });
  };

  const handleUploadDocument = async () => {
    if (!selectedApplianceId) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission needed', 'Allow photo library access to upload documents.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8, base64: false });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await addApplianceMedia({
      applianceId: selectedApplianceId,
      userId: session.user.id,
      type: 'receipt',
      url: asset.uri,
      filename: asset.uri.split('/').pop() ?? 'document',
      fileSize: asset.fileSize ?? undefined,
    });
  };

  const handleDeleteMedia = (id: string, label: string) => {
    Alert.alert('Delete', `Remove "${label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteApplianceMedia(id) },
    ]);
  };

  const handleScanFilled = async (fields: ScanExtractedFields, count: number) => {
    if (!selectedApplianceId) return;
    await updateAppliance(selectedApplianceId, {
      name: fields.name, brand: fields.brand, modelNumber: fields.modelNumber,
      serialNumber: fields.serialNumber, manufacturer: fields.manufacturer,
      purchaseDate: fields.purchaseDate, warrantyExpiry: fields.warrantyExpiry,
      location: fields.location,
    });
    setScanFillCount(count);
    if (selectedPropertyId) await fetchAppliances(selectedPropertyId);
  };

  const handleClose = () => {
    setSelectedApplianceId(null); setShowDetail(false);
    setScanFillCount(0); setEditMode(false); setOpenSubMenu(null);
    setOpenApplianceMenu(null); setRenameApplianceId(null); setRenameApplianceName('');
    onClose();
  };

  // ── Overview helpers ──────────────────────────────────────────────────────

  function getApplianceMetrics(appliance: any, subcategoryName: string) {
    const currentYear = new Date().getFullYear();
    const purchaseDate = appliance.purchase_date ?? appliance.purchaseDate;
    const installedYear = purchaseDate ? new Date(purchaseDate).getFullYear() : null;
    const expectedLife = appliance.expected_life_years ?? appliance.expectedLifeYears
      ?? DEFAULT_LIFE_YEARS[subcategoryName] ?? null;
    if (!installedYear || !expectedLife) {
      return { remainingYears: null, healthPct: null, status: null, expectedLife, installedYear };
    }
    const remainingYears = installedYear + expectedLife - currentYear;
    const healthPct = Math.max(0, Math.min(1, remainingYears / expectedLife));
    let status: 'good' | 'monitor' | 'replace';
    if (healthPct > 0.33) status = 'good';
    else if (healthPct > 0.1) status = 'monitor';
    else status = 'replace';
    return { remainingYears, healthPct, status, expectedLife, installedYear };
  }

  function getNextServiceTask(applianceId: string) {
    const now = Date.now();
    const tasks = applianceTasks.filter(t => {
      const aid = (t as any).appliance_id ?? t.applianceId;
      const due = (t as any).next_due_date ?? t.nextDueDate;
      return aid === applianceId && t.status !== 'done' && !!due;
    });
    if (!tasks.length) return null;
    return tasks.sort((a, b) => {
      const da = new Date((a as any).next_due_date ?? a.nextDueDate ?? '').getTime();
      const db = new Date((b as any).next_due_date ?? b.nextDueDate ?? '').getTime();
      return da - db;
    })[0];
  }

  function getOverviewStatusConfig(status: 'good' | 'monitor' | 'replace' | null) {
    if (status === 'replace') return { label: 'Replace soon', color: Colors.danger, bg: Colors.dangerBg };
    if (status === 'monitor') return { label: 'Monitor', color: Colors.warning, bg: Colors.accentOrangeBg };
    return { label: 'Good', color: Colors.success, bg: Colors.successBg };
  }

  function getHealthBarColor(status: 'good' | 'monitor' | 'replace' | null) {
    if (status === 'replace') return Colors.danger;
    if (status === 'monitor') return Colors.warning;
    return Colors.success;
  }

  // ── OVERVIEW PANEL ────────────────────────────────────────────────────────
  const renderOverviewPanel = () => {
    // Apply filter
    const overviewAppliances = filteredAppliances.filter(a => {
      if (overviewFilter === 'all') return true;
      const sub = catSubcategories.find(s => s.id === ((a as any).subcategory_id ?? a.subcategoryId));
      const m = getApplianceMetrics(a, sub?.name ?? '');
      if (overviewFilter === 'attention') return m.status === 'replace' || m.status === 'monitor';
      if (overviewFilter === 'warranty') {
        const exp = (a as any).warranty_expiry ?? a.warrantyExpiry;
        return !!exp && new Date(exp) > new Date();
      }
      return true;
    });

    // Group by subcategory
    const grouped: Record<string, any[]> = {};
    overviewAppliances.forEach(a => {
      const sub = catSubcategories.find(s => s.id === ((a as any).subcategory_id ?? a.subcategoryId));
      const key = sub?.name ?? 'Other';
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(a);
    });

    // Sort within each group
    const sortedGroupKeys = Object.keys(grouped).sort((a, b) => a.localeCompare(b));

    function sortGroup(items: any[]): any[] {
      if (!overviewSortCol) return items;
      return [...items].sort((a, b) => {
        const subA = catSubcategories.find(s => s.id === ((a as any).subcategory_id ?? a.subcategoryId));
        const subB = catSubcategories.find(s => s.id === ((b as any).subcategory_id ?? b.subcategoryId));
        let va: any, vb: any;
        if (overviewSortCol === 'name') { va = a.name; vb = b.name; }
        else if (overviewSortCol === 'purchased') {
          va = (a as any).purchase_date ?? a.purchaseDate ?? '';
          vb = (b as any).purchase_date ?? b.purchaseDate ?? '';
        }
        else if (overviewSortCol === 'value') {
          va = Number((a as any).purchase_price ?? a.purchasePrice ?? 0);
          vb = Number((b as any).purchase_price ?? b.purchasePrice ?? 0);
        }
        else if (overviewSortCol === 'life') {
          va = getApplianceMetrics(a, subA?.name ?? '').remainingYears ?? -999;
          vb = getApplianceMetrics(b, subB?.name ?? '').remainingYears ?? -999;
        }
        else if (overviewSortCol === 'warranty') {
          va = (a as any).warranty_expiry ?? a.warrantyExpiry ?? '';
          vb = (b as any).warranty_expiry ?? b.warrantyExpiry ?? '';
        }
        else { va = a.name; vb = b.name; }
        if (typeof va === 'string') return overviewSortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
        return overviewSortDir === 'asc' ? va - vb : vb - va;
      });
    }

    const handleOverviewSort = (col: string) => {
      if (overviewSortCol === col) setOverviewSortDir(d => d === 'asc' ? 'desc' : 'asc');
      else { setOverviewSortCol(col); setOverviewSortDir('asc'); }
    };

    const SortHeader = ({ label, colKey, flex, minWidth }: { label: string; colKey: string; flex?: number; minWidth?: number }) => (
      <TouchableOpacity
        onPress={() => handleOverviewSort(colKey)}
        style={{ flex, minWidth, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
        <Text style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.4,
          color: overviewSortCol === colKey ? Colors.primary : Colors.textSecondary }}>
          {label}
        </Text>
        {overviewSortCol === colKey && (
          <Ionicons name={overviewSortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={9} color={Colors.primary} />
        )}
      </TouchableOpacity>
    );

    const fmtShortDate = (d?: string) => {
      if (!d) return '—';
      const dt = new Date(d);
      return `${dt.toLocaleString('en-US', { month: 'short' })} '${String(dt.getFullYear()).slice(2)}`;
    };

    const fmtNextService = (task: any) => {
      if (!task) return null;
      const due = (task as any).next_due_date ?? task.nextDueDate;
      if (!due) return null;
      const name = (task as any).task_name ?? task.taskName ?? '';
      const d = new Date(due);
      const daysLeft = Math.ceil((d.getTime() - Date.now()) / 86400000);
      const dateStr = d.toLocaleString('en-US', { month: 'short', day: 'numeric' });
      const isUrgent = daysLeft <= 30;
      return { label: `${name ? name + ' · ' : ''}${dateStr}`, isUrgent, daysLeft };
    };

    // ── Unified CardRow list (web + mobile) ─────────────────────────────────
    const renderUnifiedList = () => (
      <ScrollView style={{ flex: 1 }}>
        {sortedGroupKeys.length === 0 ? (
          <View style={{ paddingVertical: 40, alignItems: 'center', gap: 8 }}>
            <Ionicons name="cube-outline" size={36} color={Colors.border} />
            <Text style={{ fontSize: 13, color: Colors.textMuted }}>No items match this filter</Text>
          </View>
        ) : (
          sortedGroupKeys.map(groupKey => {
            const items = sortGroup(grouped[groupKey]);
            const subIcon = (SUBCATEGORY_ICONS[groupKey] ?? 'cube-outline') as any;
            const subColor = SubcategoryColors[groupKey] ?? Colors.accentBlue;
            const matchedSub = catSubcategories.find(s => s.name === groupKey);
            return (
              <View key={groupKey}>
                {/* Group header */}
                <View style={{
                  flexDirection: 'row', alignItems: 'center', gap: 8,
                  paddingHorizontal: 14, paddingVertical: 8,
                  backgroundColor: Colors.background,
                  borderTopWidth: 1, borderTopColor: Colors.border,
                }}>
                  <Ionicons name={subIcon} size={13} color={subColor} />
                  <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textSecondary, flex: 1, letterSpacing: 0.5, textTransform: 'uppercase' }}>
                    {groupKey}
                  </Text>
                  <View style={{ minWidth: 20, height: 18, borderRadius: 9, backgroundColor: Colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary }}>{items.length}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => { setAddSubcategoryId(matchedSub?.id ?? null); setShowAddAppliance(true); }}
                    style={{ paddingHorizontal: 6 }}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: Colors.success }}>+ Add</Text>
                  </TouchableOpacity>
                </View>

                {items.map((appliance: any) => {
                  const sub = catSubcategories.find(s => s.id === ((appliance as any).subcategory_id ?? appliance.subcategoryId));
                  const m = getApplianceMetrics(appliance, sub?.name ?? '');
                  const barColor = getHealthBarColor(m.status);
                  const statusCfg = getOverviewStatusConfig(m.status);
                  const exp = (appliance as any).warranty_expiry ?? appliance.warrantyExpiry;
                  const isWarrantyActive = !!exp && new Date(exp) > new Date();
                  const warrantyYear = exp ? new Date(exp).getFullYear() : null;
                  const nextTask = getNextServiceTask(appliance.id);
                  const nextSvc = fmtNextService(nextTask);
                  const photoUrl = (appliance as any).photo_url ?? appliance.photoUrl;
                  const isOpen = selectedApplianceId === appliance.id;

                  const accentColor = m.status === 'replace' ? Colors.danger : m.status === 'monitor' ? Colors.warning : m.status === 'good' ? Colors.success : Colors.border;

                  const badgesNode = (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                      {m.status && (
                        <View style={{ backgroundColor: statusCfg.bg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                          <Text style={{ fontSize: 9, fontWeight: '700', color: statusCfg.color }}>{statusCfg.label}</Text>
                        </View>
                      )}
                      {isWarrantyActive ? (
                        <View style={{ backgroundColor: Colors.successBg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                          <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.success }}>Warranty {warrantyYear}</Text>
                        </View>
                      ) : null}
                      {nextSvc && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: nextSvc.isUrgent ? Colors.accentOrangeBg : Colors.background, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: nextSvc.isUrgent ? Colors.warning + '40' : Colors.border }}>
                          <Ionicons name="notifications-outline" size={9} color={nextSvc.isUrgent ? Colors.warning : Colors.textMuted} />
                          <Text style={{ fontSize: 9, color: nextSvc.isUrgent ? Colors.warning : Colors.textMuted, fontWeight: '600' }} numberOfLines={1}>{nextSvc.label}</Text>
                        </View>
                      )}
                    </View>
                  );

                  return (
                    <CardRow
                      key={appliance.id}
                      accentColor={accentColor}
                      icon={
                        photoUrl ? (
                          <Image source={{ uri: photoUrl }} style={{ width: 34, height: 34, borderRadius: 7, backgroundColor: Colors.background }} resizeMode="cover" />
                        ) : (
                          <View style={{ width: 34, height: 34, borderRadius: 7, backgroundColor: subColor + '20', alignItems: 'center', justifyContent: 'center' }}>
                            <Ionicons name={(SUBCATEGORY_ICONS[sub?.name ?? ''] ?? 'cube-outline') as any} size={16} color={subColor} />
                          </View>
                        )
                      }
                      name={appliance.name}
                      subtitle={[(appliance as any).brand, (appliance as any).model_number ?? appliance.modelNumber, fmtShortDate((appliance as any).purchase_date ?? appliance.purchaseDate)].filter(Boolean).join(' · ')}
                      primaryValue={m.remainingYears !== null && m.healthPct !== null ? (m.remainingYears > 0 ? `${m.remainingYears}yr left` : 'Expired') : undefined}
                      badges={badgesNode}
                      barPercent={m.healthPct !== null ? Math.round((m.healthPct ?? 0) * 100) : undefined}
                      barLabel={m.remainingYears !== null && m.remainingYears > 0 ? `${m.remainingYears}yr left` : undefined}
                      isOpen={isOpen}
                      onToggle={() => {
                        const nid = isOpen ? null : appliance.id;
                        setSelectedApplianceId(nid);
                        setEditMode(false);
                        if (nid) fetchApplianceMedia(nid);
                      }}
                      onDelete={() => setOverviewDeleteTarget(appliance)}
                      expandedContent={renderExpandedDetail(appliance)}
                    />
                  );
                })}
              </View>
            );
          })
        )}

        {/* Asset Lifecycle section */}
        {categoryAssets.length > 0 && (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: Colors.background, borderTopWidth: 1, borderTopColor: Colors.border }}>
              <Ionicons name="layers-outline" size={13} color={Colors.primary} />
              <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.primary, flex: 1, letterSpacing: 0.5, textTransform: 'uppercase' }}>Asset Lifecycle</Text>
              <View style={{ minWidth: 20, height: 18, borderRadius: 9, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.primary }}>{categoryAssets.length}</Text>
              </View>
            </View>
            {categoryAssets.map((asset) => {
              const currentYear = new Date().getFullYear();
              const endYear = (asset.installedYear ?? currentYear) + (asset.expectedLifeYears ?? 1);
              const remainingYears = endYear - currentYear;
              const healthPct = Math.max(0, Math.min(1, remainingYears / (asset.expectedLifeYears ?? 1)));
              const assetStatus = healthPct > 0.5 ? 'good' : healthPct > 0.2 ? 'monitor' : 'replace';
              const statusColor = assetStatus === 'good' ? Colors.success : assetStatus === 'monitor' ? Colors.warning : Colors.danger;
              const statusLabel = assetStatus === 'good' ? 'Good' : assetStatus === 'monitor' ? 'Monitor' : 'Replace soon';
              const statusBg = assetStatus === 'good' ? Colors.successBg : assetStatus === 'monitor' ? Colors.accentOrangeBg : Colors.dangerBg;
              const exp = asset.warrantyExpiry;
              const isWarrantyActive = !!exp && new Date(exp) > new Date();
              const warrantyYear = exp ? new Date(exp).getFullYear() : null;
              const accentColor = assetStatus === 'replace' ? Colors.danger : assetStatus === 'monitor' ? Colors.warning : Colors.success;
              return (
                <CardRow
                  key={asset.id}
                  accentColor={accentColor}
                  icon={
                    <View style={{ width: 34, height: 34, borderRadius: 7, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={(asset.icon ?? 'cube-outline') as any} size={16} color={Colors.primary} />
                    </View>
                  }
                  name={asset.name}
                  subtitle={`Asset · Installed ${asset.installedYear} · ${asset.expectedLifeYears}yr life`}
                  primaryValue={remainingYears > 0 ? `${remainingYears}yr left` : 'Expired'}
                  badges={
                    <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
                      <View style={{ backgroundColor: statusBg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                        <Text style={{ fontSize: 9, fontWeight: '700', color: statusColor }}>{statusLabel}</Text>
                      </View>
                      {isWarrantyActive ? (
                        <View style={{ backgroundColor: Colors.successBg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                          <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.success }}>Warranty {warrantyYear}</Text>
                        </View>
                      ) : null}
                    </View>
                  }
                  barPercent={Math.round(healthPct * 100)}
                  isOpen={false}
                  onToggle={() => {}}
                  onDelete={() => {}}
                />
              );
            })}
          </View>
        )}

        {/* Footer */}
        <View style={{ paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background }}>
          <Text style={{ fontSize: 12, color: Colors.textMuted }}>
            {overviewAppliances.length} item{overviewAppliances.length !== 1 ? 's' : ''} · {filteredAppliances.filter(a => {
              const sub = catSubcategories.find(s => s.id === ((a as any).subcategory_id ?? a.subcategoryId));
              const m = getApplianceMetrics(a, sub?.name ?? '');
              return m.status === 'replace' || m.status === 'monitor';
            }).length} need attention
          </Text>
        </View>
      </ScrollView>
    );

    return (
      <View style={{ flex: 1, borderRightWidth: isWide ? 1 : 0, borderRightColor: Colors.border, backgroundColor: Colors.card }}>
        {/* Toolbar: filter pills + Add item */}
        <View style={{
          borderBottomWidth: 1, borderBottomColor: Colors.border,
          paddingHorizontal: 10, paddingVertical: 8,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {OVERVIEW_FILTERS.map(f => {
                  const isActive = overviewFilter === f.key;
                  const count = f.key === 'all' ? filteredAppliances.length
                    : filteredAppliances.filter(a => {
                        const sub = catSubcategories.find(s => s.id === ((a as any).subcategory_id ?? a.subcategoryId));
                        const m = getApplianceMetrics(a, sub?.name ?? '');
                        if (f.key === 'attention') return m.status === 'replace' || m.status === 'monitor';
                        if (f.key === 'warranty') {
                          const exp = (a as any).warranty_expiry ?? a.warrantyExpiry;
                          return !!exp && new Date(exp) > new Date();
                        }
                        return false;
                      }).length;
                  return (
                    <TouchableOpacity
                      key={f.key}
                      onPress={() => setOverviewFilter(f.key)}
                      style={{
                        flexDirection: 'row', alignItems: 'center', gap: 5,
                        paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1,
                        borderColor: isActive ? Colors.primary : Colors.border,
                        backgroundColor: isActive ? Colors.primary : Colors.card,
                      }}>
                      <Text style={{ fontSize: 11, fontWeight: '600', color: isActive ? 'white' : Colors.textSecondary }}>{f.label}</Text>
                      <View style={{ minWidth: 16, height: 15, borderRadius: 8, backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : Colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
                        <Text style={{ fontSize: 9, fontWeight: '700', color: isActive ? 'white' : Colors.textMuted }}>{count}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
            <TouchableOpacity
              onPress={() => { setAddSubcategoryId(null); setShowAddAppliance(true); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}>
              <Ionicons name="add" size={13} color="white" />
              <Text style={{ fontSize: 11, color: 'white', fontWeight: '700' }}>Add item</Text>
            </TouchableOpacity>
          </View>
        </View>

        {renderUnifiedList()}

        {/* Delete confirm overlay */}
        {overviewDeleteTarget && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24, zIndex: 99 }}>
            <View style={{ backgroundColor: Colors.card, borderRadius: 16, padding: 24, width: '100%', maxWidth: 380 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: 8 }}>Delete Item?</Text>
              <Text style={{ fontSize: 14, color: Colors.textSecondary, marginBottom: 20 }}>
                Are you sure you want to delete "{overviewDeleteTarget.name}"?
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => setOverviewDeleteTarget(null)}
                  style={{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' }}>
                  <Text style={{ fontSize: 14, color: Colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={async () => {
                    const id = overviewDeleteTarget.id;
                    setOverviewDeleteTarget(null);
                    if (selectedApplianceId === id) { setSelectedApplianceId(null); setShowDetail(false); }
                    await deleteAppliance(id);
                  }}
                  style={{ flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: Colors.danger, alignItems: 'center' }}>
                  <Text style={{ fontSize: 14, color: 'white', fontWeight: '700' }}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    );
  };

  // ══════════════════════════════════════════════════════════════════════════
  // ── LEFT PANEL (Subcategory list)
  // ══════════════════════════════════════════════════════════════════════════
  const renderListPanel = () => (
    <View style={{
      width: '100%',
      backgroundColor: Colors.card,
      flex: 1,
    }}>
      {/* Panel header */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 14, paddingVertical: 14,
        borderBottomWidth: 1, borderBottomColor: Colors.border,
      }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>
          Subcategories
        </Text>
        <TouchableOpacity
          onPress={() => setShowAddSub(true)}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 4,
            backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6,
          }}>
          <Ionicons name="add" size={13} color="white" />
          <Text style={{ fontSize: 11, color: 'white', fontWeight: '700' }}>Add subcategory</Text>
        </TouchableOpacity>
      </View>

      {/* Collapse all + Add item row */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 10, paddingBottom: 8,
      }}>
        <TouchableOpacity
          onPress={() => {
            const next = !allCollapsed;
            setAllCollapsed(next);
            setCollapsedGroups(next ? new Set(displaySubcategories.map(s => s.id)) : new Set());
          }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons
            name={allCollapsed ? 'chevron-forward' : 'chevron-down'}
            size={13} color={Colors.textSecondary}
          />
          <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>
            {allCollapsed ? 'Expand all' : 'Collapse all'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => { setAddSubcategoryId(null); setShowAddAppliance(true); }}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 4,
            backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6,
          }}>
          <Ionicons name="add" size={13} color="white" />
          <Text style={{ fontSize: 11, color: 'white', fontWeight: '700' }}>Add item</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} onStartShouldSetResponder={() => { setOpenSubMenu(null); setOpenApplianceMenu(null); return false; }}>
        {displaySubcategories.map(sub => {
          const subAppliances = filteredAppliances.filter(a => {
            const appSubId = (a as any).subcategory_id ?? a.subcategoryId;
            return appSubId === sub.id;
          });
          const isCollapsed = collapsedGroups.has(sub.id);
          const isMenuOpen = openSubMenu === sub.id;
          const subColor = SUBCATEGORY_COLORS[sub.name] ?? Colors.accentBlue;
          const subIcon = SUBCATEGORY_ICONS[sub.name] ?? 'cube-outline';

          return (
            <View key={sub.id}>
              {/* Subcategory header row */}
              <View style={{
                flexDirection: 'row', alignItems: 'center',
                paddingLeft: 10, paddingRight: 6, paddingVertical: 9,
                backgroundColor: Colors.rowAlt,
              }}>
                <TouchableOpacity onPress={() => toggleGroup(sub.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 }}>
                  <Ionicons
                    name={isCollapsed ? 'chevron-forward' : 'chevron-down'}
                    size={14} color={Colors.textMuted}
                  />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>
                    {sub.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: Colors.textMuted, marginRight: 4 }}>
                    {subAppliances.length}
                  </Text>
                </TouchableOpacity>
                {/* Three-dot menu */}
                <TouchableOpacity
                  onPress={() => setOpenSubMenu(isMenuOpen ? null : sub.id)}
                  style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 6 }}>
                  <Ionicons name="ellipsis-vertical" size={15} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Subcategory context menu */}
              {isMenuOpen && (
                <View style={{
                  flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingVertical: 6,
                  backgroundColor: Colors.primaryLight,
                  borderBottomWidth: 1, borderBottomColor: Colors.border,
                }}>
                  <TouchableOpacity
                    onPress={() => {
                      setEditSubId(sub.id);
                      setEditSubName(sub.name);
                      setOpenSubMenu(null);
                    }}
                    style={{
                      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                      gap: 5, paddingVertical: 6, borderRadius: 6,
                      backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border,
                    }}>
                    <Ionicons name="create-outline" size={13} color={Colors.textSecondary} />
                    <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Rename</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => { setOpenSubMenu(null); handleDeleteSubcategory(sub.id, sub.name); }}
                    style={{
                      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                      gap: 5, paddingVertical: 6, borderRadius: 6,
                      backgroundColor: Colors.dangerBg, borderWidth: 1, borderColor: Colors.dangerLight,
                    }}>
                    <Ionicons name="trash-outline" size={13} color={Colors.danger} />
                    <Text style={{ fontSize: 12, color: Colors.danger, fontWeight: '600' }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Appliance rows */}
              {!isCollapsed && subAppliances.map((appliance: any) => {
                const isSelected = selectedApplianceId === appliance.id;
                const year = appliance.purchase_date ? new Date(appliance.purchase_date).getFullYear() : null;
                const isApplianceMenuOpen = openApplianceMenu === appliance.id;
                return (
                  <View key={appliance.id}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <TouchableOpacity
                        onPress={() => {
                          setSelectedApplianceId(appliance.id);
                          if (!isWide) setShowDetail(true);
                        }}
                        style={{
                          flex: 1,
                          flexDirection: 'row', alignItems: 'center',
                          paddingLeft: 10, paddingVertical: 10, gap: 8,
                          backgroundColor: isSelected ? Colors.primaryLight : Colors.card,
                          borderLeftWidth: isSelected ? 3 : 0,
                          borderLeftColor: Colors.primary,
                        }}>
                        <View style={{
                          width: 36, height: 36, borderRadius: 8,
                          backgroundColor: subColor + '20',
                          alignItems: 'center', justifyContent: 'center',
                        }}>
                          <Ionicons name={subIcon as any} size={18} color={subColor} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.textPrimary, marginBottom: 1 }}>
                            {appliance.name}
                          </Text>
                          <Text style={{ fontSize: 10, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                            {[appliance.brand, year].filter(Boolean).join(' · ')}
                          </Text>
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => setOpenApplianceMenu(isApplianceMenuOpen ? null : appliance.id)}
                        style={{ width: 30, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="ellipsis-vertical" size={14} color={Colors.textMuted} />
                      </TouchableOpacity>
                    </View>

                    {/* Appliance context menu */}
                    {isApplianceMenuOpen && (
                      <View style={{
                        flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingVertical: 6,
                        backgroundColor: Colors.primaryLight,
                        borderBottomWidth: 1, borderBottomColor: Colors.border,
                      }}>
                        <TouchableOpacity
                          onPress={() => {
                            setRenameApplianceId(appliance.id);
                            setRenameApplianceName(appliance.name);
                            setOpenApplianceMenu(null);
                          }}
                          style={{
                            flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                            gap: 5, paddingVertical: 6, borderRadius: 6,
                            backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border,
                          }}>
                          <Ionicons name="create-outline" size={13} color={Colors.textSecondary} />
                          <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Rename</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => { setOpenApplianceMenu(null); handleDeleteAppliance(appliance.id); }}
                          style={{
                            flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                            gap: 5, paddingVertical: 6, borderRadius: 6,
                            backgroundColor: Colors.dangerBg, borderWidth: 1, borderColor: Colors.dangerLight,
                          }}>
                          <Ionicons name="trash-outline" size={13} color={Colors.danger} />
                          <Text style={{ fontSize: 12, color: Colors.danger, fontWeight: '600' }}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}

            </View>
          );
        })}

        {displaySubcategories.length === 0 && (
          <View style={{ padding: 24, alignItems: 'center', gap: 8 }}>
            <Ionicons name="cube-outline" size={32} color={Colors.textMuted} />
            <Text style={{ fontSize: 13, color: Colors.textMuted, textAlign: 'center' }}>
              No subcategories yet.{'\n'}Tap + Add to create one.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  // ══════════════════════════════════════════════════════════════════════════
  // ── EXPANDABLE ROW DETAIL (inline expansion in Overview panel)
  // ══════════════════════════════════════════════════════════════════════════
  const renderExpandedDetail = (appliance: any) => {
    const a = appliance;
    const collapse = () => { setSelectedApplianceId(null); setEditMode(false); };

    const editInputStyle = {
      borderWidth: 1, borderColor: Colors.primary, borderRadius: 6,
      paddingHorizontal: 8, paddingVertical: 6,
      fontSize: 13, color: Colors.textPrimary,
      backgroundColor: Colors.noteGreenBg,
    } as const;

    // ── Action strip
    const ActionStrip = (
      <View style={{
        flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 14, paddingVertical: 10,
        borderBottomWidth: 1, borderBottomColor: Colors.border, flexWrap: 'wrap',
      }}>
        <TouchableOpacity
          onPress={() => setShowLogService(true)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: Colors.primary }}>
          <Ionicons name="add" size={15} color="white" />
          <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>Log service</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => openEditMode(a)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card }}>
          <Ionicons name="create-outline" size={15} color={Colors.textSecondary} />
          <Text style={{ fontSize: 13, color: Colors.textSecondary, fontWeight: '600' }}>Edit fields</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => { setScanFillCount(0); setShowScan(true); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card }}>
          <Ionicons name="camera-outline" size={15} color={Colors.textSecondary} />
          <Text style={{ fontSize: 13, color: Colors.textSecondary, fontWeight: '600' }}>Scan / Photo</Text>
        </TouchableOpacity>
        {isWide && (
          <TouchableOpacity
            onPress={collapse}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 8, marginLeft: 'auto' as any }}>
            <Ionicons name="chevron-up" size={14} color={Colors.textSecondary} />
            <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Minimize</Text>
          </TouchableOpacity>
        )}
      </View>
    );

    // ── AI scan banner
    const ScanBanner = scanFillCount > 0 ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.successBg, borderRadius: 8, padding: 10, marginHorizontal: 14, marginBottom: 8 }}>
        <Ionicons name="checkmark-circle" size={15} color={Colors.success} />
        <Text style={{ fontSize: 12, color: Colors.success, fontWeight: '600' }}>
          AI filled {scanFillCount} fields — review and edit below
        </Text>
      </View>
    ) : null;

    // ── Information card
    const InfoCard = (
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.textSecondary} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Information</Text>
          </View>
          {!editMode ? (
            <TouchableOpacity onPress={() => openEditMode(a)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="create-outline" size={14} color={Colors.textSecondary} />
              <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Edit fields</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity onPress={() => setEditMode(false)} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: Colors.border }}>
                <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSaveAppliance} disabled={editSaving} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: Colors.primary, opacity: editSaving ? 0.7 : 1 }}>
                {editSaving && <ActivityIndicator size="small" color="white" />}
                <Text style={{ fontSize: 12, color: 'white', fontWeight: '700' }}>Save</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        {editMode ? (
          <View style={{ gap: 10 }}>
            <View>
              <Text style={fieldLabelStyle}>Item Name *</Text>
              <TextInput value={editFields.name} onChangeText={v => setEditFields(p => ({ ...p, name: v }))} placeholder="e.g. Kitchen Refrigerator" placeholderTextColor={Colors.textMuted} style={editInputStyle} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={fieldLabelStyle}>Brand</Text>
                <TextInput value={editFields.brand} onChangeText={v => setEditFields(p => ({ ...p, brand: v }))} placeholder="Samsung" placeholderTextColor={Colors.textMuted} style={editInputStyle} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={fieldLabelStyle}>Model #</Text>
                <TextInput value={editFields.modelNumber} onChangeText={v => setEditFields(p => ({ ...p, modelNumber: v }))} placeholder="RF28R7351SR" placeholderTextColor={Colors.textMuted} style={editInputStyle} />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={fieldLabelStyle}>Serial Number</Text>
                <TextInput value={editFields.serialNumber} onChangeText={v => setEditFields(p => ({ ...p, serialNumber: v }))} placeholder="0G7H3CBT..." placeholderTextColor={Colors.textMuted} style={editInputStyle} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={fieldLabelStyle}>Manufacturer</Text>
                <TextInput value={editFields.manufacturer} onChangeText={v => setEditFields(p => ({ ...p, manufacturer: v }))} placeholder="Samsung Electronics" placeholderTextColor={Colors.textMuted} style={editInputStyle} />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={fieldLabelStyle}>Purchased (YYYY-MM-DD)</Text>
                <TextInput value={editFields.purchaseDate} onChangeText={v => setEditFields(p => ({ ...p, purchaseDate: v }))} placeholder="2022-03-14" placeholderTextColor={Colors.textMuted} style={editInputStyle} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={fieldLabelStyle}>Purchase Price ($)</Text>
                <TextInput value={editFields.purchasePrice} onChangeText={v => setEditFields(p => ({ ...p, purchasePrice: v }))} placeholder="2499.00" placeholderTextColor={Colors.textMuted} keyboardType="decimal-pad" style={editInputStyle} />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={fieldLabelStyle}>Warranty Until (YYYY-MM-DD)</Text>
                <TextInput value={editFields.warrantyExpiry} onChangeText={v => setEditFields(p => ({ ...p, warrantyExpiry: v }))} placeholder="2027-03-14" placeholderTextColor={Colors.textMuted} style={editInputStyle} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={fieldLabelStyle}>Location</Text>
                <TextInput value={editFields.location} onChangeText={v => setEditFields(p => ({ ...p, location: v }))} placeholder="Kitchen" placeholderTextColor={Colors.textMuted} style={editInputStyle} />
              </View>
            </View>
            <View>
              <Text style={fieldLabelStyle}>Notes</Text>
              <TextInput value={editFields.notes} onChangeText={v => setEditFields(p => ({ ...p, notes: v }))} placeholder="Filter spec, serial info..." placeholderTextColor={Colors.textMuted} multiline style={{ ...editInputStyle, height: 60, textAlignVertical: 'top' }} />
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {[
              { label: 'Brand', value: a.brand },
              { label: 'Model', value: (a as any).model_number ?? a.modelNumber },
              { label: 'Serial', value: (a as any).serial_number ?? a.serialNumber },
              { label: 'Manufacturer', value: a.manufacturer },
              { label: 'Purchased', value: fmtDate((a as any).purchase_date ?? a.purchaseDate) !== '—' ? fmtDate((a as any).purchase_date ?? a.purchaseDate) : null },
              { label: 'Purchase Price', value: (a.purchase_price ?? a.purchasePrice) ? `$${Number(a.purchase_price ?? a.purchasePrice).toFixed(2)}` : null },
              { label: 'Warranty Until', value: fmtDate((a as any).warranty_expiry ?? a.warrantyExpiry) !== '—' ? fmtDate((a as any).warranty_expiry ?? a.warrantyExpiry) : null },
              { label: 'Location', value: a.location },
            ].map(field => (
              <View key={field.label} style={{ width: '45%' }}>
                <Text style={fieldLabelStyle}>{field.label}</Text>
                <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{field.value || '—'}</Text>
              </View>
            ))}
            {a.notes && (
              <View style={{ width: '100%' }}>
                <Text style={fieldLabelStyle}>Notes</Text>
                <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{a.notes}</Text>
              </View>
            )}
          </View>
        )}
      </View>
    );

    // ── Photos card
    const PhotosCard = (
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="images-outline" size={16} color={Colors.textSecondary} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Photos</Text>
          </View>
          <TouchableOpacity onPress={handleUploadPhoto}>
            <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>+ Add photo</Text>
          </TouchableOpacity>
        </View>
        {photosForSelected.length === 0 ? (
          <TouchableOpacity onPress={handleUploadPhoto} style={{ alignItems: 'center', paddingVertical: 18, gap: 6, borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed', borderRadius: 8 }}>
            <Ionicons name="camera-outline" size={28} color={Colors.textMuted} />
            <Text style={{ fontSize: 12, color: Colors.textMuted }}>Tap to add a photo</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {photosForSelected.map(ph => (
              <View key={ph.id} style={{ position: 'relative' }}>
                <Image source={{ uri: (ph as any).url }} style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: Colors.background }} resizeMode="cover" />
                <TouchableOpacity onPress={() => handleDeleteMedia(ph.id, (ph as any).filename ?? 'Photo')} style={{ position: 'absolute', top: -5, right: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.danger, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={11} color="white" />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity onPress={handleUploadPhoto} style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
              <Ionicons name="add" size={18} color={Colors.primary} />
              <Text style={{ fontSize: 9, color: Colors.primary, fontWeight: '600' }}>Add</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );

    // ── Repairs card
    const RepairsCard = (
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="construct-outline" size={16} color={Colors.accentOrange} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Repairs</Text>
            {categoryRepairs.length > 0 && (
              <View style={{ backgroundColor: Colors.warningBg, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: Colors.warningLight }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.warning }}>{categoryRepairs.length} THIS YEAR</Text>
              </View>
            )}
          </View>
          <TouchableOpacity onPress={() => setShowLogService(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: Colors.primary }}>
            <Ionicons name="add" size={13} color="white" />
            <Text style={{ fontSize: 11, color: 'white', fontWeight: '700' }}>Add</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.background, flexWrap: 'wrap' }}>
          {([
            { key: 'all', label: 'All', dot: null },
            { key: 'repair', label: 'Repairs', dot: Colors.accentOrange },
            { key: 'service', label: 'Service', dot: Colors.accentBlue },
            { key: 'improvement', label: 'Improvements', dot: Colors.accentPurple },
          ] as { key: string; label: string; dot: string | null }[]).map(tab => {
            const count = tab.key === 'all' ? categoryRepairs.length
              : categoryRepairs.filter(r => { const rt = (r as any).repair_type; return tab.key === 'repair' ? (!rt || rt === 'repair') : rt === tab.key; }).length;
            const isActive = repairTypeFilter === (tab.key as any);
            return (
              <TouchableOpacity key={tab.key} onPress={() => setRepairTypeFilter(tab.key as any)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 16, borderWidth: 1, backgroundColor: isActive ? (tab.key === 'all' ? Colors.textPrimary : Colors.card) : Colors.card, borderColor: isActive ? (tab.key === 'all' ? Colors.textPrimary : tab.dot ?? Colors.border) : Colors.border }}>
                {tab.dot && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tab.dot }} />}
                <Text style={{ fontSize: 11, fontWeight: '600', color: isActive ? (tab.key === 'all' ? Colors.card : tab.dot ?? Colors.textPrimary) : Colors.textSecondary }}>{tab.label}</Text>
                <Text style={{ fontSize: 10, color: Colors.textMuted }}>({count})</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {filteredCategoryRepairs.length === 0 ? (
          <View style={{ padding: 20, alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: Colors.textMuted }}>No repairs logged yet</Text>
          </View>
        ) : (
          filteredCategoryRepairs.slice(0, 5).map((repair: any, index: number) => {
            const rt = (repair as any).repair_type ?? 'repair';
            const tc = repairTypeConfig(rt);
            return (
              <TouchableOpacity key={repair.id} onPress={() => { setSelectedRepair(repair); setShowRepairDetail(true); }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: index % 2 === 0 ? Colors.card : Colors.rowAlt }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{repair.title}</Text>
                  <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                    {repair.date ? new Date(repair.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'} · {(repair.vendor_name ?? repair.vendorName) ?? 'Self-Done'}
                  </Text>
                </View>
                <View style={{ backgroundColor: tc.bg, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 12 }}>
                  <Text style={{ fontSize: 10, color: tc.color, fontWeight: '700' }}>{tc.label}</Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>${Number(repair.cost ?? 0).toFixed(2)}</Text>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    );

    // ── Documents card
    const DocsCard = (
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="document-outline" size={16} color={Colors.textSecondary} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Documents</Text>
          </View>
          <TouchableOpacity onPress={handleUploadDocument}>
            <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>+ Upload</Text>
          </TouchableOpacity>
        </View>
        {docsForSelected.length === 0 ? (
          <TouchableOpacity onPress={handleUploadDocument} style={{ alignItems: 'center', paddingVertical: 16, gap: 6, borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed', borderRadius: 8 }}>
            <Ionicons name="folder-open-outline" size={28} color={Colors.textMuted} />
            <Text style={{ fontSize: 12, color: Colors.textMuted }}>Tap to upload a document</Text>
          </TouchableOpacity>
        ) : (
          <>
            {docsForSelected.map(doc => {
              const isPdf = (doc.filename ?? '').toLowerCase().endsWith('.pdf');
              return (
                <View key={doc.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: Colors.border }}>
                  <View style={{ width: 32, height: 32, borderRadius: 6, backgroundColor: isPdf ? Colors.dangerBg : Colors.accentBlueBg, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={isPdf ? 'document-text-outline' : 'image-outline'} size={16} color={isPdf ? Colors.danger : Colors.accentBlue} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>{doc.filename ?? doc.type}</Text>
                    {(doc as any).file_size && <Text style={{ fontSize: 10, color: Colors.textMuted }}>{Math.round((doc as any).file_size / 1024)} KB</Text>}
                  </View>
                  <TouchableOpacity onPress={() => handleDeleteMedia(doc.id, doc.filename ?? 'document')} style={{ padding: 4 }}>
                    <Ionicons name="trash-outline" size={14} color={Colors.danger} />
                  </TouchableOpacity>
                </View>
              );
            })}
            <TouchableOpacity onPress={handleUploadDocument} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed' }}>
              <Ionicons name="add" size={14} color={Colors.textMuted} />
              <Text style={{ fontSize: 12, color: Colors.textMuted }}>Upload another</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    );

    if (isWide) {
      return (
        <View style={{ backgroundColor: Colors.successBg, borderTopWidth: 2, borderTopColor: Colors.primary }}>
          {ActionStrip}
          {ScanBanner}
          <View style={{ flexDirection: 'row', gap: 12, padding: 14 }}>
            <View style={{ flex: 1 }}>{InfoCard}</View>
            <View style={{ flex: 1, gap: 12 }}>{RepairsCard}{PhotosCard}</View>
            <View style={{ flex: 1 }}>{DocsCard}</View>
          </View>
        </View>
      );
    }

    return (
      <View style={{ backgroundColor: Colors.successBg, borderTopWidth: 2, borderTopColor: Colors.primary }}>
        {ActionStrip}
        {ScanBanner}
        <View style={{ padding: 12, gap: 10 }}>
          {InfoCard}
          {PhotosCard}
          {RepairsCard}
          {DocsCard}
        </View>
        <TouchableOpacity onPress={collapse} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderTopWidth: 1, borderTopColor: Colors.border }}>
          <Ionicons name="chevron-up" size={14} color={Colors.textSecondary} />
          <Text style={{ fontSize: 13, color: Colors.textSecondary, fontWeight: '600' }}>Minimize</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // ══════════════════════════════════════════════════════════════════════════
  // ── DETAIL PANEL
  // ══════════════════════════════════════════════════════════════════════════
  const renderDetailPanel = () => {
    if (!selectedAppliance) {
      return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: Colors.background }}>
          <Ionicons name="cube-outline" size={48} color={Colors.textMuted} />
          <Text style={{ fontSize: 15, fontWeight: '600', color: Colors.textSecondary }}>
            Select an appliance to view details
          </Text>
        </View>
      );
    }

    const a = selectedAppliance;
    const subcat = catSubcategories.find(s => s.id === ((a as any).subcategory_id ?? a.subcategoryId));
    const subColor = SUBCATEGORY_COLORS[subcat?.name ?? ''] ?? Colors.accentBlue;
    const subIcon = SUBCATEGORY_ICONS[subcat?.name ?? ''] ?? 'cube-outline';
    const warrantyStatus = getWarrantyStatus(a);

    const upcomingTask = tasksForSelected
      .filter(t => t.status !== 'done')
      .sort((x, y) =>
        new Date((x as any).next_due_date ?? '').getTime() -
        new Date((y as any).next_due_date ?? '').getTime()
      )[0];

    const detailWidth = isWide ? width * 0.95 : width;
    const twoCol = detailWidth >= 640;

    // ─ Input helper for edit mode
    const EditInput = ({ field, placeholder }: { field: keyof EditFields; placeholder: string }) => (
      <TextInput
        value={editFields[field]}
        onChangeText={v => setEditFields(prev => ({ ...prev, [field]: v }))}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={field === 'purchasePrice' ? 'decimal-pad' : 'default'}
        style={{
          borderWidth: 1, borderColor: Colors.primary, borderRadius: 6,
          paddingHorizontal: 8, paddingVertical: 6,
          fontSize: 13, color: Colors.textPrimary,
          backgroundColor: Colors.noteGreenBg,
        }}
      />
    );

    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: Colors.background }}
        contentContainerStyle={{ padding: 16 }}
        onStartShouldSetResponder={() => { setOpenSubMenu(null); return false; }}
      >
        {/* Back to list */}
        <TouchableOpacity
          onPress={() => { setShowDetail(false); setSelectedApplianceId(null); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
          <Ionicons name="arrow-back" size={16} color={Colors.primary} />
          <Text style={{ fontSize: 14, color: Colors.primary, fontWeight: '600' }}>Back</Text>
        </TouchableOpacity>

        {/* ─ Appliance header card ─ */}
        <View style={{
          backgroundColor: Colors.card, borderRadius: 12,
          borderWidth: 1, borderColor: Colors.border, padding: 16, marginBottom: 12,
        }}>
          {/* Breadcrumb */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 }}>
            <Text style={{ fontSize: 11, color: Colors.textMuted }}>Home Maintenance</Text>
            <Ionicons name="chevron-forward" size={10} color={Colors.textMuted} />
            <Text style={{ fontSize: 11, color: Colors.textMuted }}>{category?.name ?? 'Appliances'}</Text>
            <Ionicons name="chevron-forward" size={10} color={Colors.primary} />
            <Text style={{ fontSize: 11, color: Colors.primary, fontWeight: '600' }}>{subcat?.name ?? ''}</Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
            {/* Photo box */}
            <View style={{
              width: 110, height: 110, borderRadius: 10,
              borderWidth: 1, borderColor: Colors.border,
              backgroundColor: subColor + '15',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Ionicons name={subIcon as any} size={40} color={subColor} />
              <Text style={{ fontSize: 9, color: Colors.textMuted, marginTop: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Product Photo
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: Colors.textPrimary, marginBottom: 4 }}>
                {a.name}
              </Text>
              <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 10 }}>
                {[(a as any).brand, (a as any).model_number ?? a.modelNumber].filter(Boolean).join(' · ')}
              </Text>

              {/* Status badges */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                <View style={{
                  flexDirection: 'row', alignItems: 'center', gap: 4,
                  backgroundColor: warrantyStatus.color + '15',
                  paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
                }}>
                  <Ionicons name="checkmark-circle-outline" size={12} color={warrantyStatus.color} />
                  <Text style={{ fontSize: 11, color: warrantyStatus.color, fontWeight: '600' }}>
                    {warrantyStatus.label}
                  </Text>
                </View>
                {upcomingTask && (() => {
                  const dc = taskDateColor(upcomingTask);
                  return (
                    <View style={{
                      flexDirection: 'row', alignItems: 'center', gap: 4,
                      backgroundColor: dc + '15', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
                    }}>
                      <Ionicons name="time-outline" size={12} color={dc} />
                      <Text style={{ fontSize: 11, color: dc, fontWeight: '600' }}>
                        {(upcomingTask as any).task_name ?? upcomingTask.taskName} {daysText((upcomingTask as any).next_due_date ?? upcomingTask.nextDueDate)}
                      </Text>
                    </View>
                  );
                })()}
                {a.location && (
                  <View style={{ backgroundColor: Colors.accentPurple + '15', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 }}>
                    <Text style={{ fontSize: 11, color: Colors.accentPurple, fontWeight: '600' }}>{a.location}</Text>
                  </View>
                )}
              </View>

              {/* Action buttons */}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => { setScanFillCount(0); setShowScan(true); }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8,
                    borderWidth: 1, borderColor: Colors.border,
                  }}>
                  <Ionicons name="camera-outline" size={15} color={Colors.textSecondary} />
                  <Text style={{ fontSize: 13, color: Colors.textSecondary, fontWeight: '600' }}>Scan / Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setShowLogService(true)}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8,
                    backgroundColor: Colors.primary,
                  }}>
                  <Ionicons name="add" size={15} color="white" />
                  <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>Log service</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {scanFillCount > 0 && (
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 8,
              backgroundColor: Colors.successBg, borderRadius: 8, padding: 10, marginTop: 12,
            }}>
              <Ionicons name="checkmark-circle" size={15} color={Colors.success} />
              <Text style={{ fontSize: 12, color: Colors.success, fontWeight: '600' }}>
                AI filled {scanFillCount} fields — review and edit below
              </Text>
            </View>
          )}
        </View>

        {/* ─ Two-column body ─ */}
        <View style={{ flexDirection: twoCol ? 'row' : 'column', gap: 12, marginBottom: 12 }}>

          {/* LEFT: Information + Photos */}
          <View style={{ flex: twoCol ? 6 : undefined, gap: 12 }}>

            {/* ── Information Card ── */}
            <View style={{
              backgroundColor: Colors.card, borderRadius: 10,
              borderWidth: 1, borderColor: Colors.border, padding: 14,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="information-circle-outline" size={16} color={Colors.textSecondary} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Information</Text>
                </View>
                {!editMode ? (
                  <TouchableOpacity
                    onPress={() => openEditMode(a)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="create-outline" size={14} color={Colors.textSecondary} />
                    <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Edit fields</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => setEditMode(false)}
                      style={{
                        paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6,
                        borderWidth: 1, borderColor: Colors.border,
                      }}>
                      <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleSaveAppliance}
                      disabled={editSaving}
                      style={{
                        flexDirection: 'row', alignItems: 'center', gap: 4,
                        paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6,
                        backgroundColor: Colors.primary, opacity: editSaving ? 0.7 : 1,
                      }}>
                      {editSaving && <ActivityIndicator size="small" color="white" />}
                      <Text style={{ fontSize: 12, color: 'white', fontWeight: '700' }}>Save</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Fields — view or edit */}
              {editMode ? (
                <View style={{ gap: 10 }}>
                  {/* Name — full width */}
                  <View>
                    <Text style={fieldLabelStyle}>Item Name *</Text>
                    <EditInput field="name" placeholder="e.g. Kitchen Refrigerator" />
                  </View>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={fieldLabelStyle}>Brand</Text>
                      <EditInput field="brand" placeholder="Samsung" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={fieldLabelStyle}>Model #</Text>
                      <EditInput field="modelNumber" placeholder="RF28R7351SR" />
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={fieldLabelStyle}>Serial Number</Text>
                      <EditInput field="serialNumber" placeholder="0G7H3CBT..." />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={fieldLabelStyle}>Manufacturer</Text>
                      <EditInput field="manufacturer" placeholder="Samsung" />
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={fieldLabelStyle}>Purchased (YYYY-MM-DD)</Text>
                      <EditInput field="purchaseDate" placeholder="2022-03-14" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={fieldLabelStyle}>Purchase Price ($)</Text>
                      <EditInput field="purchasePrice" placeholder="2499.00" />
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={fieldLabelStyle}>Warranty Until (YYYY-MM-DD)</Text>
                      <EditInput field="warrantyExpiry" placeholder="2027-03-14" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={fieldLabelStyle}>Location</Text>
                      <EditInput field="location" placeholder="Kitchen" />
                    </View>
                  </View>
                  <View>
                    <Text style={fieldLabelStyle}>Notes</Text>
                    <TextInput
                      value={editFields.notes}
                      onChangeText={v => setEditFields(prev => ({ ...prev, notes: v }))}
                      placeholder="Filter spec, serial info..."
                      placeholderTextColor={Colors.textMuted}
                      multiline
                      style={{
                        borderWidth: 1, borderColor: Colors.primary, borderRadius: 6,
                        paddingHorizontal: 8, paddingVertical: 6,
                        fontSize: 13, color: Colors.textPrimary,
                        backgroundColor: '#F0FDF4', height: 60, textAlignVertical: 'top',
                      }}
                    />
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                  {[
                    { label: 'Brand', value: a.brand },
                    { label: 'Model', value: (a as any).model_number ?? a.modelNumber },
                    { label: 'Serial', value: (a as any).serial_number ?? a.serialNumber },
                    { label: 'Manufacturer', value: a.manufacturer },
                    { label: 'Purchased', value: fmtDate((a as any).purchase_date ?? a.purchaseDate) !== '—' ? fmtDate((a as any).purchase_date ?? a.purchaseDate) : null },
                    { label: 'Purchase Price', value: (a.purchase_price ?? a.purchasePrice) ? `$${Number(a.purchase_price ?? a.purchasePrice).toFixed(2)}` : null },
                    { label: 'Warranty Until', value: fmtDate((a as any).warranty_expiry ?? a.warrantyExpiry) !== '—' ? fmtDate((a as any).warranty_expiry ?? a.warrantyExpiry) : null },
                    { label: 'Location', value: a.location },
                  ].map(field => (
                    <View key={field.label} style={{ width: '45%' }}>
                      <Text style={fieldLabelStyle}>{field.label}</Text>
                      <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{field.value || '—'}</Text>
                    </View>
                  ))}
                  {a.notes && (
                    <View style={{ width: '100%' }}>
                      <Text style={fieldLabelStyle}>Notes</Text>
                      <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{a.notes}</Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* ── Photos Card ── */}
            <View style={{
              backgroundColor: Colors.card, borderRadius: 10,
              borderWidth: 1, borderColor: Colors.border, padding: 14,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="images-outline" size={16} color={Colors.textSecondary} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Photos</Text>
                </View>
                <TouchableOpacity onPress={handleUploadPhoto}>
                  <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>+ Add photo</Text>
                </TouchableOpacity>
              </View>
              {photosForSelected.length === 0 ? (
                <TouchableOpacity
                  onPress={handleUploadPhoto}
                  style={{ alignItems: 'center', paddingVertical: 18, gap: 6, borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed', borderRadius: 8 }}>
                  <Ionicons name="camera-outline" size={28} color={Colors.textMuted} />
                  <Text style={{ fontSize: 12, color: Colors.textMuted }}>Tap to add a photo</Text>
                </TouchableOpacity>
              ) : (
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {photosForSelected.map(ph => (
                    <View key={ph.id} style={{ position: 'relative' }}>
                      <Image
                        source={{ uri: (ph as any).url }}
                        style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: Colors.background }}
                        resizeMode="cover"
                      />
                      <TouchableOpacity
                        onPress={() => handleDeleteMedia(ph.id, (ph as any).filename ?? 'Photo')}
                        style={{
                          position: 'absolute', top: -5, right: -5,
                          width: 20, height: 20, borderRadius: 10,
                          backgroundColor: Colors.danger, alignItems: 'center', justifyContent: 'center',
                        }}>
                        <Ionicons name="close" size={11} color="white" />
                      </TouchableOpacity>
                    </View>
                  ))}
                  <TouchableOpacity
                    onPress={handleUploadPhoto}
                    style={{
                      width: 72, height: 72, borderRadius: 8,
                      backgroundColor: Colors.background, borderWidth: 1,
                      borderColor: Colors.border, borderStyle: 'dashed',
                      alignItems: 'center', justifyContent: 'center', gap: 3,
                    }}>
                    <Ionicons name="add" size={18} color={Colors.primary} />
                    <Text style={{ fontSize: 9, color: Colors.primary, fontWeight: '600' }}>Add</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* RIGHT: Documents */}
          <View style={{ flex: twoCol ? 5 : undefined, gap: 12 }}>

            {/* ── Documents Card ── */}
            <View style={{
              backgroundColor: Colors.card, borderRadius: 10,
              borderWidth: 1, borderColor: Colors.border, padding: 14,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="document-outline" size={16} color={Colors.textSecondary} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Documents</Text>
                </View>
                <TouchableOpacity onPress={handleUploadDocument}>
                  <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>+ Upload</Text>
                </TouchableOpacity>
              </View>
              {docsForSelected.length === 0 ? (
                <TouchableOpacity
                  onPress={handleUploadDocument}
                  style={{ alignItems: 'center', paddingVertical: 16, gap: 6, borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed', borderRadius: 8 }}>
                  <Ionicons name="folder-open-outline" size={28} color={Colors.textMuted} />
                  <Text style={{ fontSize: 12, color: Colors.textMuted }}>Tap to upload a document</Text>
                </TouchableOpacity>
              ) : (
                <>
                  {docsForSelected.map(doc => {
                    const isPdf = (doc.filename ?? '').toLowerCase().endsWith('.pdf');
                    return (
                      <View key={doc.id} style={{
                        flexDirection: 'row', alignItems: 'center', gap: 10,
                        paddingVertical: 8, borderTopWidth: 1, borderTopColor: Colors.border,
                      }}>
                        <View style={{
                          width: 32, height: 32, borderRadius: 6,
                          backgroundColor: isPdf ? Colors.dangerBg : '#EFF6FF',
                          alignItems: 'center', justifyContent: 'center',
                        }}>
                          <Ionicons name={isPdf ? 'document-text-outline' : 'image-outline'}
                            size={16} color={isPdf ? Colors.danger : Colors.accentBlue} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>
                            {doc.filename ?? doc.type}
                          </Text>
                          {(doc as any).file_size && (
                            <Text style={{ fontSize: 10, color: Colors.textMuted }}>
                              {Math.round((doc as any).file_size / 1024)} KB
                            </Text>
                          )}
                        </View>
                        <TouchableOpacity
                          onPress={() => handleDeleteMedia(doc.id, doc.filename ?? 'document')}
                          style={{ padding: 4 }}>
                          <Ionicons name="trash-outline" size={14} color={Colors.danger} />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                  <TouchableOpacity
                    onPress={handleUploadDocument}
                    style={{
                      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                      marginTop: 8, paddingVertical: 8, borderRadius: 8, borderWidth: 1,
                      borderColor: Colors.border, borderStyle: 'dashed',
                    }}>
                    <Ionicons name="add" size={14} color={Colors.textMuted} />
                    <Text style={{ fontSize: 12, color: Colors.textMuted }}>Upload another</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>

        {/* ─ Repair and Maintenance ─ */}
        <View style={{
          backgroundColor: Colors.card, borderRadius: 10,
          borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
        }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="construct-outline" size={16} color={Colors.accentOrange} />
              <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>Repair and Maintenance</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowLogService(true)}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 4,
                paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: Colors.primary,
              }}>
              <Ionicons name="add" size={13} color="white" />
              <Text style={{ fontSize: 11, color: 'white', fontWeight: '700' }}>Add</Text>
            </TouchableOpacity>
          </View>

          {/* Blue info bar */}
          <View style={{
            flexDirection: 'row', alignItems: 'flex-start', gap: 8,
            backgroundColor: '#EFF6FF', padding: 10,
            borderBottomWidth: 1, borderBottomColor: Colors.border,
          }}>
            <Ionicons name="information-circle-outline" size={14} color={Colors.accentBlue} style={{ marginTop: 1 }} />
            <Text style={{ fontSize: 11, color: Colors.accentBlue, flex: 1, lineHeight: 16 }}>
              Auto-pulled from Repair and Maintenance table, filtered to {category?.name ?? 'Appliances'}{subcat?.name ? ` → ${subcat.name}` : ''}. Anything you log here also appears in the Repair and Maintenance table.
            </Text>
          </View>

          {/* Type filter tabs */}
          <View style={{
            flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingVertical: 10,
            borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.background,
          }}>
            {([
              { key: 'all', label: 'All', dot: null },
              { key: 'repair', label: 'Repairs', dot: Colors.accentOrange },
              { key: 'service', label: 'Service', dot: Colors.accentBlue },
              { key: 'improvement', label: 'Improvements', dot: Colors.accentPurple },
            ] as { key: string; label: string; dot: string | null }[]).map(tab => {
              const count = tab.key === 'all'
                ? categoryRepairs.length
                : categoryRepairs.filter(r => {
                    const rt = (r as any).repair_type;
                    return tab.key === 'repair' ? (!rt || rt === 'repair') : rt === tab.key;
                  }).length;
              const isActive = repairTypeFilter === (tab.key as any);
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setRepairTypeFilter(tab.key as any)}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 5,
                    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1,
                    backgroundColor: isActive ? (tab.key === 'all' ? Colors.textPrimary : Colors.card) : Colors.card,
                    borderColor: isActive ? (tab.key === 'all' ? Colors.textPrimary : tab.dot ?? Colors.border) : Colors.border,
                  }}>
                  {tab.dot && <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: tab.dot }} />}
                  <Text style={{
                    fontSize: 11, fontWeight: '600',
                    color: isActive ? (tab.key === 'all' ? Colors.card : tab.dot ?? Colors.textPrimary) : Colors.textSecondary,
                  }}>
                    {tab.label}
                  </Text>
                  <View style={{
                    minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3,
                    backgroundColor: isActive ? (tab.key === 'all' ? 'rgba(255,255,255,0.25)' : tab.dot ?? Colors.primary) : Colors.border,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: isActive ? Colors.card : Colors.textSecondary }}>
                      {count}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Column headers */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: 12, paddingVertical: 8,
            backgroundColor: Colors.background, gap: 6,
          }}>
            <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
              {([
                { label: 'ITEM / DESCRIPTION', flex: 1.3 },
                { label: 'TYPE', flex: 0.7 },
                { label: 'CATEGORY', flex: 0.9 },
                { label: 'VENDOR', flex: 0.9 },
                { label: 'DATE', flex: 0.9 },
                { label: 'AMOUNT', flex: 0.8 },
                { label: 'NOTES', flex: 1.0 },
              ]).map(col => (
                <Text key={col.label} style={{
                  flex: col.flex, fontSize: 9, fontWeight: '700',
                  color: Colors.textSecondary, letterSpacing: 0.3,
                }}>
                  {col.label}
                </Text>
              ))}
            </View>
            <View style={{ width: 44 }}>
              <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textSecondary }}>PHOTO</Text>
            </View>
            <View style={{ width: 24 }} />
          </View>

          {/* Repair rows */}
          {filteredCategoryRepairs.length === 0 ? (
            <View style={{ padding: 24, alignItems: 'center' }}>
              <Text style={{ fontSize: 13, color: Colors.textMuted }}>No records yet — tap Add to log service</Text>
            </View>
          ) : (
            filteredCategoryRepairs.slice(0, 10).map((repair: any, index: number) => {
              const rt = (repair as any).repair_type ?? 'repair';
              const tc = repairTypeConfig(rt);
              const repCat = categories.find(c => c.id === ((repair as any).category_id ?? repair.categoryId));
              const rPhotos = photosByRepairId[repair.id] ?? [];
              return (
                <TouchableOpacity
                  key={repair.id}
                  onPress={() => { setSelectedRepair(repair); setShowRepairDetail(true); }}
                  activeOpacity={0.7}
                  style={{
                    flexDirection: 'row', alignItems: 'center',
                    paddingHorizontal: 12, paddingVertical: 9,
                    borderTopWidth: 1, borderTopColor: Colors.border,
                    backgroundColor: index % 2 === 0 ? Colors.card : Colors.rowAlt, gap: 6,
                  }}>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ flex: 1.3, fontSize: 12, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>
                      {repair.title}
                    </Text>
                    <View style={{ flex: 0.7 }}>
                      <View style={{ backgroundColor: tc.bg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 20, alignSelf: 'flex-start' }}>
                        <Text style={{ fontSize: 10, color: tc.color, fontWeight: '700' }}>{tc.label}</Text>
                      </View>
                    </View>
                    <View style={{ flex: 0.9, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                      {repCat && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: repCat.color ?? Colors.textMuted }} />}
                      <Text style={{ fontSize: 11, color: Colors.textSecondary, flex: 1 }} numberOfLines={1}>
                        {repCat?.name ?? 'General'}
                      </Text>
                    </View>
                    <Text style={{ flex: 0.9, fontSize: 11, color: Colors.textSecondary }} numberOfLines={1}>
                      {(repair.vendor_name ?? repair.vendorName) ?? 'Self-Done'}
                    </Text>
                    <Text style={{ flex: 0.9, fontSize: 11, color: Colors.textSecondary }}>
                      {repair.date ? new Date(repair.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                    </Text>
                    <Text style={{ flex: 0.8, fontSize: 12, fontWeight: '700', color: Colors.textPrimary }}>
                      ${Number(repair.cost ?? 0).toFixed(2)}
                    </Text>
                    <Text style={{ flex: 1.0, fontSize: 11, color: Colors.textSecondary, paddingRight: 4 }} numberOfLines={1}>
                      {((repair as any).notes ?? '') || '—'}
                    </Text>
                  </View>
                  <View style={{ width: 44, alignItems: 'center', justifyContent: 'center' }}>
                    {rPhotos.length > 0 ? (
                      <View style={{ width: 30, height: 30, borderRadius: 5, backgroundColor: Colors.border, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="image-outline" size={14} color={Colors.textMuted} />
                      </View>
                    ) : (
                      <Ionicons name="camera-outline" size={13} color={Colors.border} />
                    )}
                  </View>
                  <View style={{ width: 24 }} />
                </TouchableOpacity>
              );
            })
          )}

          {filteredCategoryRepairs.length > 10 && (
            <View style={{
              paddingHorizontal: 12, paddingVertical: 10,
              borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background,
            }}>
              <Text style={{ fontSize: 12, color: Colors.textMuted, textAlign: 'center' }}>
                Showing 10 of {filteredCategoryRepairs.length} records
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    );
  };

  // ══════════════════════════════════════════════════════════════════════════
  // ── MAIN RENDER
  // ══════════════════════════════════════════════════════════════════════════
  const applianceContent = (
    <>
      {/* Header */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingVertical: 14,
        borderBottomWidth: 1, borderBottomColor: Colors.border,
        backgroundColor: Colors.headerBg,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name={(category?.icon ?? 'grid-outline') as any} size={20} color={category?.color ?? Colors.primary} />
          <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textPrimary }}>
            {category?.name ?? 'Items'}
          </Text>
          <Text style={{ fontSize: 12, color: Colors.textMuted }}>
            {filteredAppliances.length} item{filteredAppliances.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flexDirection: 'row', borderRadius: 7, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
            <TouchableOpacity
              onPress={() => setViewMode('overview')}
              style={{ paddingHorizontal: 10, paddingVertical: 5, backgroundColor: viewMode === 'overview' ? Colors.primary : Colors.card, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="grid-outline" size={13} color={viewMode === 'overview' ? 'white' : Colors.textSecondary} />
              {isWide && <Text style={{ fontSize: 11, fontWeight: '700', color: viewMode === 'overview' ? 'white' : Colors.textSecondary }}>Overview</Text>}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setViewMode('tree')}
              style={{ paddingHorizontal: 10, paddingVertical: 5, backgroundColor: viewMode === 'tree' ? Colors.primary : Colors.card, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="list-outline" size={13} color={viewMode === 'tree' ? 'white' : Colors.textSecondary} />
              {isWide && <Text style={{ fontSize: 11, fontWeight: '700', color: viewMode === 'tree' ? 'white' : Colors.textSecondary }}>Tree</Text>}
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            onPress={handleClose}
            style={{
              width: 32, height: 32, borderRadius: 16,
              borderWidth: 1, borderColor: Colors.border,
              alignItems: 'center', justifyContent: 'center',
            }}>
            <Ionicons name="close" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Body */}
      <View style={{ flex: 1, flexDirection: 'column' }}>
        {showDetail
          ? renderDetailPanel()
          : viewMode === 'overview' ? renderOverviewPanel() : renderListPanel()}
      </View>
    </>
  );

  return (
    <>
      {screenMode ? (
        <View style={{ flex: 1, backgroundColor: Colors.card, overflow: 'hidden' }}>
          {applianceContent}
        </View>
      ) : (
        <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
          <View style={{
            flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
            justifyContent: 'center', alignItems: 'center', padding: 16,
          }}>
            <View style={{
              width: '95%', maxWidth: 1100, height: height * 0.87,
              backgroundColor: Colors.card, borderRadius: 16, overflow: 'hidden',
              shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 20, elevation: 10,
            }}>
              {applianceContent}
            </View>
          </View>
        </Modal>
      )}

      {/* ── Add Subcategory Modal ── */}
      <Modal visible={showAddSub} animationType="fade" transparent onRequestClose={() => setShowAddSub(false)}>
        <View style={{
          flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'center', alignItems: 'center', padding: 16,
        }}>
          <View style={{
            backgroundColor: Colors.card, borderRadius: 16,
            width: '95%', maxWidth: 420, overflow: 'hidden',
          }}>
            <View style={{
              flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
              paddingHorizontal: 20, paddingVertical: 16,
              borderBottomWidth: 1, borderBottomColor: Colors.border,
            }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>Add Subcategory</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={handleAddSubcategory}
                  disabled={addSubLoading || !newSubName.trim()}
                  style={{
                    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.primary,
                    opacity: (addSubLoading || !newSubName.trim()) ? 0.5 : 1,
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                  }}>
                  {addSubLoading && <ActivityIndicator size="small" color="white" />}
                  <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => { setShowAddSub(false); setNewSubName(''); }}
                  style={{
                    width: 32, height: 32, borderRadius: 16, borderWidth: 1,
                    borderColor: Colors.border, alignItems: 'center', justifyContent: 'center',
                  }}>
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ padding: 20 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 8 }}>
                Subcategory Name
              </Text>
              <TextInput
                value={newSubName} onChangeText={setNewSubName}
                placeholder="e.g. Hot Water Heater, Pool Pump..."
                placeholderTextColor={Colors.textMuted}
                autoFocus
                style={{
                  borderWidth: 1, borderColor: Colors.border, borderRadius: 8,
                  paddingHorizontal: 12, paddingVertical: 10,
                  fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background,
                }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Rename Subcategory Modal ── */}
      <Modal visible={editSubId !== null} animationType="fade" transparent onRequestClose={() => setEditSubId(null)}>
        <View style={{
          flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'center', alignItems: 'center', padding: 16,
        }}>
          <View style={{
            backgroundColor: Colors.card, borderRadius: 16,
            width: '95%', maxWidth: 420, overflow: 'hidden',
          }}>
            <View style={{
              flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
              paddingHorizontal: 20, paddingVertical: 16,
              borderBottomWidth: 1, borderBottomColor: Colors.border,
            }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>Rename Subcategory</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={handleRenameSubcategory}
                  disabled={editSubLoading || !editSubName.trim()}
                  style={{
                    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.primary,
                    opacity: (editSubLoading || !editSubName.trim()) ? 0.5 : 1,
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                  }}>
                  {editSubLoading && <ActivityIndicator size="small" color="white" />}
                  <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => { setEditSubId(null); setEditSubName(''); }}
                  style={{
                    width: 32, height: 32, borderRadius: 16, borderWidth: 1,
                    borderColor: Colors.border, alignItems: 'center', justifyContent: 'center',
                  }}>
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ padding: 20 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 8 }}>
                Subcategory Name
              </Text>
              <TextInput
                value={editSubName} onChangeText={setEditSubName}
                autoFocus
                style={{
                  borderWidth: 1, borderColor: Colors.border, borderRadius: 8,
                  paddingHorizontal: 12, paddingVertical: 10,
                  fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background,
                }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Rename Appliance Modal ── */}
      <Modal visible={renameApplianceId !== null} animationType="fade" transparent onRequestClose={() => setRenameApplianceId(null)}>
        <View style={{
          flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'center', alignItems: 'center', padding: 16,
        }}>
          <View style={{
            backgroundColor: Colors.card, borderRadius: 16,
            width: '95%', maxWidth: 420, overflow: 'hidden',
          }}>
            <View style={{
              flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
              paddingHorizontal: 20, paddingVertical: 16,
              borderBottomWidth: 1, borderBottomColor: Colors.border,
            }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>Rename Item</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={handleRenameAppliance}
                  disabled={renameApplianceLoading || !renameApplianceName.trim()}
                  style={{
                    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.primary,
                    opacity: (renameApplianceLoading || !renameApplianceName.trim()) ? 0.5 : 1,
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                  }}>
                  {renameApplianceLoading && <ActivityIndicator size="small" color="white" />}
                  <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => { setRenameApplianceId(null); setRenameApplianceName(''); }}
                  style={{
                    width: 32, height: 32, borderRadius: 16, borderWidth: 1,
                    borderColor: Colors.border, alignItems: 'center', justifyContent: 'center',
                  }}>
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ padding: 20 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 8 }}>
                Item Name
              </Text>
              <TextInput
                value={renameApplianceName} onChangeText={setRenameApplianceName}
                autoFocus
                style={{
                  borderWidth: 1, borderColor: Colors.border, borderRadius: 8,
                  paddingHorizontal: 12, paddingVertical: 10,
                  fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background,
                }}
              />
            </View>
          </View>
        </View>
      </Modal>

      <AddApplianceModal
        visible={showAddAppliance}
        categoryId={categoryId}
        preselectedSubcategoryId={addSubcategoryId}
        onClose={() => { setShowAddAppliance(false); setAddSubcategoryId(null); }}
        onSaved={async () => {
          setShowAddAppliance(false);
          setAddSubcategoryId(null);
          if (selectedPropertyId) {
            await fetchAppliances(selectedPropertyId);
            await fetchApplianceTasks(selectedPropertyId);
          }
        }}
      />

      <ScanPhotoModal
        visible={showScan}
        onClose={() => setShowScan(false)}
        onAutoFilled={handleScanFilled}
        subcategoryName={catSubcategories.find(s =>
          s.id === ((selectedAppliance as any)?.subcategory_id ?? selectedAppliance?.subcategoryId)
        )?.name}
      />

      <AddRepairModal
        visible={showLogService}
        preselectedCategoryId={categoryId}
        onClose={async () => {
          setShowLogService(false);
          if (selectedPropertyId) await fetchRepairs(selectedPropertyId);
        }}
      />

      <RepairDetailModal
        visible={showRepairDetail}
        repair={selectedRepair}
        onClose={() => { setShowRepairDetail(false); setSelectedRepair(null); }}
      />
    </>
  );
}

const fieldLabelStyle = {
  fontSize: 10 as const,
  fontWeight: '700' as const,
  color: Colors.textMuted,
  textTransform: 'uppercase' as const,
  letterSpacing: 0.4,
  marginBottom: 3,
};
