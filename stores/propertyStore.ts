import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Property = {
  id: string;
  userId: string;
  name: string;
  address: string;
  city?: string;
  state?: string;
  zipCode?: string;
  photoUrl?: string;
  type: string;
  createdAt: string;
};

type PropertyStore = {
  properties: Property[];
  selectedPropertyId: string | null;
  loading: boolean;
  fetchProperties: () => Promise<void>;
  selectProperty: (id: string) => Promise<void>;
  addProperty: (p: Omit<Property, 'id' | 'createdAt' | 'userId'>) => Promise<Property | null>;
  loadSelectedFromStorage: () => Promise<void>;
  deleteProperty: (id: string) => Promise<void>;
  updateProperty: (id: string, updates: Partial<Property>) => Promise<void>;
};

export const usePropertyStore = create<PropertyStore>((set, get) => ({
  properties: [],
  selectedPropertyId: null,
  loading: false,

  fetchProperties: async () => {
    set({ loading: true });
    const { data } = await supabase
      .from('properties')
      .select('*')
      .order('created_at');
    set({ properties: data ?? [], loading: false });
  },

  selectProperty: async (id) => {
    set({ selectedPropertyId: id });
    await AsyncStorage.setItem('selectedPropertyId', id);
  },

  addProperty: async (p) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data, error } = await supabase
      .from('properties')
      .insert({
        user_id: user.id,
        name: p.name,
        address: p.address,
        city: p.city,
        state: p.state,
        zip_code: p.zipCode,
        photo_url: p.photoUrl,
        type: p.type,
      })
      .select()
      .single();
    if (data) {
      set((s) => ({ properties: [...s.properties, data] }));
      return data;
    }
    return null;
  },

  loadSelectedFromStorage: async () => {
    const id = await AsyncStorage.getItem('selectedPropertyId');
    if (id) set({ selectedPropertyId: id });
  },

  deleteProperty: async (id) => {
    await supabase.from('properties').delete().eq('id', id);
    const { selectedPropertyId, properties } = get();
    const remaining = properties.filter(p => p.id !== id);
    set({ properties: remaining });
    if (selectedPropertyId === id) {
      const next = remaining[0]?.id ?? null;
      set({ selectedPropertyId: next });
      if (next) await AsyncStorage.setItem('selectedPropertyId', next);
      else await AsyncStorage.removeItem('selectedPropertyId');
    }
  },

  updateProperty: async (id, updates) => {
    const { error } = await supabase
      .from('properties')
      .update({
        name: updates.name,
        address: updates.address,
        city: updates.city,
        state: updates.state,
        zip_code: updates.zipCode,
        type: updates.type,
        photo_url: updates.photoUrl,
      })
      .eq('id', id);
    if (!error) {
      set((s) => ({
        properties: s.properties.map((p) =>
          p.id === id ? { ...p, ...updates } : p
        ),
      }));
    }
  },
}));
