import { View, Text } from 'react-native';
import { Colors } from '../../constants';

type Props = {
  data: { x: string | number; y: number }[];
  width: number;
  label?: string;
};

export default function BarChart({ data, width, label }: Props) {
  const maxValue = Math.max(...data.map(d => d.y), 1);
  const chartHeight = 100;
  const usableWidth = width - 40;
  const barWidth = Math.floor(usableWidth / data.length) - 3;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(r => maxValue * r);

  return (
    <View>
      {label && (
        <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 4 }}>
          {label}
        </Text>
      )}
      <View style={{ flexDirection: 'row' }}>
        {/* Y-axis labels */}
        <View style={{ width: 36, height: chartHeight, justifyContent: 'space-between', alignItems: 'flex-end', paddingRight: 4 }}>
          {[...yTicks].reverse().map((v, i) => (
            <Text key={i} style={{ fontSize: 8, color: Colors.textMuted }}>
              {v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v.toFixed(0)}
            </Text>
          ))}
        </View>

        {/* Bars */}
        <View style={{ flex: 1 }}>
          {/* Grid lines */}
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: chartHeight, justifyContent: 'space-between' }}>
            {yTicks.map((_, i) => (
              <View key={i} style={{ height: 1, backgroundColor: Colors.border }} />
            ))}
          </View>

          {/* Bar columns */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: chartHeight, gap: 3 }}>
            {data.map((item) => {
              const barH = maxValue > 0 ? (item.y / maxValue) * chartHeight : 0;
              return (
                <View key={String(item.x)} style={{ flex: 1, alignItems: 'center' }}>
                  <View style={{
                    width: barWidth,
                    height: Math.max(barH, barH > 0 ? 2 : 0),
                    backgroundColor: Colors.primary,
                    borderTopLeftRadius: 3,
                    borderTopRightRadius: 3,
                    opacity: 0.85,
                  }} />
                </View>
              );
            })}
          </View>

          {/* X-axis labels */}
          <View style={{ flexDirection: 'row', gap: 3, marginTop: 4 }}>
            {data.map((item) => (
              <Text key={String(item.x)} style={{
                flex: 1,
                fontSize: 8,
                color: Colors.textMuted,
                textAlign: 'center',
              }}>
                {String(item.x)}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
