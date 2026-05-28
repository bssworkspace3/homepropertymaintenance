import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Task } from '../lib/types';

type TaskStore = {
  tasks: Task[];
  loading: boolean;
  fetchTasks: (propertyId: string) => Promise<void>;
  addTask: (t: Omit<Task, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  updateTaskStatus: (id: string, status: Task['status']) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
};

export const useTaskStore = create<TaskStore>((set) => ({
  tasks: [],
  loading: false,
  fetchTasks: async (propertyId) => {
    set({ loading: true });
    const { data: cats } = await supabase
      .from('categories')
      .select('id')
      .eq('property_id', propertyId);

    if (!cats || cats.length === 0) {
      set({ tasks: [], loading: false });
      return;
    }

    const categoryIds = cats.map(c => c.id);
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .in('category_id', categoryIds)
      .order('due_date');

    set({ tasks: data ?? [], loading: false });
  },
  addTask: async (t) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase
      .from('tasks')
      .insert({ ...t, user_id: user?.id })
      .select()
      .single();
    if (data) set((s) => ({ tasks: [...s.tasks, data] }));
  },
  updateTaskStatus: async (id, status) => {
    await supabase.from('tasks').update({ status }).eq('id', id);
    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
  },
  deleteTask: async (id) => {
    await supabase.from('tasks').delete().eq('id', id);
    set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
  },
}));
