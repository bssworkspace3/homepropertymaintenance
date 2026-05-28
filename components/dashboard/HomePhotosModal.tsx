import { useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, ScrollView,
  Image, Alert, useWindowDimensions, Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { usePhotoStore, type PhotoCategory } from '../../stores/photoStore';
import { useApplianceStore } from '../../stores/applianceStore';

// ─── Category definitions ────────────────────────────────────────────────────
type CatDef = {
  id: PhotoCategory | 'all';
  label: string;
  icon: string;
  color: string;
  bg: string;
  description: string;
};

const CATEGORIES: CatDef[] = [
  { id: 'all',         label: 'All',          icon: 'grid-outline',           color: '#374151', bg: '#F3F4F6', description: 'All photos & videos' },
  { id: 'home',        label: 'Home',         icon: 'home-outline',           color: '#1A5C38', bg: '#E8F5EE', description: 'Interior & exterior shots' },
  { id: 'maintenance', label: 'Maintenance',  icon: 'construct-outline',      color: '#C2410C', bg: '#FFF7ED', description: 'Repairs, HVAC & appliances' },
  { id: 'cars',        label: 'Cars',         icon: 'car-outline',            color: '#1D4ED8', bg: '#EFF6FF', description: 'Vehicle photos' },
  { id: 'documents',   label: 'Documents',    icon: 'document-text-outline',  color: '#6D28D9', bg: '#F5F3FF', description: 'Tax, insurance & contracts' },
];

// ─── Photo-like type used inside the modal ───────────────────────────────────
type DisplayPhoto = {
  id: string;
  propertyId: string;
  category: PhotoCategory;
  url: string;
  filename: string;
  type: 'photo' | 'video';
  uploadedAt: string;
  source?: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  propertyId: string | null;
};

export default function PhotosModal({ visible, onClose, propertyId }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<PhotoCategory | 'all'>('all');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [previewPhoto, setPreviewPhoto] = useState<DisplayPhoto | null>(null);
  const [previewIndex, setPreviewIndex] = useState(0);

  const { photos, addPhoto, deletePhotos, deleteAllInCategory } = usePhotoStore();
  const { applianceMedia } = useApplianceStore();
  const pid = propertyId ?? '';

  // Build the maintenance list (store photos + appliance media)
  const maintenanceFromAppliance: DisplayPhoto[] = applianceMedia
    .filter((m) => m.type === 'photo' || m.type === 'video')
    .map((m) => ({
      id: `appliance-${m.id}`,
      propertyId: pid,
      category: 'maintenance' as PhotoCategory,
      url: m.url,
      filename: m.filename ?? 'media',
      type: m.type as 'photo' | 'video',
      uploadedAt: m.uploadedAt,
      source: 'Maintenance',
    }));

  const allPhotos: DisplayPhoto[] = [
    ...photos.filter((p) => p.propertyId === pid),
    ...maintenanceFromAppliance,
  ].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

  const byCategory = (cat: PhotoCategory): DisplayPhoto[] => [
    ...photos.filter((p) => p.propertyId === pid && p.category === cat),
    ...(cat === 'maintenance' ? maintenanceFromAppliance : []),
  ];

  const currentPhotos: DisplayPhoto[] =
    activeTab === 'all' ? allPhotos : byCategory(activeTab);

  const isReadOnly = (photo: DisplayPhoto) => photo.id.startsWith('appliance-');

  // ─── Upload ────────────────────────────────────────────────────────────────
  const handleUpload = async () => {
    const target = activeTab === 'all' ? 'home' : activeTab;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please allow access to your photo library.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      quality: 0.85,
    });
    if (!result.canceled) {
      result.assets.forEach((asset) => {
        addPhoto({
          propertyId: pid,
          category: target as PhotoCategory,
          url: asset.uri,
          filename: asset.fileName ?? asset.uri.split('/').pop() ?? 'upload',
          type: asset.type === 'video' ? 'video' : 'photo',
        });
      });
    }
  };

  // ─── Select / delete ──────────────────────────────────────────────────────
  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const cancelSelect = () => { setSelectMode(false); setSelectedIds(new Set()); };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    Alert.alert('Delete Photos', `Delete ${selectedIds.size} selected item(s)?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { deletePhotos([...selectedIds]); cancelSelect(); } },
    ]);
  };

  const handleDeleteAll = () => {
    if (activeTab === 'all') return;
    const deletable = currentPhotos.filter((p) => !isReadOnly(p)).length;
    if (deletable === 0) { Alert.alert('Nothing to delete', 'No uploaded photos in this category.'); return; }
    const catDef = CATEGORIES.find((c) => c.id === activeTab);
    Alert.alert(`Delete All ${catDef?.label}`, `Permanently delete all ${deletable} uploaded photo(s)?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete All', style: 'destructive', onPress: () => { deleteAllInCategory(pid, activeTab as PhotoCategory); cancelSelect(); } },
    ]);
  };

  // ─── Lightbox ─────────────────────────────────────────────────────────────
  const openPreview = (photo: DisplayPhoto, idx: number) => {
    if (selectMode) { if (!isReadOnly(photo)) toggleSelect(photo.id); return; }
    setPreviewPhoto(photo);
    setPreviewIndex(idx);
  };

  const navigatePreview = (dir: 1 | -1) => {
    const next = previewIndex + dir;
    if (next < 0 || next >= currentPhotos.length) return;
    setPreviewPhoto(currentPhotos[next]);
    setPreviewIndex(next);
  };

  // ─── Layout ───────────────────────────────────────────────────────────────
  const modalWidth = Math.min(screenWidth - 32, 900);
  const SIDEBAR_W = 140;
  const gridWidth = modalWidth - SIDEBAR_W - 2; // 2 for border
  const numCols = gridWidth >= 600 ? 5 : gridWidth >= 420 ? 4 : 3;
  const cellSize = Math.floor((gridWidth - 16 - (numCols - 1) * 6) / numCols);

  // Helper: format date
  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  // For "All" view: group photos by category
  const grouped: { cat: CatDef; items: DisplayPhoto[] }[] =
    activeTab === 'all'
      ? CATEGORIES.filter((c) => c.id !== 'all').map((c) => ({
          cat: c,
          items: byCategory(c.id as PhotoCategory),
        })).filter((g) => g.items.length > 0)
      : [];

  const activeCatDef = CATEGORIES.find((c) => c.id === activeTab)!;
  const totalCount = photos.filter((p) => p.propertyId === pid).length + maintenanceFromAppliance.length;

  return (
    <>
      {/* ── Main modal ─────────────────────────────────────────────────────── */}
      <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{
            backgroundColor: Colors.card,
            borderRadius: 16,
            width: modalWidth,
            maxHeight: '92%',
            overflow: 'hidden',
            shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 24, elevation: 12,
          }}>

            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 10 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="images-outline" size={18} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>Photos</Text>
                <Text style={{ fontSize: 11, color: Colors.textMuted }}>
                  {totalCount} item{totalCount !== 1 ? 's' : ''} across all categories
                </Text>
              </View>

              {/* Toolbar buttons */}
              <TouchableOpacity onPress={handleUpload} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 7 }}>
                <Ionicons name="cloud-upload-outline" size={14} color="white" />
                <Text style={{ fontSize: 12, color: 'white', fontWeight: '600' }}>Upload</Text>
              </TouchableOpacity>

              {!selectMode ? (
                currentPhotos.length > 0 && (
                  <TouchableOpacity onPress={() => setSelectMode(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 7 }}>
                    <Ionicons name="checkmark-circle-outline" size={14} color={Colors.textSecondary} />
                    <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Select</Text>
                  </TouchableOpacity>
                )
              ) : (
                <>
                  <TouchableOpacity onPress={handleDeleteSelected} disabled={selectedIds.size === 0}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: selectedIds.size > 0 ? '#FEF2F2' : Colors.background, borderWidth: 1, borderColor: selectedIds.size > 0 ? '#FCA5A5' : Colors.border, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 7 }}>
                    <Ionicons name="trash-outline" size={14} color={selectedIds.size > 0 ? '#EF4444' : Colors.textMuted} />
                    <Text style={{ fontSize: 12, color: selectedIds.size > 0 ? '#EF4444' : Colors.textMuted, fontWeight: '600' }}>
                      Delete{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={cancelSelect} style={{ borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 7 }}>
                    <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Cancel</Text>
                  </TouchableOpacity>
                </>
              )}

              {activeTab !== 'all' && currentPhotos.filter((p) => !isReadOnly(p)).length > 0 && (
                <TouchableOpacity onPress={handleDeleteAll} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#FCA5A5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 7 }}>
                  <Ionicons name="trash-bin-outline" size={13} color="#EF4444" />
                  <Text style={{ fontSize: 11, color: '#EF4444', fontWeight: '600' }}>Delete All</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity onPress={onClose} style={{ padding: 4, marginLeft: 2 }}>
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Body: sidebar + grid */}
            <View style={{ flexDirection: 'row', flex: 1, minHeight: 400, maxHeight: 560 }}>

              {/* ── Left sidebar – categories ─────────────────────────────── */}
              <View style={{ width: SIDEBAR_W, borderRightWidth: 1, borderRightColor: Colors.border, backgroundColor: Colors.background }}>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {CATEGORIES.map((cat) => {
                    const count = cat.id === 'all'
                      ? totalCount
                      : byCategory(cat.id as PhotoCategory).length;
                    const active = activeTab === cat.id;
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        onPress={() => { setActiveTab(cat.id as any); cancelSelect(); }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 8,
                          paddingHorizontal: 12,
                          paddingVertical: 12,
                          borderLeftWidth: 3,
                          borderLeftColor: active ? cat.color : 'transparent',
                          backgroundColor: active ? cat.bg : 'transparent',
                        }}>
                        <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: active ? cat.bg : '#F3F4F6', alignItems: 'center', justifyContent: 'center', borderWidth: active ? 1 : 0, borderColor: cat.color + '40' }}>
                          <Ionicons name={cat.icon as any} size={15} color={active ? cat.color : Colors.textMuted} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={{ fontSize: 12, fontWeight: active ? '700' : '500', color: active ? cat.color : Colors.textPrimary }} numberOfLines={1}>
                            {cat.label}
                          </Text>
                          {count > 0 && (
                            <Text style={{ fontSize: 10, color: active ? cat.color : Colors.textMuted }}>
                              {count} item{count !== 1 ? 's' : ''}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Upload hint */}
                <View style={{ padding: 10, borderTopWidth: 1, borderTopColor: Colors.border }}>
                  <Text style={{ fontSize: 9, color: Colors.textMuted, textAlign: 'center', lineHeight: 13 }}>
                    {activeTab !== 'all' ? activeCatDef.description : 'All photos & videos'}
                  </Text>
                </View>
              </View>

              {/* ── Right: photo grid ─────────────────────────────────────── */}
              <View style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={{ padding: 10 }}>

                  {currentPhotos.length === 0 ? (
                    /* Empty state */
                    <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 20 }}>
                      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: activeCatDef.bg, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                        <Ionicons name={activeCatDef.icon as any} size={32} color={activeCatDef.color} />
                      </View>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 }}>
                        No {activeCatDef.label} photos yet
                      </Text>
                      <Text style={{ fontSize: 12, color: Colors.textMuted, textAlign: 'center', marginBottom: 16 }}>
                        {activeCatDef.description}
                      </Text>
                      <TouchableOpacity onPress={handleUpload} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: activeCatDef.color, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8 }}>
                        <Ionicons name="cloud-upload-outline" size={15} color="white" />
                        <Text style={{ fontSize: 13, color: 'white', fontWeight: '600' }}>Upload Photos</Text>
                      </TouchableOpacity>
                    </View>

                  ) : activeTab === 'all' ? (
                    /* Grouped "All" view */
                    grouped.map(({ cat, items }) => (
                      <View key={cat.id} style={{ marginBottom: 18 }}>
                        {/* Section header */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                          <View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: cat.bg, alignItems: 'center', justifyContent: 'center' }}>
                            <Ionicons name={cat.icon as any} size={13} color={cat.color} />
                          </View>
                          <Text style={{ fontSize: 12, fontWeight: '700', color: cat.color }}>{cat.label}</Text>
                          <Text style={{ fontSize: 11, color: Colors.textMuted }}>· {items.length} item{items.length !== 1 ? 's' : ''}</Text>
                        </View>
                        {/* Grid */}
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                          {items.map((photo, idx) => {
                            // Compute flat index across all grouped items for lightbox nav
                            const flatIdx = allPhotos.findIndex((p) => p.id === photo.id);
                            return <PhotoCell key={photo.id} photo={photo} size={cellSize} selected={selectedIds.has(photo.id)} selectMode={selectMode} readonly={isReadOnly(photo)} onPress={() => openPreview(photo, flatIdx)} />;
                          })}
                        </View>
                      </View>
                    ))

                  ) : (
                    /* Single category flat grid */
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {currentPhotos.map((photo, idx) => (
                        <PhotoCell key={photo.id} photo={photo} size={cellSize} selected={selectedIds.has(photo.id)} selectMode={selectMode} readonly={isReadOnly(photo)} onPress={() => openPreview(photo, idx)} />
                      ))}
                    </View>
                  )}
                </ScrollView>

                {/* Footer */}
                {currentPhotos.length > 0 && (
                  <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: Colors.border, flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 11, color: Colors.textMuted }}>
                      {currentPhotos.length} item{currentPhotos.length !== 1 ? 's' : ''}
                      {selectMode && selectedIds.size > 0 ? ` · ${selectedIds.size} selected` : ''}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Lightbox ──────────────────────────────────────────────────────── */}
      {previewPhoto && (
        <Modal visible={!!previewPhoto} animationType="fade" transparent onRequestClose={() => setPreviewPhoto(null)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', justifyContent: 'center', alignItems: 'center' }}>

            {/* Top bar */}
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, paddingTop: 48, gap: 10, zIndex: 10 }}>
              <TouchableOpacity onPress={() => setPreviewPhoto(null)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={20} color="white" />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: 'white' }} numberOfLines={1}>{previewPhoto.filename}</Text>
                <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>
                  {fmtDate(previewPhoto.uploadedAt)}
                  {previewPhoto.source ? ` · ${previewPhoto.source}` : ''}
                  {' · '}{previewIndex + 1} / {currentPhotos.length}
                </Text>
              </View>
              {/* Category badge */}
              {(() => {
                const cat = CATEGORIES.find((c) => c.id === previewPhoto.category);
                return cat ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: cat.bg + 'CC', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                    <Ionicons name={cat.icon as any} size={12} color={cat.color} />
                    <Text style={{ fontSize: 11, color: cat.color, fontWeight: '600' }}>{cat.label}</Text>
                  </View>
                ) : null;
              })()}
              {!isReadOnly(previewPhoto) && (
                <TouchableOpacity
                  onPress={() => {
                    Alert.alert('Delete Photo', 'Delete this photo?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => {
                        deletePhotos([previewPhoto.id]);
                        const next = currentPhotos.filter((p) => p.id !== previewPhoto.id);
                        if (next.length === 0) { setPreviewPhoto(null); return; }
                        const ni = Math.min(previewIndex, next.length - 1);
                        setPreviewPhoto(next[ni]);
                        setPreviewIndex(ni);
                      }},
                    ]);
                  }}
                  style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(239,68,68,0.18)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="trash-outline" size={18} color="#EF4444" />
                </TouchableOpacity>
              )}
            </View>

            {/* Prev arrow */}
            {previewIndex > 0 && (
              <TouchableOpacity onPress={() => navigatePreview(-1)} style={{ position: 'absolute', left: 16, zIndex: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="chevron-back" size={24} color="white" />
              </TouchableOpacity>
            )}

            {/* Full image */}
            <Image
              source={{ uri: previewPhoto.url }}
              style={{ width: Dimensions.get('window').width * 0.88, height: Dimensions.get('window').height * 0.65 }}
              resizeMode="contain"
            />

            {/* Next arrow */}
            {previewIndex < currentPhotos.length - 1 && (
              <TouchableOpacity onPress={() => navigatePreview(1)} style={{ position: 'absolute', right: 16, zIndex: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="chevron-forward" size={24} color="white" />
              </TouchableOpacity>
            )}

            {/* Thumbnail strip */}
            <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 24, paddingTop: 10, backgroundColor: 'rgba(0,0,0,0.5)' }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}>
                {currentPhotos.map((p, idx) => (
                  <TouchableOpacity key={p.id} onPress={() => { setPreviewPhoto(p); setPreviewIndex(idx); }}>
                    <Image
                      source={{ uri: p.url }}
                      style={{ width: 52, height: 52, borderRadius: 6, borderWidth: idx === previewIndex ? 2 : 0, borderColor: 'white', opacity: idx === previewIndex ? 1 : 0.55 }}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

          </View>
        </Modal>
      )}
    </>
  );
}

// ─── Reusable photo cell ─────────────────────────────────────────────────────
function PhotoCell({ photo, size, selected, selectMode, readonly, onPress }: {
  photo: DisplayPhoto;
  size: number;
  selected: boolean;
  selectMode: boolean;
  readonly: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={{ width: size, height: size, borderRadius: 8, overflow: 'hidden', borderWidth: selected ? 3 : 1, borderColor: selected ? Colors.primary : Colors.border, backgroundColor: Colors.background, position: 'relative' }}>
      <Image source={{ uri: photo.url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />

      {/* Video badge */}
      {photo.type === 'video' && (
        <View style={{ position: 'absolute', bottom: 4, left: 4, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Ionicons name="videocam" size={9} color="white" />
          <Text style={{ fontSize: 8, color: 'white', fontWeight: '700' }}>VID</Text>
        </View>
      )}

      {/* Source tag */}
      {photo.source && (
        <View style={{ position: 'absolute', top: 4, left: 4, backgroundColor: 'rgba(26,92,56,0.7)', borderRadius: 3, paddingHorizontal: 4, paddingVertical: 2 }}>
          <Text style={{ fontSize: 7, color: 'white', fontWeight: '700' }}>{photo.source.slice(0, 8).toUpperCase()}</Text>
        </View>
      )}

      {/* Selection circle */}
      {selectMode && !readonly && (
        <View style={{ position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: selected ? Colors.primary : 'rgba(255,255,255,0.85)', borderWidth: 2, borderColor: selected ? Colors.primary : Colors.border, alignItems: 'center', justifyContent: 'center' }}>
          {selected && <Ionicons name="checkmark" size={11} color="white" />}
        </View>
      )}
    </TouchableOpacity>
  );
}
