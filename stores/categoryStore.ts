import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Category } from '../lib/types';

type CategoryStore = {
  categories: Category[];
  loading: boolean;
  fetchCategories: (propertyId: string) => Promise<void>;
  addCategory: (c: Omit<Category, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
};

export const useCategoryStore = create<CategoryStore>((set) => ({
  categories: [],
  loading: false,
  fetchCategories: async (propertyId) => {
    set({ loading: true });
    const { data } = await supabase
      .from('categories')
      .select('*')
      .eq('property_id', propertyId)
      .order('name');
    set({ categories: data ?? [], loading: false });
  },
  addCategory: async (c) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase
      .from('categories')
      .insert({ ...c, user_id: user?.id })
      .select()
      .single();
    if (data) set((s) => ({ categories: [...s.categories, data] }));
  },
  deleteCategory: async (id) => {
    await supabase.from('categories').delete().eq('id', id);
    set((s) => ({ categories: s.categories.filter((c) => c.id !== id) }));
  },
}));
