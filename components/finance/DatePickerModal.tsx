import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';

const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

type Props = {
  visible: boolean;
  value: string; // YYYY-MM-DD
  onSelect: (iso: string) => void;
  onClose: () => void;
};

export default function DatePickerModal({ visible, value, onSelect, onClose }: Props) {
  const [viewYear, setViewYear] = useState(new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(new Date().getMonth());

  useEffect(() => {
    if (visible) {
      const d = value ? new Date(value + 'T12:00:00') : new Date();
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  }, [visible, value]);

  const today = new Date();
  const firstDow = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const rows: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  const goBack = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };

  const goForward = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const pickDay = (day: number) => {
    const mm = String(viewMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    onSelect(`${viewYear}-${mm}-${dd}`);
  };

  const isoForDay = (day: number) =>
    `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      {/* Backdrop — closes on tap */}
      <TouchableOpacity
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}
        onPress={onClose}
        activeOpacity={1}
      >
        {/* Calendar card — stops backdrop tap propagation */}
        <TouchableOpacity activeOpacity={1} style={{ backgroundColor: Colors.card, borderRadius: 16, width: 300, overflow: 'hidden', shadowColor: Colors.shadow, shadowOpacity: 0.25, shadowRadius: 20, elevation: 10 }}>

          {/* Month navigation */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
            <TouchableOpacity onPress={goBack} style={{ padding: 6 }}>
              <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
            <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </Text>
            <TouchableOpacity onPress={goForward} style={{ padding: 6 }}>
              <Ionicons name="chevron-forward" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={{ paddingHorizontal: 12, paddingTop: 10, paddingBottom: 6 }}>
            {/* Day headers */}
            <View style={{ flexDirection: 'row', marginBottom: 6 }}>
              {DAY_LABELS.map(d => (
                <View key={d} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: Colors.textMuted }}>{d}</Text>
                </View>
              ))}
            </View>

            {/* Day grid */}
            {rows.map((row, ri) => (
              <View key={ri} style={{ flexDirection: 'row', marginBottom: 2 }}>
                {Array.from({ length: 7 }, (_, ci) => {
                  const day = row[ci] ?? null;
                  if (!day) return <View key={ci} style={{ flex: 1 }} />;
                  const iso = isoForDay(day);
                  const sel = value === iso;
                  const isT = today.getFullYear() === viewYear && today.getMonth() === viewMonth && today.getDate() === day;
                  return (
                    <TouchableOpacity
                      key={ci}
                      onPress={() => pickDay(day)}
                      style={{ flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 18, backgroundColor: sel ? Colors.primary : 'transparent' }}>
                      <Text style={{ fontSize: 13, fontWeight: sel || isT ? '700' : '400', color: sel ? Colors.white : isT ? Colors.primary : Colors.textPrimary }}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          {/* Footer */}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border }}>
            <TouchableOpacity onPress={onClose} style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: Colors.background }}>
              <Text style={{ fontSize: 13, color: Colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}
