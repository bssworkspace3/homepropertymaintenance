import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { RecurringBill, BillPayment } from '../lib/types';

type BillStore = {
  bills: RecurringBill[];
  loading: boolean;
  paymentsByBillId: Record<string, BillPayment[]>;
  paymentsLoadingByBillId: Record<string, boolean>;
  propertyPayments: BillPayment[];
  fetchBills: (propertyId: string) => Promise<void>;
  addBill: (b: Omit<RecurringBill, 'id' | 'createdAt' | 'userId'>) => Promise<string>;
  updateBill: (id: string, updates: Partial<RecurringBill>) => Promise<void>;
  deleteBill: (id: string) => Promise<void>;
  fetchPaymentsForBill: (billId: string) => Promise<void>;
  fetchAllPaymentsForProperty: (propertyId: string) => Promise<void>;
  addPayment: (payment: Omit<BillPayment, 'id' | 'createdAt'>) => Promise<void>;
  deletePayment: (paymentId: string, billId: string) => Promise<void>;
};

export const useBillStore = create<BillStore>((set, get) => ({
  bills: [],
  loading: false,
  paymentsByBillId: {},
  paymentsLoadingByBillId: {},
  propertyPayments: [],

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

  fetchPaymentsForBill: async (billId) => {
    set((s) => ({ paymentsLoadingByBillId: { ...s.paymentsLoadingByBillId, [billId]: true } }));
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) {
      set((s) => ({ paymentsLoadingByBillId: { ...s.paymentsLoadingByBillId, [billId]: false } }));
      return;
    }
    const { data } = await supabase
      .from('bill_payments')
      .select('*')
      .eq('bill_id', billId)
      .eq('user_id', session.user.id)
      .order('paid_date', { ascending: false });
    set((s) => ({
      paymentsByBillId: { ...s.paymentsByBillId, [billId]: data ?? [] },
      paymentsLoadingByBillId: { ...s.paymentsLoadingByBillId, [billId]: false },
    }));
  },

  fetchAllPaymentsForProperty: async (propertyId) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) return;
    const { data } = await supabase
      .from('bill_payments')
      .select('*')
      .eq('property_id', propertyId)
      .eq('user_id', session.user.id)
      .order('paid_date', { ascending: false });
    set({ propertyPayments: data ?? [] });
  },

  addPayment: async (payment) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) throw new Error('Not authenticated');
    const { error } = await supabase.from('bill_payments').insert({
      bill_id: payment.billId,
      user_id: session.user.id,
      property_id: payment.propertyId,
      paid_date: payment.paidDate,
      amount_paid: payment.amountPaid,
      status: payment.status,
      receipt_photo_url: payment.receiptPhotoUrl ?? null,
      notes: payment.notes ?? null,
    });
    if (error) throw error;
    await get().fetchPaymentsForBill(payment.billId);
    await get().fetchAllPaymentsForProperty(payment.propertyId);
  },

  deletePayment: async (paymentId, billId) => {
    const { error } = await supabase.from('bill_payments').delete().eq('id', paymentId);
    if (error) throw error;
    const payments = get().paymentsByBillId[billId] ?? [];
    const payment = payments.find((p) => p.id === paymentId);
    const propertyId = payment ? ((payment as any).property_id ?? payment.propertyId) : null;
    await get().fetchPaymentsForBill(billId);
    if (propertyId) await get().fetchAllPaymentsForProperty(propertyId);
  },
}));
