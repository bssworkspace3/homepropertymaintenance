import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useAssetStore } from '../../stores';
import type { Asset } from '../../stores/assetStore';
import AddAssetModal from './AddAssetModal';
import CardRow from '../CardRow';
import AssetExpanded from '../expanded/AssetExpanded';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'replace', label: 'Replace soon' },
  { key: 'monitor', label: 'Monitor' },
  { key: 'warranty', label: 'Warranty active' },
] as const;

type FilterKey = typeof FILTERS[number]['key'];

const CATEGORY_ICONS: Record<string, string> = {
  'HVAC': 'thermometer-outline',
  'Appliances': 'cube-outline',
  'Electrical': 'flash-outline',
  'Plumbing': 'water-outline',
  'Roofing': 'home-outline',
  'Exterior': 'sunny-outline',
  'Interior': 'bed-outline',
  'Landscaping': 'leaf-outline',
  'Security': 'shield-outline',
  'Structural': 'build-outline',
};

function getAssetMetrics(asset: Asset) {
  const currentYear = new Date().getFullYear();
  const endYear = (asset.installedYear ?? currentYear) + (asset.expectedLifeYears ?? 1);
  const remainingYears = endYear - currentYear;
  const healthPct = Math.max(0, Math.min(1, remainingYears / (asset.expectedLifeYears ?? 1)));

  let status: 'good' | 'monitor' | 'replace';
  if (healthPct > 0.5) status = 'good';
  else if (healthPct > 0.2) status = 'monitor';
  else status = 'replace';

  return { remainingYears, endYear, healthPct, status };
}

type Props = { propertyId: string | null };

export default function AssetLifecycleTracker({ propertyId }: Props) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editAsset, setEditAsset] = useState<Asset | null>(null);
  const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null);

  const { assets, deleteAsset } = useAssetStore();

  const filtered = assets.filter((a) => {
    if (filter === 'all') return true;
    const { status } = getAssetMetrics(a);
    if (filter === 'replace') return status === 'replace';
    if (filter === 'monitor') return status === 'monitor';
    if (filter === 'warranty') return !!a.warrantyExpiry && new Date(a.warrantyExpiry) > new Date();
    return true;
  });

  const grouped: Record<string, Asset[]> = {};
  filtered.forEach((a) => {
    if (!grouped[a.category]) grouped[a.category] = [];
    grouped[a.category].push(a);
  });
  const categoryKeys = Object.keys(grouped).sort((a, b) => a.localeCompare(b));

  const totalNeedAttention = assets.filter((a) => getAssetMetrics(a).status !== 'good').length;

  async function confirmDelete(asset: Asset) {
    await deleteAsset(asset.id);
    setDeleteTarget(null);
    if (expandedAssetId === asset.id) setExpandedAssetId(null);
  }

  return (
    <View style={{ backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', marginTop: 14 }}>

      {/* Header */}
      <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Ionicons name="layers-outline" size={17} color={Colors.primary} />
          <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>
            🏗️ Asset Lifecycle &amp; Warranty
          </Text>
          <View style={{ backgroundColor: Colors.background, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: Colors.border }}>
            <Text style={{ fontSize: 11, fontWeight: '500', color: Colors.textSecondary }}>{assets.length} items</Text>
          </View>
          <TouchableOpacity
            onPress={() => { setEditAsset(null); setShowAddModal(true); }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 7 }}
          >
            <Ionicons name="add" size={14} color={Colors.white} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.white }}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {/* Filter pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {FILTERS.map((f) => {
              const isActive = filter === f.key;
              const count = f.key === 'all' ? assets.length
                : assets.filter((a) => {
                  if (f.key === 'replace') return getAssetMetrics(a).status === 'replace';
                  if (f.key === 'monitor') return getAssetMetrics(a).status === 'monitor';
                  if (f.key === 'warranty') return !!a.warrantyExpiry && new Date(a.warrantyExpiry) > new Date();
                  return false;
                }).length;
              return (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => setFilter(f.key)}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 5,
                    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
                    borderWidth: 1,
                    borderColor: isActive ? Colors.primary : Colors.border,
                    backgroundColor: isActive ? Colors.primary : Colors.card,
                  }}
                >
                  {f.key === 'replace' && <Ionicons name="warning-outline" size={12} color={isActive ? Colors.white : Colors.danger} />}
                  <Text style={{ fontSize: 12, fontWeight: '600', color: isActive ? Colors.white : Colors.textSecondary }}>{f.label}</Text>
                  <View style={{ minWidth: 18, height: 16, borderRadius: 8, backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : Colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: isActive ? Colors.white : Colors.textMuted }}>{count}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {filtered.length === 0 ? (
        <View style={{ paddingVertical: 40, alignItems: 'center', gap: 8 }}>
          <Ionicons name="layers-outline" size={36} color={Colors.border} />
          <Text style={{ fontSize: 14, color: Colors.textMuted }}>No assets tracked yet</Text>
          <TouchableOpacity onPress={() => { setEditAsset(null); setShowAddModal(true); }}>
            <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '600' }}>+ Add your first asset</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          {categoryKeys.map((cat) => {
            const catAssets = [...grouped[cat]].sort((a, b) => getAssetMetrics(a).remainingYears - getAssetMetrics(b).remainingYears);
            const catIcon = (CATEGORY_ICONS[cat] ?? 'cube-outline') as any;
            return (
              <View key={cat}>
                {/* Category group header */}
                <View style={{
                  flexDirection: 'row', alignItems: 'center', gap: 8,
                  paddingHorizontal: 14, paddingVertical: 8,
                  backgroundColor: Colors.background,
                  borderTopWidth: 1, borderTopColor: Colors.border,
                }}>
                  <Ionicons name={catIcon} size={13} color={Colors.textSecondary} />
                  <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textSecondary, flex: 1, letterSpacing: 0.5, textTransform: 'uppercase' }}>{cat}</Text>
                  <View style={{ minWidth: 20, height: 18, borderRadius: 9, backgroundColor: Colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.textSecondary }}>{catAssets.length}</Text>
                  </View>
                </View>

                {catAssets.map((asset) => {
                  const { remainingYears, healthPct, status } = getAssetMetrics(asset);
                  const accentColor = status === 'replace' ? Colors.danger : status === 'monitor' ? Colors.warning : Colors.success;
                  const iconName = (asset.icon ?? CATEGORY_ICONS[asset.category] ?? 'cube-outline') as any;
                  const isOpen = expandedAssetId === asset.id;
                  const exp = asset.warrantyExpiry;
                  const isWarrantyActive = !!exp && new Date(exp) > new Date();
                  const warrantyYear = exp ? new Date(exp).getFullYear() : null;
                  const statusBg = status === 'replace' ? Colors.dangerBg : status === 'monitor' ? Colors.accentOrangeBg : Colors.successBg;
                  const statusLabel = status === 'good' ? 'Good' : status === 'monitor' ? 'Monitor' : 'Replace soon';
                  const remainingLabel = remainingYears > 0 ? `${remainingYears} yr${remainingYears !== 1 ? 's' : ''} left` : 'Expired';

                  return (
                    <CardRow
                      key={asset.id}
                      accentColor={accentColor}
                      icon={
                        <View style={{ width: 34, height: 34, borderRadius: 7, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name={iconName} size={16} color={Colors.primary} />
                        </View>
                      }
                      name={asset.name}
                      subtitle={`${asset.installedYear} · ${asset.expectedLifeYears}yr life${exp ? (isWarrantyActive ? ` · warranty ${warrantyYear}` : ' · warranty expired') : ''}`}
                      primaryValue={remainingLabel}
                      badges={
                        <View style={{ flexDirection: 'row', gap: 4 }}>
                          <View style={{ backgroundColor: statusBg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                            <Text style={{ fontSize: 9, fontWeight: '700', color: accentColor }}>{statusLabel}</Text>
                          </View>
                          {isWarrantyActive && (
                            <View style={{ backgroundColor: Colors.successBg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                              <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.success }}>Warranty {warrantyYear}</Text>
                            </View>
                          )}
                        </View>
                      }
                      barPercent={Math.round(healthPct * 100)}
                      barLabel={remainingLabel}
                      isOpen={isOpen}
                      onToggle={() => setExpandedAssetId(isOpen ? null : asset.id)}
                      onDelete={() => setDeleteTarget(asset)}
                      expandedContent={
                        <AssetExpanded
                          asset={asset}
                          onEdit={() => { setEditAsset(asset); setShowAddModal(true); }}
                          onToggle={() => setExpandedAssetId(null)}
                        />
                      }
                    />
                  );
                })}
              </View>
            );
          })}

          {/* Footer */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background }}>
            <Text style={{ fontSize: 12, color: Colors.textMuted }}>
              {filtered.length} asset{filtered.length !== 1 ? 's' : ''} · {totalNeedAttention} need attention
            </Text>
          </View>
        </View>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24, zIndex: 999 }}>
          <View style={{ backgroundColor: Colors.card, borderRadius: 16, padding: 24, width: '100%', maxWidth: 380 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: 8 }}>Delete Asset?</Text>
            <Text style={{ fontSize: 14, color: Colors.textSecondary, marginBottom: 20 }}>Are you sure you want to delete "{deleteTarget.name}"?</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={() => setDeleteTarget(null)} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' }}>
                <Text style={{ fontSize: 14, color: Colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => confirmDelete(deleteTarget)} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: Colors.danger, alignItems: 'center' }}>
                <Text style={{ fontSize: 14, color: Colors.white, fontWeight: '700' }}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      <AddAssetModal
        visible={showAddModal}
        onClose={() => { setShowAddModal(false); setEditAsset(null); }}
        editAsset={editAsset}
        propertyId={propertyId ?? ''}
      />
    </View>
  );
}
