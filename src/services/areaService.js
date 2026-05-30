import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

/**
 * Fetches the area name for a given auth user id.
 * Looks up usuario_areas joining cat_areas to get the nombre.
 * Returns null if the user has no area assigned.
 */
export const getUserArea = async (authUserId) => {
  if (!authUserId) return null;
  try {
    const { data, error } = await supabase
      ?.from('usuario_areas')
      ?.select('cat_areas(nombre)')
      ?.eq('usuario_id', authUserId)
      ?.maybeSingle();
    if (error) {
      logServiceError('areaService.getUserArea', error);
      return null;
    }
    return data?.cat_areas?.nombre || null;
  } catch (err) {
    console.error('Unexpected error fetching user area:', err);
    return null;
  }
};
