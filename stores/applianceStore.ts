import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { ALL_SUBCATEGORY_DEFAULTS } from '../lib/propertySetup';

export type Subcategory = {
  id: string;
  categoryId: string;
  propertyId: string;
  userId: string;
  name: string;
  icon: string;
  isDefault: boolean;
  createdAt: string;
};

export type Appliance = {
  id: string;
  subcategoryId: string;
  propertyId: string;
  userId: string;
  name: string;
  brand?: string;
  modelNumber?: string;
  serialNumber?: string;
  manufacturer?: string;
  purchaseDate?: string;
  purchasePrice?: number;
  expectedLifeYears?: number;
  location?: string;
  warrantyExpiry?: string;
  warrantyDocumentUrl?: string;
  lastServiceDate?: string;
  photoUrl?: string;
  status: 'active' | 'inactive' | 'needs_service';
  notes?: string;
  createdAt: string;
};

export type ApplianceMedia = {
  id: string;
  applianceId: string;
  userId: string;
  type: 'photo' | 'video' | 'receipt' | 'manual';
  url: string;
  filename?: string;
  fileSize?: number;
  amount?: number;
  uploadedAt: string;
};

export type ApplianceTask = {
  id: string;
  applianceId: string;
  propertyId: string;
  userId: string;
  taskName: string;
  frequency: 'monthly' | 'every_6_months' | 'yearly' | 'every_2_years';
  nextDueDate?: string;
  vendorId?: string;
  status: 'pending' | 'done' | 'overdue';
  createdAt: string;
};

type ApplianceStore = {
  subcategories: Subcategory[];
  appliances: Appliance[];
  applianceTasks: ApplianceTask[];
  applianceMedia: ApplianceMedia[];
  loading: boolean;

  // Subcategory actions
  fetchSubcategories: (propertyId: string) => Promise<void>;
  addSubcategory: (s: Omit<Subcategory, 'id' | 'createdAt'>) => Promise<void>;
  updateSubcategory: (id: string, name: string) => Promise<void>;
  deleteSubcategory: (id: string) => Promise<void>;
  seedDefaultSubcategories: (categoryId: string, propertyId: string, userId: string, categoryName: string) => Promise<void>;

  // Appliance actions
  fetchAppliances: (propertyId: string) => Promise<void>;
  addAppliance: (a: Omit<Appliance, 'id' | 'createdAt'>) => Promise<Appliance | null>;
  updateAppliance: (id: string, updates: Partial<Omit<Appliance, 'id' | 'createdAt'>>) => Promise<void>;
  deleteAppliance: (id: string) => Promise<void>;

  // Task actions
  fetchApplianceTasks: (propertyId: string) => Promise<void>;
  addApplianceTask: (t: Omit<ApplianceTask, 'id' | 'createdAt'>) => Promise<void>;
  updateApplianceTaskStatus: (id: string, status: ApplianceTask['status']) => Promise<void>;
  deleteApplianceTask: (id: string) => Promise<void>;

  // Media actions
  fetchApplianceMedia: (applianceId: string) => Promise<void>;
  addApplianceMedia: (media: Omit<ApplianceMedia, 'id' | 'uploadedAt'>) => Promise<void>;
  deleteApplianceMedia: (id: string) => Promise<void>;
};

const CATEGORY_DEFAULTS = ALL_SUBCATEGORY_DEFAULTS;

export const useApplianceStore = create<ApplianceStore>((set) => ({
  subcategories: [],
  appliances: [],
  applianceTasks: [],
  applianceMedia: [],
  loading: false,

  fetchSubcategories: async (propertyId) => {
    set({ loading: true });
    const { data } = await supabase
      .from('subcategories')
      .select('*')
      .eq('property_id', propertyId)
      .order('created_at');
    set({ subcategories: data ?? [], loading: false });
  },

  addSubcategory: async (s) => {
    const { data } = await supabase
      .from('subcategories')
      .insert({
        category_id: s.categoryId,
        property_id: s.propertyId,
        user_id: s.userId,
        name: s.name,
        icon: s.icon,
        is_default: s.isDefault,
      })
      .select()
      .single();
    if (data) set((st) => ({ subcategories: [...st.subcategories, data] }));
  },

  updateSubcategory: async (id, name) => {
    await supabase.from('subcategories').update({ name }).eq('id', id);
    set((st) => ({ subcategories: st.subcategories.map(s => s.id === id ? { ...s, name } : s) }));
  },

  deleteSubcategory: async (id) => {
    await supabase.from('subcategories').delete().eq('id', id);
    set((st) => ({ subcategories: st.subcategories.filter((s) => s.id !== id) }));
  },

  seedDefaultSubcategories: async (categoryId, propertyId, userId, categoryName) => {
    const { data: dbExisting } = await supabase
      .from('subcategories')
      .select('*')
      .eq('category_id', categoryId);

    const defaults = CATEGORY_DEFAULTS[categoryName.toLowerCase()] ?? [];
    const defaultNameSet = new Set(defaults.map(d => d.name));

    // Delete any is_default subcategories whose names are NOT in this category's defaults
    // (these are wrong subcategories seeded from a different category's defaults)
    const wrongSubs = (dbExisting ?? []).filter((s: any) => s.is_default && !defaultNameSet.has(s.name));
    if (wrongSubs.length > 0) {
      await supabase.from('subcategories').delete().in('id', wrongSubs.map((s: any) => s.id));
    }

    // Keep only valid rows (correct defaults + user-added custom ones)
    const validExisting = (dbExisting ?? []).filter((s: any) => !wrongSubs.some(w => w.id === s.id));
    const validNames = new Set(validExisting.map((s: any) => s.name));

    // Insert any missing expected subcategories
    let newSubs: any[] = [];
    if (defaults.length > 0) {
      const missing = defaults.filter(d => !validNames.has(d.name));
      if (missing.length > 0) {
        const { data } = await supabase
          .from('subcategories')
          .insert(missing.map(d => ({
            category_id: categoryId,
            property_id: propertyId,
            user_id: userId,
            name: d.name,
            icon: d.icon,
            is_default: true,
          })))
          .select();
        if (data) newSubs = data;
      }
    }

    const finalSubs = [...validExisting, ...newSubs];
    set((st) => ({
      subcategories: [
        ...st.subcategories.filter(s =>
          (s as any).category_id !== categoryId && s.categoryId !== categoryId
        ),
        ...finalSubs,
      ]
    }));
  },

  fetchAppliances: async (propertyId) => {
    const { data } = await supabase
      .from('appliances')
      .select('*')
      .eq('property_id', propertyId)
      .order('created_at');
    set({ appliances: data ?? [] });
  },

  addAppliance: async (a) => {
    const { data } = await supabase
      .from('appliances')
      .insert({
        subcategory_id: a.subcategoryId,
        property_id: a.propertyId,
        user_id: a.userId,
        name: a.name,
        brand: a.brand,
        model_number: a.modelNumber,
        serial_number: a.serialNumber,
        manufacturer: a.manufacturer,
        purchase_date: a.purchaseDate,
        purchase_price: a.purchasePrice,
        expected_life_years: a.expectedLifeYears ?? null,
        location: a.location,
        warranty_expiry: a.warrantyExpiry,
        warranty_document_url: a.warrantyDocumentUrl,
        last_service_date: a.lastServiceDate,
        photo_url: a.photoUrl,
        status: a.status ?? 'active',
        notes: a.notes,
      })
      .select()
      .single();
    if (data) set((st) => ({ appliances: [...st.appliances, data] }));
    return data;
  },

  updateAppliance: async (id, updates) => {
    const dbUpdates: Record<string, any> = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.brand !== undefined) dbUpdates.brand = updates.brand;
    if (updates.modelNumber !== undefined) dbUpdates.model_number = updates.modelNumber;
    if (updates.serialNumber !== undefined) dbUpdates.serial_number = updates.serialNumber;
    if (updates.manufacturer !== undefined) dbUpdates.manufacturer = updates.manufacturer;
    if (updates.purchaseDate !== undefined) dbUpdates.purchase_date = updates.purchaseDate;
    if (updates.purchasePrice !== undefined) dbUpdates.purchase_price = updates.purchasePrice;
    if (updates.expectedLifeYears !== undefined) dbUpdates.expected_life_years = updates.expectedLifeYears;
    if (updates.location !== undefined) dbUpdates.location = updates.location;
    if (updates.warrantyExpiry !== undefined) dbUpdates.warranty_expiry = updates.warrantyExpiry;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    const { data } = await supabase.from('appliances').update(dbUpdates).eq('id', id).select().single();
    if (data) set((st) => ({ appliances: st.appliances.map((a) => a.id === id ? data : a) }));
  },

  deleteAppliance: async (id) => {
    await supabase.from('appliances').delete().eq('id', id);
    set((st) => ({ appliances: st.appliances.filter((a) => a.id !== id) }));
  },

  fetchApplianceTasks: async (propertyId) => {
    const { data } = await supabase
      .from('appliance_tasks')
      .select('*')
      .eq('property_id', propertyId)
      .order('next_due_date');
    set({ applianceTasks: data ?? [] });
  },

  addApplianceTask: async (t) => {
    const { data } = await supabase
      .from('appliance_tasks')
      .insert({
        appliance_id: t.applianceId,
        property_id: t.propertyId,
        user_id: t.userId,
        task_name: t.taskName,
        frequency: t.frequency,
        next_due_date: t.nextDueDate,
        vendor_id: t.vendorId,
        status: t.status,
      })
      .select()
      .single();
    if (data) set((st) => ({ applianceTasks: [...st.applianceTasks, data] }));
  },

  updateApplianceTaskStatus: async (id, status) => {
    await supabase.from('appliance_tasks').update({ status }).eq('id', id);
    set((st) => ({
      applianceTasks: st.applianceTasks.map((t) =>
        t.id === id ? { ...t, status } : t
      ),
    }));
  },

  deleteApplianceTask: async (id) => {
    await supabase.from('appliance_tasks').delete().eq('id', id);
    set((st) => ({ applianceTasks: st.applianceTasks.filter((t) => t.id !== id) }));
  },

  fetchApplianceMedia: async (applianceId) => {
    const { data } = await supabase
      .from('appliance_media')
      .select('*')
      .eq('appliance_id', applianceId)
      .order('uploaded_at', { ascending: false });
    set({ applianceMedia: data ?? [] });
  },

  addApplianceMedia: async (media) => {
    const { data } = await supabase
      .from('appliance_media')
      .insert({
        appliance_id: media.applianceId,
        user_id: media.userId,
        type: media.type,
        url: media.url,
        filename: media.filename,
        file_size: media.fileSize,
        amount: media.amount,
      })
      .select()
      .single();
    if (data) set((st) => ({ applianceMedia: [data, ...st.applianceMedia] }));
  },

  deleteApplianceMedia: async (id) => {
    await supabase.from('appliance_media').delete().eq('id', id);
    set((st) => ({ applianceMedia: st.applianceMedia.filter((m) => m.id !== id) }));
  },
}));
