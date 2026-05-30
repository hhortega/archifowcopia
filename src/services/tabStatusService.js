import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

export const tabStatusService = {
  async getTabStatuses(proyectoId) {
    try {
      const { data, error } = await supabase
        ?.from('proyecto_tab_status')
        ?.select('tab_name, status')
        ?.eq('proyecto_id', proyectoId);
      if (error) {
        logServiceError('tabStatusService.getTabStatuses', error);
        return {};
      }
      const result = {};
      data?.forEach((row) => { result[row.tab_name] = row?.status; });
      return result;
    } catch (err) {
      console.error('Error in getTabStatuses:', err);
      return {};
    }
  },

  async upsertTabStatus(proyectoId, tabName, status, userId = null) {
    if (!proyectoId || !tabName || !status) return;
    try {
      const { error } = await supabase
        ?.from('proyecto_tab_status')
        ?.upsert(
          {
            proyecto_id: proyectoId,
            tab_name: tabName,
            status,
            updated_at: new Date()?.toISOString(),
            updated_by: userId || null,
          },
          { onConflict: 'proyecto_id,tab_name' }
        );
      if (error) {
        logServiceError('tabStatusService.upsertTabStatus (upsert)', error);
      }
    } catch (err) {
      console.error('Error in upsertTabStatus:', err);
    }
  },
};

// Keep named exports for backward compatibility
export const getTabStatuses = (proyectoId) => tabStatusService?.getTabStatuses(proyectoId);
export const upsertTabStatus = (proyectoId, tabName, status, userId) => tabStatusService?.upsertTabStatus(proyectoId, tabName, status, userId);
