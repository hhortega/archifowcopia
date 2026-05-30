import { supabase, clearStaleSession } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

/**
 * Fetches the role name for a given auth user id.
 * Looks up the usuarios row whose id matches the auth uid,
 * then joins cat_roles to get the nombre.
 * Returns null if the user has no role assigned.
 */
export const getUserRole = async (authUserId) => {
  if (!authUserId) return null;
  try {
    const { data, error } = await supabase?.from('usuarios')?.select('rol_id, cat_roles(nombre)')?.eq('id', authUserId)?.maybeSingle();
    if (error) {
      logServiceError('roleService.getUserRole', error);
      // If this is a JWT key error, clear stale session so user gets redirected to login
      const msg = error?.message?.toLowerCase() || '';
      if (msg?.includes('no suitable key') || msg?.includes('wrong key type') || msg?.includes('jwt')) {
        clearStaleSession();
        await supabase?.auth?.signOut();
      }
      return null;
    }
    return data?.cat_roles?.nombre || null;
  } catch (err) {
    console.error('Unexpected error fetching user role:', err);
    return null;
  }
};
