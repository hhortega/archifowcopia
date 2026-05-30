import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env file for VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storageKey: 'archiflow-auth-token',
  }
});

/**
 * Clears stale/invalid JWT tokens from localStorage.
 * Call this when a PGRST301 "No suitable key" JWT error is detected,
 * which happens when the Supabase project changes but old tokens remain cached.
 */
export const clearStaleSession = () => {
  try {
    localStorage.removeItem('archiflow-auth-token');
    // Also clear any supabase-* keys that may have been stored
    Object.keys(localStorage)?.forEach((key) => {
      if (key?.startsWith('sb-') || key?.includes('supabase')) {
        localStorage.removeItem(key);
      }
    });
  } catch (e) {
    // localStorage not available
  }
};

/**
 * Returns the current authenticated session.
 */
export const getSession = async () => {
  const { data: { session }, error } = await supabase?.auth?.getSession();
  if (error) {
    console.error('Error getting session:', error);
    return null;
  }
  return session;
};

/**
 * Returns the current authenticated user from the active session.
 * Returns null if no session exists.
 */
export const getCurrentUser = async () => {
  const session = await getSession();
  return session?.user ?? null;
};
