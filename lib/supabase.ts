import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

// Simple async-queue lock — avoids the Web Locks API "stolen lock" race condition
// that fires when multiple tabs or React strict-mode double-invocations compete.
const _queue = new Map<string, Promise<void>>();
function asyncQueueLock<T>(name: string, _timeout: number, fn: () => Promise<T>): Promise<T> {
  const tail = _queue.get(name) ?? Promise.resolve();
  let release!: () => void;
  const slot = new Promise<void>((res) => { release = res; });
  _queue.set(name, slot);
  return tail.then(fn).finally(() => {
    release();
    if (_queue.get(name) === slot) _queue.delete(name);
  });
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
    lock: asyncQueueLock,
  },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
