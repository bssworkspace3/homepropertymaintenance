import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, TextInput, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useReminderStore } from '../../stores';

function getDueDateStatus(dueDateStr?: string): 'overdue' | 'due_soon' | 'pending' {
  if (!dueDateStr) return 'pending';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDateStr);
  due.setHours(0, 0, 0, 0);
  const diff = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return 'overdue';
  if (diff <= 7) return 'due_soon';
  return 'pending';
}

function formatDate(iso?: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function todayPlus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function ReminderBellModal({ visible, onClose }: Props) {
  const router = useRouter();
  const [snoozeId, setSnoozeId] = useState<string | null>(null);
  const [customDate, setCustomDate] = useState('');

  const { reminders, markDone, snooze } = useReminderStore();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  function handleSnoozePreset(id: string, days: number) {
    snooze(id, todayPlus(days));
    setSnoozeId(null);
  }

  function handleSnoozeCustom(id: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(customDate)) return;
    snooze(id, customDate);
    setSnoozeId(null);
    setCustomDate('');
  }

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: isMobile ? 0 : 16 }}>
          <View style={{
            backgroundColor: Colors.card,
            borderRadius: isMobile ? 0 : 16,
            width: isMobile ? '100%' : '95%',
            maxWidth: 560,
            height: isMobile ? '100%' : undefined,
            maxHeight: isMobile ? '100%' : '85%',
            overflow: 'hidden',
          }}>

            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.headerBg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="notifications-outline" size={20} color={Colors.warning} />
                <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textPrimary }}>Reminders</Text>
                {reminders.length > 0 && (
                  <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: Colors.warning, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
                    <Text style={{ fontSize: 11, color: 'white', fontWeight: '700' }}>{reminders.length}</Text>
                  </View>
                )}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => { onClose(); router.push('/reminder/add'); }}
                  style={{ backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 5 }}
                >
                  <Ionicons name="add" size={14} color="white" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: 'white' }}>Add</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onClose} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border }}>
                  <Ionicons name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Reminder list */}
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator>
              {reminders.length === 0 ? (
                <View style={{ paddingVertical: 48, alignItems: 'center', gap: 10 }}>
                  <Ionicons name="checkmark-circle-outline" size={44} color={Colors.success} />
                  <Text style={{ fontSize: 15, fontWeight: '600', color: Colors.textPrimary }}>All caught up!</Text>
                  <Text style={{ fontSize: 13, color: Colors.textMuted }}>No active reminders</Text>
                  <TouchableOpacity onPress={() => { onClose(); router.push('/reminder/add'); }} style={{ marginTop: 8, backgroundColor: Colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 }}>
                    <Text style={{ fontSize: 13, color: 'white', fontWeight: '600' }}>+ Add Reminder</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                reminders.map((reminder) => {
                  const dueDateVal = (reminder as any).due_date ?? reminder.dueDate;
                  const status = getDueDateStatus(dueDateVal);
                  const barColor = status === 'overdue' ? Colors.danger : status === 'due_soon' ? Colors.warning : Colors.border;
                  const dateColor = status === 'overdue' ? Colors.danger : status === 'due_soon' ? Colors.warning : Colors.textMuted;
                  const isSnoozing = snoozeId === reminder.id;

                  return (
                    <View key={reminder.id} style={{ borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                      <View style={{ flexDirection: 'row', paddingVertical: 14, paddingRight: 16 }}>
                        {/* Color bar */}
                        <View style={{ width: 4, backgroundColor: barColor, borderRadius: 2, marginHorizontal: 12, alignSelf: 'stretch' }} />

                        {/* Content */}
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 3 }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: 8 }} numberOfLines={2}>{reminder.title}</Text>
                            {dueDateVal && (
                              <Text style={{ fontSize: 12, fontWeight: '500', color: dateColor, flexShrink: 0 }}>{formatDate(dueDateVal)}</Text>
                            )}
                          </View>
                          {reminder.description ? (
                            <Text style={{ fontSize: 12, color: Colors.textSecondary, lineHeight: 17, marginBottom: 8 }} numberOfLines={3}>{reminder.description}</Text>
                          ) : <View style={{ height: 6 }} />}

                          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                            <TouchableOpacity
                              onPress={() => markDone(reminder.id)}
                              style={{ backgroundColor: Colors.success, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 4 }}
                            >
                              <Ionicons name="checkmark" size={12} color="white" />
                              <Text style={{ fontSize: 12, color: 'white', fontWeight: '600' }}>Done</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => { setSnoozeId(isSnoozing ? null : reminder.id); setCustomDate(''); }}
                              style={{ paddingVertical: 5, paddingHorizontal: 4 }}
                            >
                              <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '500' }}>
                                {isSnoozing ? 'Cancel snooze' : 'Snooze'}
                              </Text>
                            </TouchableOpacity>
                            {status === 'overdue' && (
                              <View style={{ backgroundColor: Colors.dangerBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 }}>
                                <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.danger }}>OVERDUE</Text>
                              </View>
                            )}
                            {status === 'due_soon' && (
                              <View style={{ backgroundColor: Colors.warningBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 }}>
                                <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.warning }}>DUE SOON</Text>
                              </View>
                            )}
                          </View>

                          {/* Inline snooze picker */}
                          {isSnoozing && (
                            <View style={{ marginTop: 10, backgroundColor: Colors.background, borderRadius: 10, padding: 12, gap: 8 }}>
                              <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary }}>SNOOZE UNTIL</Text>
                              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                                {[{ label: 'Tomorrow', days: 1 }, { label: '3 days', days: 3 }, { label: '1 week', days: 7 }].map((opt) => (
                                  <TouchableOpacity
                                    key={opt.days}
                                    onPress={() => handleSnoozePreset(reminder.id, opt.days)}
                                    style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border }}
                                  >
                                    <Text style={{ fontSize: 12, color: Colors.textPrimary, fontWeight: '600' }}>{opt.label}</Text>
                                  </TouchableOpacity>
                                ))}
                              </View>
                              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                                <TextInput
                                  value={customDate}
                                  onChangeText={setCustomDate}
                                  placeholder="YYYY-MM-DD"
                                  placeholderTextColor={Colors.textMuted}
                                  style={{ flex: 1, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, fontSize: 13, color: Colors.textPrimary, backgroundColor: Colors.card }}
                                  maxLength={10}
                                />
                                <TouchableOpacity
                                  onPress={() => handleSnoozeCustom(reminder.id)}
                                  disabled={!/^\d{4}-\d{2}-\d{2}$/.test(customDate)}
                                  style={{ backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, opacity: /^\d{4}-\d{2}-\d{2}$/.test(customDate) ? 1 : 0.4 }}
                                >
                                  <Text style={{ fontSize: 12, color: 'white', fontWeight: '700' }}>Set</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
  );
}
