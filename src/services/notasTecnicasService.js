import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

export const notasTecnicasService = {
  /**
   * Get all active notas tecnicas for a project, with optional filters
   */
  async getNotasByProject(proyectoId, filters = {}) {
    try {
      let query = supabase?.from('notas_tecnicas')?.select(`
          *,
          usuario:usuario_id (
            id,
            nombre
          )
        `)?.eq('proyecto_id', proyectoId)?.eq('activo', true)?.order('fecha', { ascending: false });

      if (filters?.categoria) {
        query = query?.eq('categoria', filters?.categoria);
      }
      if (filters?.prioridad) {
        query = query?.eq('prioridad', filters?.prioridad);
      }

      const { data, error } = await query;
      if (error) logServiceError('notasTecnicasService.getNotasByProject', error);
      return { data, error };
    } catch (err) {
      return { data: null, error: err };
    }
  },

  /**
   * Create a new nota tecnica
   */
  async createNota(notaData) {
    try {
      const { data, error } = await supabase?.from('notas_tecnicas')?.insert([{
          proyecto_id: notaData?.proyectoId,
          titulo: notaData?.titulo,
          contenido: notaData?.contenido,
          categoria: notaData?.categoria,
          prioridad: notaData?.prioridad || 'Media',
          usuario_id: notaData?.usuarioId,
          fecha: new Date()?.toISOString(),
          activo: true,
        }])?.select(`
          *,
          usuario:usuario_id (
            id,
            nombre
          )
        `)?.single();
      if (error) logServiceError('notasTecnicasService.createNota', error);
      return { data, error };
    } catch (err) {
      return { data: null, error: err };
    }
  },

  /**
   * Update an existing nota tecnica
   */
  async updateNota(notaId, notaData) {
    try {
      const { data, error } = await supabase?.from('notas_tecnicas')?.update({
          titulo: notaData?.titulo,
          contenido: notaData?.contenido,
          categoria: notaData?.categoria,
          prioridad: notaData?.prioridad,
          updated_at: new Date()?.toISOString(),
        })?.eq('id', notaId)?.select(`
          *,
          usuario:usuario_id (
            id,
            nombre
          )
        `)?.single();
      if (error) logServiceError('notasTecnicasService.updateNota', error);
      return { data, error };
    } catch (err) {
      return { data: null, error: err };
    }
  },

  /**
   * Soft-delete a nota tecnica (set activo = false)
   */
  async deleteNota(notaId) {
    try {
      const { data, error } = await supabase?.from('notas_tecnicas')?.update({ activo: false, updated_at: new Date()?.toISOString() })?.eq('id', notaId);
      if (error) logServiceError('notasTecnicasService.deleteNota', error);
      return { data, error };
    } catch (err) {
      return { data: null, error: err };
    }
  },

  /**
   * Get distinct categorias for a project (for filter dropdown)
   */
  async getCategorias(proyectoId) {
    try {
      const { data, error } = await supabase?.from('notas_tecnicas')?.select('categoria')?.eq('proyecto_id', proyectoId)?.eq('activo', true)?.not('categoria', 'is', null);
      if (error) {
        logServiceError('notasTecnicasService.getCategorias', error);
        return { data: [], error };
      }
      const unique = [...new Set(data?.map(r => r?.categoria).filter(Boolean))];
      return { data: unique, error: null };
    } catch (err) {
      return { data: [], error: err };
    }
  },
};
