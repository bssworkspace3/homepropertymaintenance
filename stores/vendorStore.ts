import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Vendor } from '../lib/types';

type VendorStore = {
  vendors: Vendor[];
  loading: boolean;
  fetchVendors: (propertyId: string) => Promise<void>;
  addVendor: (v: Omit<Vendor, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  updateVendor: (id: string, updates: Partial<Vendor>) => Promise<void>;
  deleteVendor: (id: string) => Promise<void>;
};

export const useVendorStore = create<VendorStore>((set) => ({
  vendors: [],
  loading: false,
  fetchVendors: async (propertyId) => {
    set({ loading: true });
    const { data } = await supabase
      .from('vendors')
      .select('*')
      .eq('property_id', propertyId)
      .order('name');
    set({ vendors: data ?? [], loading: false });
  },
  addVendor: async (v) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('vendors')
      .insert({
        property_id: v.propertyId,
        user_id: user?.id,
        name: v.name,
        trade: v.trade,
        phone: v.phone || null,
        email: v.email || null,
        notes: v.notes || null,
        category: v.category,
        rating: v.rating,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    if (data) set((s) => ({ vendors: [...s.vendors, data] }));
  },
  updateVendor: async (id, updates) => {
    const { error } = await supabase.from('vendors').update(updates).eq('id', id);
    if (error) throw new Error(error.message);
    set((s) => ({
      vendors: s.vendors.map((v) => (v.id === id ? { ...v, ...updates } : v)),
    }));
  },
  deleteVendor: async (id) => {
    await supabase.from('vendors').delete().eq('id', id);
    set((s) => ({ vendors: s.vendors.filter((v) => v.id !== id) }));
  },
}));
