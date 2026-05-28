import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Repair } from '../lib/types';

type RepairStore = {
  repairs: Repair[];
  loading: boolean;
  fetchRepairs: (propertyId: string) => Promise<void>;
  addRepair: (r: Omit<Repair, 'id' | 'createdAt' | 'userId'>) => Promise<string>;
  updateRepair: (id: string, updates: Partial<Omit<Repair, 'id' | 'createdAt' | 'userId' | 'propertyId'>>) => Promise<void>;
  deleteRepair: (id: string) => Promise<void>;
  allTimeTotal: number;
  fetchAllTimeTotal: (propertyId: string) => Promise<void>;
};

export const useRepairStore = create<RepairStore>((set) => ({
  repairs: [],
  loading: false,
  fetchRepairs: async (propertyId) => {
    set({ loading: true });
    const { data } = await supabase
      .from('repairs')
      .select('*, vendors(name, trade)')
      .eq('property_id', propertyId)
      .order('date', { ascending: false });
    set({ repairs: data ?? [], loading: false });
  },
  addRepair: async (r) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) throw new Error('Not authenticated');
    const { data, error } = await supabase
      .from('repairs')
      .insert({
        title: r.title,
        date: r.date,
        vendor_name: r.vendorName,
        vendor_id: r.vendorId,
        vendor_type: r.vendorType,
        repair_type: r.repairType ?? 'repair',
        cost: r.cost,
        property_id: r.propertyId,
        category_id: r.categoryId ?? null,
        notes: (r as any).notes ?? null,
        user_id: session.user.id,
      })
      .select()
      .single();
    if (error) throw error;
    if (data) set((s) => ({ repairs: [data, ...s.repairs], allTimeTotal: s.allTimeTotal + (data.cost ?? 0) }));
    return data?.id ?? '';
  },
  updateRepair: async (id, updates) => {
    const dbUpdates: Record<string, any> = {};
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.date !== undefined) dbUpdates.date = updates.date;
    if (updates.vendorName !== undefined) dbUpdates.vendor_name = updates.vendorName;
    if (updates.vendorType !== undefined) dbUpdates.vendor_type = updates.vendorType;
    if (updates.repairType !== undefined) dbUpdates.repair_type = updates.repairType;
    if (updates.cost !== undefined) dbUpdates.cost = updates.cost;
    if (updates.vendorId !== undefined) dbUpdates.vendor_id = updates.vendorId;
    if (updates.categoryId !== undefined) dbUpdates.category_id = updates.categoryId;
    if ((updates as any).notes !== undefined) dbUpdates.notes = (updates as any).notes;
    const { data, error } = await supabase.from('repairs').update(dbUpdates).eq('id', id).select().single();
    if (error) throw error;
    if (data) set((s) => ({ repairs: s.repairs.map((r) => (r.id === id ? data : r)) }));
  },
  deleteRepair: async (id) => {
    const { error } = await supabase.from('repairs').delete().eq('id', id);
    if (error) throw error;
    set((s) => ({ repairs: s.repairs.filter((r) => r.id !== id) }));
  },
  allTimeTotal: 0,
  fetchAllTimeTotal: async (propertyId) => {
    const { data } = await supabase
      .from('repairs')
      .select('cost')
      .eq('property_id', propertyId);
    const total = (data ?? []).reduce((sum, r) => sum + (r.cost ?? 0), 0);
    set({ allTimeTotal: total });
  },
}));
