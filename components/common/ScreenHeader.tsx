import { View, Text, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants';

type Props = {
  title: string;
  onBack: () => void;
  breadcrumbs?: string[];
  rightElement?: React.ReactNode;
};

export default function ScreenHeader({ title, onBack, breadcrumbs, rightElement }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isMobile = width < 768;

  if (isMobile) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: (insets.top || 0) + 8, paddingBottom: 12, backgroundColor: Colors.headerBg, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
        <TouchableOpacity onPress={onBack} style={{ flexDirection: 'row', alignItems: 'center', gap: 2, width: 70 }}>
          <Ionicons name="chevron-back" size={20} color={Colors.primary} />
          <Text style={{ fontSize: 14, color: Colors.primary, fontWeight: '600' }}>Back</Text>
        </TouchableOpacity>
        <Text style={{ flex: 1, fontSize: 17, fontWeight: '700', color: Colors.textPrimary, textAlign: 'center' }} numberOfLines={1}>{title}</Text>
        <View style={{ width: 70, alignItems: 'flex-end' }}>{rightElement ?? null}</View>
      </View>
    );
  }

  const crumbs = breadcrumbs ?? [];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: Colors.headerBg, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <TouchableOpacity onPress={onBack}><Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '500' }}>Home</Text></TouchableOpacity>
        {crumbs.map((crumb, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontSize: 13, color: Colors.textMuted }}>›</Text>
            <Text style={{ fontSize: 13, color: Colors.textMuted }}>{crumb}</Text>
          </View>
        ))}
        <Text style={{ fontSize: 13, color: Colors.textMuted }}>›</Text>
        <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>{title}</Text>
      </View>
      {rightElement ?? null}
    </View>
  );
}
