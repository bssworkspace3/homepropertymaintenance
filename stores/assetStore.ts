import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export type Asset = {
  id: string;
  propertyId: string;
  userId: string;
  name: string;
  category: string;
  icon?: string;
  installedYear: number;
  expectedLifeYears: number;
  warrantyExpiry?: string;
  notes?: string;
  createdAt: string;
};

type AssetStore = {
  assets: Asset[];
  loading: boolean;
  fetchAssets: (propertyId: string) => Promise<void>;
  addAsset: (asset: Omit<Asset, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  updateAsset: (id: string, updates: Partial<Omit<Asset, 'id' | 'createdAt' | 'userId' | 'propertyId'>>) => Promise<void>;
  deleteAsset: (id: string) => Promise<void>;
};

function mapRow(row: any): Asset {
  return {
    id: row.id,
    propertyId: row.property_id,
    userId: row.user_id,
    name: row.name,
    category: row.category,
    icon: row.icon,
    installedYear: row.installed_year,
    expectedLifeYears: row.expected_life_years,
    warrantyExpiry: row.warranty_expiry,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

export const useAssetStore = create<AssetStore>((set) => ({
  assets: [],
  loading: false,

  fetchAssets: async (propertyId) => {
    set({ loading: true });
    const { data } = await supabase
      .from('assets')
      .select('*')
      .eq('property_id', propertyId)
      .order('created_at', { ascending: false });
    set({ assets: (data ?? []).map(mapRow), loading: false });
  },

  addAsset: async (asset) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase
      .from('assets')
      .insert({
        property_id: asset.propertyId,
        user_id: user?.id,
        name: asset.name,
        category: asset.category,
        icon: asset.icon,
        installed_year: asset.installedYear,
        expected_life_years: asset.expectedLifeYears,
        warranty_expiry: asset.warrantyExpiry || null,
        notes: asset.notes,
      })
      .select()
      .single();
    if (data) set((s) => ({ assets: [mapRow(data), ...s.assets] }));
  },

  updateAsset: async (id, updates) => {
    const patch: any = {};
    if (updates.name !== undefined) patch.name = updates.name;
    if (updates.category !== undefined) patch.category = updates.category;
    if (updates.icon !== undefined) patch.icon = updates.icon;
    if (updates.installedYear !== undefined) patch.installed_year = updates.installedYear;
    if (updates.expectedLifeYears !== undefined) patch.expected_life_years = updates.expectedLifeYears;
    if (updates.warrantyExpiry !== undefined) patch.warranty_expiry = updates.warrantyExpiry || null;
    if (updates.notes !== undefined) patch.notes = updates.notes;

    const { data } = await supabase.from('assets').update(patch).eq('id', id).select().single();
    if (data) set((s) => ({ assets: s.assets.map((a) => (a.id === id ? mapRow(data) : a)) }));
  },

  deleteAsset: async (id) => {
    await supabase.from('assets').delete().eq('id', id);
    set((s) => ({ assets: s.assets.filter((a) => a.id !== id) }));
  },
}));
