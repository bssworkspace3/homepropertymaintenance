import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Reminder } from '../../lib/types';
import { Colors } from '../../constants';
import { useReminderStore } from '../../stores';

type Props = {
  reminder: Reminder;
};

const getDueDateStatus = (dueDateStr?: string): 'overdue' | 'due_soon' | 'pending' => {
  if (!dueDateStr) return 'pending';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDate = new Date(dueDateStr);
  dueDate.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'overdue';
  if (diffDays <= 7) return 'due_soon';
  return 'pending';
};

const getBarColor = (status: 'overdue' | 'due_soon' | 'pending') => {
  if (status === 'overdue') return Colors.danger;
  if (status === 'due_soon') return Colors.warning;
  return Colors.border;
};

const getDateColor = (status: 'overdue' | 'due_soon' | 'pending') => {
  if (status === 'overdue') return Colors.danger;
  if (status === 'due_soon') return Colors.warning;
  return Colors.textMuted;
};

function formatDate(iso?: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function todayPlus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function ReminderRow({ reminder }: Props) {
  const { markDone, snooze } = useReminderStore();
  const [snoozeVisible, setSnoozeVisible] = useState(false);
  const [customDate, setCustomDate] = useState('');

  const dueDateValue = (reminder as any).due_date ?? reminder.dueDate;
  const status = getDueDateStatus(dueDateValue);
  const barColor = getBarColor(status);
  const dateColor = getDateColor(status);

  function handleMarkDone() {
    markDone(reminder.id);
  }

  function handleSnoozePreset(days: number) {
    snooze(reminder.id, todayPlus(days));
    setSnoozeVisible(false);
  }

  function handleSnoozeCustom() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(customDate)) {
      Alert.alert('Invalid date', 'Enter a date in YYYY-MM-DD format.');
      return;
    }
    snooze(reminder.id, customDate);
    setSnoozeVisible(false);
    setCustomDate('');
  }

  return (
    <>
      <View style={styles.row}>
        {/* Left color bar */}
        <View style={{
          width: 4,
          alignSelf: 'stretch',
          backgroundColor: barColor,
          borderRadius: 2,
          marginRight: 10,
        }} />
        {/* Content */}
        <View style={{ flex: 1 }}>
        {/* Top row */}
        <View style={styles.topRow}>
          <Text style={styles.title} numberOfLines={1}>{reminder.title}</Text>
          {!!dueDateValue && (
            <Text style={[styles.dueDate, { color: dateColor }]}>
              {formatDate(dueDateValue)}
            </Text>
          )}
        </View>

        {/* Description */}
        {!!reminder.description && (
          <Text style={styles.description} numberOfLines={2}>{reminder.description}</Text>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.doneButton} onPress={handleMarkDone}>
            <Text style={styles.doneText}>Mark Done</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setSnoozeVisible(true)} style={styles.snoozeButton}>
            <Text style={styles.snoozeText}>Snooze</Text>
          </TouchableOpacity>
        </View>

        {/* Divider */}
        <View style={styles.divider} />
        </View>
      </View>

      {/* Snooze modal */}
      <Modal visible={snoozeVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Snooze reminder</Text>

            <TouchableOpacity style={styles.presetRow} onPress={() => handleSnoozePreset(1)}>
              <Text style={styles.presetText}>Tomorrow</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.presetRow} onPress={() => handleSnoozePreset(3)}>
              <Text style={styles.presetText}>In 3 days</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.presetRow} onPress={() => handleSnoozePreset(7)}>
              <Text style={styles.presetText}>In 1 week</Text>
            </TouchableOpacity>

            <View style={styles.customRow}>
              <TextInput
                style={styles.dateInput}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={Colors.textMuted}
                value={customDate}
                onChangeText={setCustomDate}
                maxLength={10}
              />
              <TouchableOpacity style={styles.confirmButton} onPress={handleSnoozeCustom}>
                <Text style={styles.confirmText}>Set</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => setSnoozeVisible(false)} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: Colors.card,
    flexDirection: 'row',
    paddingLeft: 10,
    paddingRight: 14,
    paddingTop: 14,
    paddingBottom: 0,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginRight: 8,
  },
  dueDate: {
    fontSize: 13,
    fontWeight: '500',
  },
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 10,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  doneButton: {
    backgroundColor: Colors.success,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  doneText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  snoozeButton: {
    paddingVertical: 6,
  },
  snoozeText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 360,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 16,
  },
  presetRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  presetText: {
    fontSize: 15,
    color: Colors.textPrimary,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    marginBottom: 4,
  },
  dateInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  confirmButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  confirmText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  cancelButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  cancelText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
});

export default ReminderRow;
