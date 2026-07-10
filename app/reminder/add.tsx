import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useReminderStore, usePropertyStore } from '../../stores';
import { supabase } from '../../lib/supabase';
import ScreenHeader from '../../components/common/ScreenHeader';

const RECURRENCE_OPTIONS = ['none', 'weekly', 'monthly', 'yearly'] as const;

export default function AddReminderScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [recurrence, setRecurrence] = useState<typeof RECURRENCE_OPTIONS[number]>('none');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { addReminder } = useReminderStore();
  const { selectedPropertyId } = usePropertyStore();

  const handleSave = async () => {
    if (!title.trim()) { setError('Title is required'); return; }
    if (!dueDate.trim()) { setError('Due date is required'); return; }
    if (!selectedPropertyId) { setError('No property selected'); return; }
    setLoading(true); setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setError('Not signed in'); return; }
      await addReminder({ title: title.trim(), description: description.trim(), dueDate, status: 'pending', recurrence, propertyId: selectedPropertyId });
      router.back();
    } catch {
      setError('Failed to save reminder');
    } finally { setLoading(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScreenHeader title="Add Reminder" onBack={() => router.back()}
        rightElement={
          <TouchableOpacity onPress={handleSave} disabled={loading} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary, opacity: loading ? 0.7 : 1, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            {loading && <ActivityIndicator size="small" color="white" />}
            <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
          </TouchableOpacity>
        }
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
        {error ? <Text style={{ color: Colors.danger, marginBottom: 12, fontSize: 13 }}>{error}</Text> : null}

        <Text style={lbl}>Title *</Text>
        <TextInput value={title} onChangeText={setTitle} placeholder="e.g. Check Smoke Alarms" placeholderTextColor={Colors.textMuted} style={inp} />

        <Text style={lbl}>Description</Text>
        <TextInput value={description} onChangeText={setDescription} placeholder="Optional notes" placeholderTextColor={Colors.textMuted} style={[inp, { height: 80, textAlignVertical: 'top' }]} multiline />

        <Text style={lbl}>Due Date * (YYYY-MM-DD)</Text>
        <TextInput value={dueDate} onChangeText={setDueDate} placeholder="2026-05-01" placeholderTextColor={Colors.textMuted} style={inp} />

        <Text style={lbl}>Recurrence</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
          {RECURRENCE_OPTIONS.map(opt => (
            <TouchableOpacity key={opt} onPress={() => setRecurrence(opt)} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: recurrence === opt ? Colors.primary : Colors.border, backgroundColor: recurrence === opt ? Colors.primaryLight : Colors.card }}>
              <Text style={{ fontSize: 13, color: recurrence === opt ? Colors.primary : Colors.textSecondary, fontWeight: recurrence === opt ? '600' : '400', textTransform: 'capitalize' }}>{opt}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const lbl = { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 4 };
const inp = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 14 };
