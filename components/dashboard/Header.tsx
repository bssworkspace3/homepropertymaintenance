import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';

type Props = {
  propertyName: string;
  propertyAddress: string;
  onPropertySwitcherPress: () => void;
  onSearchPress?: () => void;
  onPhotosPress?: () => void;
};

export function Header({
  propertyName,
  propertyAddress,
  onPropertySwitcherPress,
  onSearchPress,
  onPhotosPress,
}: Props) {
  return (
    <View style={styles.container}>
      {/* Left: spacer */}
      <View style={styles.side} />

      {/* Center: title */}
      <Text style={styles.title} numberOfLines={1}>
        Home &amp; Property Maintenance
      </Text>

      {/* Right: search + photo + property switcher + avatar */}
      <View style={[styles.side, styles.rightRow]}>
        <TouchableOpacity onPress={onSearchPress} style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={Colors.textSecondary} />
          <Text style={styles.searchPlaceholder}>Search...</Text>
        </TouchableOpacity>

        {/* Photo icon — next to property address switcher */}
        <TouchableOpacity onPress={onPhotosPress} style={styles.photoButton}>
          <Ionicons name="images-outline" size={18} color={Colors.primary} />
          <Text style={styles.photoLabel}>Photos</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onPropertySwitcherPress} style={styles.switcherButton}>
          <View style={styles.switcherText}>
            <Text style={styles.switcherLabel} numberOfLines={1}>{propertyName}</Text>
            <Text style={styles.switcherAddress} numberOfLines={1}>{propertyAddress}</Text>
          </View>
          <Ionicons name="chevron-down" size={14} color={Colors.textSecondary} style={{ marginLeft: 2 }} />
        </TouchableOpacity>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>B</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.headerBg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  side: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
    textAlign: 'center',
    flexShrink: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: Colors.background,
    minWidth: 200,
  },
  searchPlaceholder: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: Colors.primaryLight,
  },
  photoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
  switcherButton: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 140,
  },
  switcherText: {
    alignItems: 'flex-end',
  },
  switcherLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 14,
  },
  switcherAddress: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 16,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default Header;
