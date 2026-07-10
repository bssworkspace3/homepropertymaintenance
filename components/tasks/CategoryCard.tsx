import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Category, Task } from '../../lib/types';
import { Colors } from '../../constants';

type Props = {
  category: Category;
  tasks: Task[];
  onViewPress: () => void;
  onLongPress?: () => void;
  totalSpend?: number;
  buttonColor: string;
  compact?: boolean;
};

export function CategoryCard({ category, tasks, onViewPress, onLongPress, totalSpend, buttonColor, compact }: Props) {
  const dueCount = tasks.filter(t => t.status === 'overdue' || t.status === 'due_soon').length;
  const catColor = category.color ?? Colors.primary;

  return (
    <TouchableOpacity onPress={onViewPress} onLongPress={onLongPress} delayLongPress={500} activeOpacity={0.75} style={{
      backgroundColor: Colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.border,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOpacity: 0.04,
      shadowRadius: 4,
      elevation: 1,
    }}>
      {/* Title area with light category-tinted shade */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', gap: compact ? 6 : 8,
        paddingHorizontal: compact ? 10 : 14, paddingVertical: compact ? 8 : 10,
        backgroundColor: catColor + '14',
      }}>
        <View style={{
          width: compact ? 24 : 30, height: compact ? 24 : 30, borderRadius: compact ? 6 : 8,
          backgroundColor: catColor + '28',
          alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Ionicons name={category.icon as any} size={compact ? 13 : 16} color={catColor} />
        </View>
        <Text
          style={{ fontSize: compact ? 11 : 13, fontWeight: '700', color: Colors.textPrimary, flex: 1, lineHeight: compact ? 14 : 17 }}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {category.name}
        </Text>
      </View>

      {/* Card body */}
      <View style={{ paddingHorizontal: compact ? 10 : 14, paddingTop: compact ? 8 : 10, paddingBottom: compact ? 10 : 14 }}>
        {/* Task count — centered */}
        <Text style={{ fontSize: compact ? 10 : 11, color: Colors.textMuted, textAlign: 'center', marginBottom: compact ? 4 : 8 }}>
          {tasks.length} task{tasks.length !== 1 ? 's' : ''} · {dueCount} due
        </Text>

        {/* YTD spend — centered */}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 2, marginBottom: compact ? 8 : 12, justifyContent: 'center' }}>
          <Text style={{ fontSize: compact ? 18 : 24, fontWeight: '900', color: Colors.textPrimary, letterSpacing: -0.5 }}>
            ${(totalSpend ?? 0).toLocaleString()}
          </Text>
          <Text style={{ fontSize: compact ? 9 : 10, color: Colors.textMuted, fontWeight: '600' }}>YTD</Text>
        </View>

        {/* View button */}
        <View style={{ backgroundColor: Colors.accentBlueBg, borderRadius: 8, paddingVertical: compact ? 6 : 8, alignItems: 'center' }}>
          <Text style={{ fontSize: compact ? 11 : 12, color: Colors.accent, fontWeight: '700' }}>View →</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default CategoryCard;
