import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import type { Asset } from '../../stores/assetStore';

interface Props {
  asset: Asset;
  onEdit: () => void;
  onToggle: () => void;
}

function getAssetMetrics(asset: Asset) {
  const currentYear = new Date().getFullYear();
  const remainingYears = (asset.installedYear + asset.expectedLifeYears) - currentYear;
  const healthPct = Math.max(0, Math.min(1, remainingYears / (asset.expectedLifeYears || 1)));
  const status: 'good' | 'monitor' | 'replace' =
    healthPct > 0.5 ? 'good' : healthPct > 0.2 ? 'monitor' : 'replace';
  return { remainingYears, healthPct, status };
}

export default function AssetExpanded({ asset, onEdit, onToggle }: Props) {
  const { remainingYears, healthPct, status } = getAssetMetrics(asset);
  const statusColor = status === 'good' ? Colors.success : status === 'monitor' ? Colors.warning : Colors.danger;
  const statusLabel = status === 'good' ? 'Good' : status === 'monitor' ? 'Monitor' : 'Replace soon';

  const expDate = asset.warrantyExpiry ? new Date(asset.warrantyExpiry) : null;
  const warrantyActive = expDate && expDate > new Date();
  const warrantyLabel = expDate
    ? (warrantyActive ? `Active · ${expDate.getFullYear()}` : 'Expired')
    : '—';

  const fields = [
    { label: 'Category', value: asset.category },
    { label: 'Installed', value: String(asset.installedYear) },
    { label: 'Expected Life', value: `${asset.expectedLifeYears} yr` },
    { label: 'Remaining', value: remainingYears > 0 ? `${remainingYears} yr` : 'Expired' },
    { label: 'Warranty', value: warrantyLabel },
    { label: 'Status', value: statusLabel },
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
          onPress={onEdit}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card }}
        >
          <Ionicons name="create-outline" size={14} color={Colors.textSecondary} />
          <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onToggle}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 8, marginLeft: 'auto' as any }}
        >
          <Ionicons name="chevron-up" size={13} color={Colors.textSecondary} />
          <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Minimize</Text>
        </TouchableOpacity>
      </View>

      <View style={{ padding: 14 }}>
        <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, padding: 14 }}>
          <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.5, marginBottom: 10 }}>
            ASSET DETAILS
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {fields.map(f => (
              <View key={f.label} style={{ minWidth: 110 }}>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.4, marginBottom: 2 }}>
                  {f.label.toUpperCase()}
                </Text>
                {f.label === 'Status' ? (
                  <Text style={{ fontSize: 13, fontWeight: '700', color: statusColor }}>{f.value}</Text>
                ) : f.label === 'Remaining' ? (
                  <Text style={{ fontSize: 13, fontWeight: '700', color: statusColor }}>{f.value}</Text>
                ) : (
                  <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{f.value}</Text>
                )}
              </View>
            ))}
          </View>
          {asset.notes ? (
            <Text style={{ fontSize: 12, color: Colors.textSecondary, fontStyle: 'italic', marginTop: 10 }}>
              {asset.notes}
            </Text>
          ) : null}
          {/* Lifecycle bar */}
          <View style={{ marginTop: 14 }}>
            <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.4, marginBottom: 6 }}>
              LIFECYCLE
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontSize: 11, color: statusColor, fontWeight: '700', minWidth: 40 }}>
                {Math.round(healthPct * 100)}%
              </Text>
              <View style={{ flex: 1, height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' }}>
                <View style={{ height: 6, width: `${Math.round(healthPct * 100)}%`, backgroundColor: statusColor, borderRadius: 3 }} />
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
