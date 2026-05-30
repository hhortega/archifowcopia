import { supabase } from '../lib/supabase';

// Helper: trigger weighted progress recalculation for a project via RPC
async function recalcularProgresoProyecto(proyectoId) {
  if (!proyectoId) return;
  try {
    await supabase?.rpc('recalcular_progreso_proyecto', { p_proyecto_id: proyectoId });
  } catch (err) {
    // Non-critical: the DB trigger already handles recalculation
    console.warn('recalcularProgresoProyecto RPC warning:', err);
  }
}

export const conceptoService = {
  async getConceptosByProyecto(proyectoId) {
    try {
      const { data, error } = await supabase
        ?.from('catalogo_conceptos')
        ?.select('*')
        ?.eq('proyecto_id', proyectoId)
        ?.eq('activo', true)
        ?.order('clave', { ascending: true });

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error) {
      console.error('Error fetching conceptos:', error);
      return { data: [], error };
    }
  },

  async getMontoFinalFromConceptos(proyectoId) {
    try {
      const { data, error } = await supabase
        ?.from('catalogo_conceptos')
        ?.select('cantidad, precio_unitario')
        ?.eq('proyecto_id', proyectoId)
        ?.eq('activo', true);

      if (error) throw error;
      const total = (data || [])?.reduce((sum, row) => {
        const importe = (parseFloat(row?.cantidad) || 0) * (parseFloat(row?.precio_unitario) || 0);
        return sum + importe;
      }, 0);
      return { total, error: null };
    } catch (error) {
      console.error('Error calculating monto final from conceptos:', error);
      return { total: 0, error };
    }
  },

  async addConcepto({ proyectoId, clave, concepto, unidad, cantidad, precioUnitario, progreso = 0 }) {
    try {
      const { data, error } = await supabase
        ?.from('catalogo_conceptos')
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
      await recalcularProgresoProyecto(proyectoId);
      return { data, error: null };
    } catch (error) {
      console.error('Error adding concepto:', error);
      return { data: null, error };
    }
  },

  async updateConcepto(id, { clave, concepto, unidad, cantidad, precioUnitario, progreso, proyectoId }) {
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
        ?.from('catalogo_conceptos')
        ?.update(updateData)
        ?.eq('id', id)
        ?.select('id, clave, concepto, unidad, cantidad, precio_unitario, importe, importe_inicial, progreso, activo, created_at, updated_at')
        ?.single();

      if (error) throw error;
      await recalcularProgresoProyecto(proyectoId);
      return { data, error: null };
    } catch (error) {
      console.error('Error updating concepto:', error);
      return { data: null, error };
    }
  },

  async deleteConcepto(id, proyectoId) {
    try {
      const { error } = await supabase
        ?.from('catalogo_conceptos')
        ?.update({ activo: false, updated_at: new Date()?.toISOString() })
        ?.eq('id', id);

      if (error) throw error;
      await recalcularProgresoProyecto(proyectoId);
      return { error: null };
    } catch (error) {
      console.error('Error deleting concepto:', error);
      return { error };
    }
  },

  async getConceptosAdicionalesByProyecto(proyectoId) {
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

  async addConceptoAdicional({ proyectoId, clave, concepto, unidad, cantidad, precioUnitario, progreso = 0 }) {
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
      await recalcularProgresoProyecto(proyectoId);
      return { data, error: null };
    } catch (error) {
      console.error('Error adding concepto adicional:', error);
      return { data: null, error };
    }
  },

  async updateConceptoAdicional(id, { clave, concepto, unidad, cantidad, precioUnitario, progreso, proyectoId }) {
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
      await recalcularProgresoProyecto(proyectoId);
      return { data, error: null };
    } catch (error) {
      console.error('Error updating concepto adicional:', error);
      return { data: null, error };
    }
  },

  async deleteConceptoAdicional(id, proyectoId) {
    try {
      const { error } = await supabase
        ?.from('conceptos_adicionales')
        ?.update({ activo: false, updated_at: new Date()?.toISOString() })
        ?.eq('id', id);

      if (error) throw error;
      await recalcularProgresoProyecto(proyectoId);
      return { error: null };
    } catch (error) {
      console.error('Error deleting concepto adicional:', error);
      return { error };
    }
  },
};
