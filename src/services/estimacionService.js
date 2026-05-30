import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

export const estimacionService = {
  async getEstimacionesByProyecto(proyectoId) {
    try {
      const { data, error } = await supabase
        ?.from('estimaciones')
        ?.select('*')
        ?.eq('proyecto_id', proyectoId)
        ?.eq('activo', true)
        ?.order('numero', { ascending: true });
      if (error) {
        logServiceError('estimacionService.getEstimacionesByProyecto', error);
        throw error;
      }
      return { data: data || [], error: null };
    } catch (error) {
      console.error('Error fetching estimaciones:', error);
      return { data: [], error };
    }
  },

  async createEstimacion({ proyectoId, fecha, notas, conceptosSnapshot, totalEstimacion, numero }) {
    try {
      const { data, error } = await supabase
        ?.from('estimaciones')
        ?.insert([{
          proyecto_id: proyectoId,
          numero,
          fecha,
          notas: notas || null,
          conceptos_snapshot: conceptosSnapshot,
          total_estimacion: totalEstimacion,
          activo: true,
        }])
        ?.select('*')
        ?.single();
      if (error) {
        logServiceError('estimacionService.createEstimacion', error);
        throw error;
      }
      return { data, error: null };
    } catch (error) {
      console.error('Error creating estimacion:', error);
      return { data: null, error };
    }
  },

  /**
   * After creating an estimacion, update anticipo_utilizado for each concept
   * by adding the anticipo deducted in this estimacion (30% of importe_esta_estimacion).
   * @param {Array} conceptosSnapshot - snapshot rows with id and anticipo_esta_estimacion
   */
  async updateAnticipoUtilizado(conceptosSnapshot) {
    try {
      const updates = (conceptosSnapshot || [])?.filter(
        (c) => c?.id && parseFloat(c?.anticipo_esta_estimacion || 0) > 0
      );

      for (const c of updates) {
        // Increment anticipo_utilizado by the anticipo amount for this estimacion
        const { error } = await supabase?.rpc('increment_anticipo_utilizado', {
          p_concepto_id: c?.id,
          p_amount: parseFloat(c?.anticipo_esta_estimacion || 0),
        });
        if (error) {
          // Fallback: fetch current value and update manually
          const { data: current } = await supabase
            ?.from('catalogo_conceptos')
            ?.select('anticipo_utilizado')
            ?.eq('id', c?.id)
            ?.single();
          const currentVal = parseFloat(current?.anticipo_utilizado || 0);
          await supabase
            ?.from('catalogo_conceptos')
            ?.update({ anticipo_utilizado: currentVal + parseFloat(c?.anticipo_esta_estimacion || 0) })
            ?.eq('id', c?.id);
        }
      }
      return { error: null };
    } catch (error) {
      console.error('Error updating anticipo_utilizado:', error);
      return { error };
    }
  },

  async deleteEstimacion(id) {
    try {
      const { error } = await supabase
        ?.from('estimaciones')
        ?.update({ activo: false, updated_at: new Date()?.toISOString() })
        ?.eq('id', id);
      if (error) {
        logServiceError('estimacionService.deleteEstimacion', error);
        throw error;
      }
      return { error: null };
    } catch (error) {
      console.error('Error deleting estimacion:', error);
      return { error };
    }
  },

  /**
   * Before deleting an estimacion, reverse the anticipo_utilizado deduction:
   * subtract the anticipo_esta_estimacion for each concept in the snapshot.
   * @param {string} id - estimacion id
   */
  async reverseAnticipoUtilizado(id) {
    try {
      // Fetch the estimacion to get its snapshot
      const { data: est, error: fetchError } = await supabase
        ?.from('estimaciones')
        ?.select('conceptos_snapshot')
        ?.eq('id', id)
        ?.single();
      if (fetchError) {
        console.error('Error fetching estimacion for reversal:', fetchError);
        return { error: fetchError };
      }

      const snapshot = est?.conceptos_snapshot || [];
      const updates = snapshot?.filter(
        (c) => c?.id && parseFloat(c?.anticipo_esta_estimacion || 0) > 0
      );

      for (const c of updates) {
        const amount = parseFloat(c?.anticipo_esta_estimacion || 0);
        // Try RPC decrement first
        const { error: rpcError } = await supabase?.rpc('increment_anticipo_utilizado', {
          p_concepto_id: c?.id,
          p_amount: -amount,
        });
        if (rpcError) {
          // Fallback: fetch current value and update manually
          const { data: current } = await supabase
            ?.from('catalogo_conceptos')
            ?.select('anticipo_utilizado')
            ?.eq('id', c?.id)
            ?.single();
          const currentVal = parseFloat(current?.anticipo_utilizado || 0);
          await supabase
            ?.from('catalogo_conceptos')
            ?.update({ anticipo_utilizado: Math.max(0, currentVal - amount) })
            ?.eq('id', c?.id);
        }
      }
      return { error: null };
    } catch (error) {
      console.error('Error reversing anticipo_utilizado:', error);
      return { error };
    }
  },
};
