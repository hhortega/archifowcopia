import { supabase } from '../lib/supabase';

export const conceptosAdicionalesService = {
  async getConceptosByProyecto(proyectoId) {
    try {
      const { data, error } = await supabase
        ?.from('conceptos_adicionales')
        ?.select('*')
        ?.eq('proyecto_id', proyectoId)
        ?.eq('activo', true)
        ?.order('clave', { ascending: true });

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error) {
      console.error('Error fetching conceptos adicionales:', error);
      return { data: [], error };
    }
  },

  async addConcepto({ proyectoId, clave, concepto, unidad, cantidad, precioUnitario, progreso = 0 }) {
    try {
      const { data, error } = await supabase
        ?.from('conceptos_adicionales')
        ?.insert([{
          proyecto_id: proyectoId,
          clave,
          concepto,
          unidad,
          cantidad: parseFloat(cantidad) || 0,
          precio_unitario: parseFloat(precioUnitario) || 0,
          progreso: parseFloat(progreso) || 0,
          activo: true,
        }])
        ?.select('*')
        ?.single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error adding concepto adicional:', error);
      return { data: null, error };
    }
  },

  async updateConcepto(id, { clave, concepto, unidad, cantidad, precioUnitario, progreso }) {
    try {
      const updateData = {
        clave,
        concepto,
        unidad,
        cantidad: parseFloat(cantidad) || 0,
        precio_unitario: parseFloat(precioUnitario) || 0,
        updated_at: new Date()?.toISOString(),
      };
      if (progreso !== undefined) {
        updateData.progreso = parseFloat(progreso) || 0;
      }
      const { data, error } = await supabase
        ?.from('conceptos_adicionales')
        ?.update(updateData)
        ?.eq('id', id)
        ?.select('*')
        ?.single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error updating concepto adicional:', error);
      return { data: null, error };
    }
  },

  async deleteConcepto(id) {
    try {
      const { error } = await supabase
        ?.from('conceptos_adicionales')
        ?.update({ activo: false, updated_at: new Date()?.toISOString() })
        ?.eq('id', id);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error deleting concepto adicional:', error);
      return { error };
    }
  },
};
