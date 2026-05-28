import { ReactNode } from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../constants';

type Props = {
  title: string;
  amount: string;
  icon: ReactNode;
  trendColor: string;
  style?: ViewStyle;
};

function Sparkline({ color }: { color: string }) {
  return (
    <View style={styles.sparklineContainer}>
      <View style={[styles.sparklineLine, { backgroundColor: color }]} />
    </View>
  );
}

export function SummaryCard({ title, amount, icon, trendColor, style }: Props) {
  return (
    <View style={[styles.card, style]}>
      {/* Top row: icon circle + title */}
      <View style={styles.topRow}>
        <View style={styles.iconCircle}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: trendColor, opacity: 0.12, borderRadius: 16 }]} />
          {icon}
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
      </View>

      {/* Amount + sparkline */}
      <View style={styles.bottomRow}>
        <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
          {amount}
        </Text>
        <Sparkline color={trendColor} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    justifyContent: 'space-between',
    minHeight: 100,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  amount: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    flex: 1,
  },
  sparklineContainer: {
    width: 48,
    height: 24,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    overflow: 'hidden',
    marginLeft: 4,
  },
  sparklineLine: {
    width: 56,
    height: 2,
    borderRadius: 1,
    opacity: 0.75,
    transform: [{ rotate: '-18deg' }, { translateY: -6 }],
  },
});

export default SummaryCard;
