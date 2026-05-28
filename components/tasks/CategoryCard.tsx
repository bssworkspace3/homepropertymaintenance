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
};

export function CategoryCard({ category, tasks, onViewPress, onLongPress, totalSpend, buttonColor }: Props) {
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
        flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 14, paddingVertical: 10,
        backgroundColor: catColor + '14',
      }}>
        <View style={{
          width: 30, height: 30, borderRadius: 8,
          backgroundColor: catColor + '28',
          alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Ionicons name={category.icon as any} size={16} color={catColor} />
        </View>
        <Text
          style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary, flex: 1, lineHeight: 17 }}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {category.name}
        </Text>
      </View>

      {/* Card body */}
      <View style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 14 }}>
        {/* Task count — centered */}
        <Text style={{ fontSize: 11, color: Colors.textMuted, textAlign: 'center', marginBottom: 8 }}>
          {tasks.length} task{tasks.length !== 1 ? 's' : ''} · {dueCount} due
        </Text>

        {/* YTD spend — centered */}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 2, marginBottom: 12, justifyContent: 'center' }}>
          <Text style={{ fontSize: 24, fontWeight: '900', color: Colors.textPrimary, letterSpacing: -0.5 }}>
            ${(totalSpend ?? 0).toLocaleString()}
          </Text>
          <Text style={{ fontSize: 10, color: Colors.textMuted, fontWeight: '600' }}>YTD</Text>
        </View>

        {/* View button */}
        <View style={{ backgroundColor: Colors.accentBlueBg, borderRadius: 8, paddingVertical: 8, alignItems: 'center' }}>
          <Text style={{ fontSize: 12, color: Colors.accent, fontWeight: '700' }}>View →</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default CategoryCard;
