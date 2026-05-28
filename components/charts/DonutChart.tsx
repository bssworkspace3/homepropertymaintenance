import { View, Text } from 'react-native';
import Svg, { Circle, G, Text as SvgText } from 'react-native-svg';
import { Colors } from '../../constants';

type Props = {
  data: { label: string; value: number; color: string }[];
  width: number;
  showLegend?: boolean;
};

function fmtAmount(v: number): string {
  if (v >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
  if (v >= 1000) return `$${(v / 1000).toFixed(1)}k`;
  return `$${Math.round(v)}`;
}

export default function DonutChart({ data, width, showLegend = true }: Props) {
  const size = Math.min(width, 200);
  const strokeWidth = 32;
  const r = (size - strokeWidth) / 2 - 4;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const total = data.reduce((sum, d) => sum + d.value, 0);

  let cumulative = 0;
  const segments = data.map((d) => {
    const ratio = total > 0 ? d.value / total : 0;
    const dash = ratio * circumference;
    const offset = cumulative;
    cumulative += dash;
    // midpoint angle in screen coords (top = -π/2)
    const midAngle = -Math.PI / 2 + ((offset + dash / 2) / circumference) * 2 * Math.PI;
    return {
      ...d,
      dash,
      offset,
      labelX: cx + r * Math.cos(midAngle),
      labelY: cy + r * Math.sin(midAngle),
    };
  });

  return (
    <View>
      <View style={{ alignItems: 'center' }}>
        <Svg width={size} height={size}>
          <G transform={`rotate(-90, ${cx}, ${cy})`}>
            {segments.map((seg) =>
              seg.dash > 0 ? (
                <Circle
                  key={seg.label}
                  cx={cx} cy={cy} r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                  strokeDashoffset={-seg.offset}
                  strokeLinecap="butt"
                />
              ) : null
            )}
          </G>

          {/* Amount labels on each segment */}
          {segments.map((seg) =>
            seg.dash > (circumference * 0.08) ? (
              <SvgText
                key={`lbl-${seg.label}`}
                x={seg.labelX}
                y={seg.labelY}
                textAnchor="middle"
                alignmentBaseline="central"
                fontSize="9"
                fontWeight="700"
                fill="white"
              >
                {fmtAmount(seg.value)}
              </SvgText>
            ) : null
          )}
        </Svg>
      </View>

      {showLegend && (
        <View style={{ gap: 6, marginTop: 8 }}>
          {data.map((item) => (
            <View key={item.label} style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: item.color }} />
                <Text style={{ fontSize: 13, color: Colors.textSecondary }}>{item.label}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 13, color: Colors.textPrimary, fontWeight: '600' }}>
                  ${item.value.toFixed(2)}
                </Text>
                <Text style={{ fontSize: 12, color: Colors.textMuted }}>
                  ({total > 0 ? ((item.value / total) * 100).toFixed(0) : 0}%)
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
