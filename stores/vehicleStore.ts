import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Vehicle } from '../lib/types';

type VehicleStore = {
  vehicles: Vehicle[];
  loading: boolean;
  fetchVehicles: (propertyId: string) => Promise<void>;
  addVehicle: (v: Omit<Vehicle, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
};

export const useVehicleStore = create<VehicleStore>((set) => ({
  vehicles: [],
  loading: false,
  fetchVehicles: async (propertyId) => {
    set({ loading: true });
    const { data } = await supabase
      .from('vehicles')
      .select('*')
      .eq('property_id', propertyId)
      .order('make');
    set({ vehicles: data ?? [], loading: false });
  },
  addVehicle: async (v) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase
      .from('vehicles')
      .insert({ ...v, user_id: user?.id })
      .select()
      .single();
    if (data) set((s) => ({ vehicles: [...s.vehicles, data] }));
  },
  deleteVehicle: async (id) => {
    await supabase.from('vehicles').delete().eq('id', id);
    set((s) => ({ vehicles: s.vehicles.filter((v) => v.id !== id) }));
  },
}));
