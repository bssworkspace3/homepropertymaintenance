import { create } from 'zustand';
import { supabase } from '../lib/supabase';

type AuthStore = {
  userId: string | null;
  email: string | null;
  setUser: (userId: string, email: string) => void;
  clearUser: () => void;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthStore>((set) => ({
  userId: null,
  email: null,
  setUser: (userId, email) => set({ userId, email }),
  clearUser: () => set({ userId: null, email: null }),
  signOut: async () => {
    await supabase.auth.signOut();
    set({ userId: null, email: null });
  },
}));
