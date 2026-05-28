import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { RecurringBill } from '../lib/types';

type BillStore = {
  bills: RecurringBill[];
  loading: boolean;
  fetchBills: (propertyId: string) => Promise<void>;
  addBill: (b: Omit<RecurringBill, 'id' | 'createdAt' | 'userId'>) => Promise<string>;
  updateBill: (id: string, updates: Partial<RecurringBill>) => Promise<void>;
  deleteBill: (id: string) => Promise<void>;
};

export const useBillStore = create<BillStore>((set) => ({
  bills: [],
  loading: false,
  fetchBills: async (propertyId) => {
    set({ loading: true });
    const { data } = await supabase
      .from('recurring_bills')
      .select('*')
      .eq('property_id', propertyId)
      .order('created_at', { ascending: false });
    set({ bills: data ?? [], loading: false });
  },
  addBill: async (b) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) throw new Error('Not authenticated');
    const { data, error } = await supabase
      .from('recurring_bills')
      .insert({
        name: b.name,
        amount: b.amount,
        last_paid_date: b.lastPaidDate ?? null,
        next_due_date: b.nextDueDate ?? null,
        property_id: b.propertyId,
        vendor_name: b.vendorName ?? null,
        frequency: b.frequency ?? 'monthly',
        notes: (b as any).notes ?? null,
        user_id: session.user.id,
      })
      .select()
      .single();
    if (error) throw error;
    if (data) set((s) => ({ bills: [data, ...s.bills] }));
    return data?.id ?? '';
  },
  updateBill: async (id, updates) => {
    const dbUpdates: Record<string, any> = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
    if (updates.lastPaidDate !== undefined) dbUpdates.last_paid_date = updates.lastPaidDate;
    if (updates.nextDueDate !== undefined) dbUpdates.next_due_date = updates.nextDueDate;
    if (updates.vendorName !== undefined) dbUpdates.vendor_name = updates.vendorName;
    if ((updates as any).frequency !== undefined) dbUpdates.frequency = (updates as any).frequency;
    if ((updates as any).notes !== undefined) dbUpdates.notes = (updates as any).notes;
    const { data, error } = await supabase.from('recurring_bills').update(dbUpdates).eq('id', id).select().single();
    if (error) throw error;
    if (data) set((s) => ({ bills: s.bills.map((b) => (b.id === id ? data : b)) }));
  },
  deleteBill: async (id) => {
    const { error } = await supabase.from('recurring_bills').delete().eq('id', id);
    if (error) throw error;
    set((s) => ({ bills: s.bills.filter((b) => b.id !== id) }));
  },
}));
