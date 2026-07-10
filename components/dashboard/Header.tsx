import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';

type Props = {
  propertyName: string;
  propertyAddress: string;
  onPropertySwitcherPress: () => void;
  onSearchPress?: () => void;
  onPhotosPress?: () => void;
  onBellPress?: () => void;
  reminderCount?: number;
};

export function Header({
  propertyName,
  propertyAddress,
  onPropertySwitcherPress,
  onSearchPress,
  onPhotosPress,
  onBellPress,
  reminderCount = 0,
}: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isMobile = width < 768;

  return (
    <View style={[
      styles.container,
      { paddingTop: (insets.top || 0) + (isMobile ? 8 : 10) },
      isMobile ? { flexDirection: 'column', alignItems: 'stretch' } : {},
    ]}>
      {isMobile ? (
        <>
          {/* App title */}
          <Text style={styles.mobileTitle}>Home &amp; Property Maintenance</Text>

          {/* Property switcher + icons row */}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity style={{ flex: 1, marginRight: 8 }} onPress={onPropertySwitcherPress} activeOpacity={0.75}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, flexShrink: 1 }} numberOfLines={1}>
                  {propertyName}
                </Text>
                <Ionicons name="chevron-down" size={12} color={Colors.textSecondary} />
              </View>
              {propertyAddress ? (
                <Text style={{ fontSize: 11, color: Colors.textMuted, marginTop: 1 }} numberOfLines={1}>
                  {propertyAddress}
                </Text>
              ) : null}
            </TouchableOpacity>

            {/* Right: icon buttons */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <TouchableOpacity onPress={onSearchPress} style={styles.mobileIconBtn}>
                <Ionicons name="search-outline" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>

              <TouchableOpacity onPress={onPhotosPress} style={styles.mobileIconBtn}>
                <Ionicons name="images-outline" size={22} color={Colors.primary} />
              </TouchableOpacity>

              <TouchableOpacity onPress={onBellPress} style={[styles.mobileIconBtn, { position: 'relative' }]}>
                <Ionicons name="notifications-outline" size={22} color={reminderCount > 0 ? Colors.warning : Colors.textSecondary} />
                {reminderCount > 0 && (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeText}>{reminderCount > 9 ? '9+' : reminderCount}</Text>
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.avatar}>
                <Text style={styles.avatarText}>B</Text>
              </View>
            </View>
          </View>
        </>
      ) : (
        <>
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

            <TouchableOpacity onPress={onBellPress} style={styles.bellButton}>
              <Ionicons name="notifications-outline" size={20} color={reminderCount > 0 ? Colors.warning : Colors.textSecondary} />
              {reminderCount > 0 && (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>{reminderCount > 9 ? '9+' : reminderCount}</Text>
                </View>
              )}
            </TouchableOpacity>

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
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.headerBg,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  mobileTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  mobileIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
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
  bellButton: {
    position: 'relative',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  bellBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  bellBadgeText: {
    fontSize: 8,
    color: Colors.white,
    fontWeight: '800',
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
    maxWidth: 200,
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
