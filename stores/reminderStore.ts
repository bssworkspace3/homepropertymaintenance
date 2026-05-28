import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Reminder } from '../lib/types';

type ReminderStore = {
  reminders: Reminder[];
  loading: boolean;
  fetchReminders: (propertyId: string) => Promise<void>;
  addReminder: (r: Omit<Reminder, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  markDone: (id: string) => Promise<void>;
  snooze: (id: string, newDate: string) => Promise<void>;
};

export const useReminderStore = create<ReminderStore>((set) => ({
  reminders: [],
  loading: false,
  fetchReminders: async (propertyId) => {
    set({ loading: true });
    const { data } = await supabase
      .from('reminders')
      .select('*')
      .eq('property_id', propertyId)
      .neq('status', 'done')
      .order('due_date');
    set({ reminders: data ?? [], loading: false });
  },
  addReminder: async (r) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase
      .from('reminders')
      .insert({ ...r, user_id: user?.id })
      .select()
      .single();
    if (data) set((s) => ({ reminders: [...s.reminders, data] }));
  },
  markDone: async (id) => {
    await supabase.from('reminders').update({ status: 'done' }).eq('id', id);
    set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) }));
  },
  snooze: async (id, newDate) => {
    await supabase.from('reminders').update({ due_date: newDate, status: 'pending' }).eq('id', id);
    set((s) => ({
      reminders: s.reminders.map((r) => (r.id === id ? { ...r, dueDate: newDate } : r)),
    }));
  },
}));
