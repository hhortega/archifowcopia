import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

const toCamelCase = (obj) => {
  if (!obj) return obj;
  if (Array.isArray(obj)) return obj?.map(toCamelCase);
  if (typeof obj !== 'object') return obj;
  return Object.keys(obj)?.reduce((acc, key) => {
    const camelKey = key?.replace(/_([a-z])/g, (_, letter) => letter?.toUpperCase());
    acc[camelKey] = toCamelCase(obj?.[key]);
    return acc;
  }, {});
};

export const changeHistoryService = {
  // Fetch all history entries for a project
  async getByProjectId(proyectoId) {
    try {
      const { data, error } = await supabase?.from('historial_cambios')?.select(`
          *,
          usuario:usuarios(id, nombre)
        `)?.eq('proyecto_id', proyectoId)?.order('fecha', { ascending: false });

      if (error) {
        logServiceError('changeHistoryService.getByProjectId', error);
        return [];
      }

      return toCamelCase(data || []);
    } catch (err) {
      console.error('changeHistoryService.getByProjectId error:', err);
      return [];
    }
  },

  // Log a single change entry
  async logChange({ proyectoId, usuarioId = null, seccion, campoModificado, valorAnterior, valorNuevo, tipoAccion = 'actualizacion' }) {
    try {
      const { data, error } = await supabase?.from('historial_cambios')?.insert({
          proyecto_id: proyectoId,
          usuario_id: usuarioId,
          seccion,
          campo_modificado: campoModificado,
          valor_anterior: valorAnterior != null ? String(valorAnterior) : null,
          valor_nuevo: valorNuevo != null ? String(valorNuevo) : null,
          tipo_accion: tipoAccion,
        })?.select()?.single();

      if (error) {
        logServiceError('changeHistoryService.logChange', error);
        return null;
      }

      return toCamelCase(data);
    } catch (err) {
      console.error('changeHistoryService.logChange error:', err);
      return null;
    }
  },

  // Log multiple changes at once
  async logChanges(entries) {
    if (!entries || entries?.length === 0) return [];
    try {
      const rows = entries?.map((e) => ({
        proyecto_id: e?.proyectoId,
        usuario_id: e?.usuarioId || null,
        seccion: e?.seccion,
        campo_modificado: e?.campoModificado,
        valor_anterior: e?.valorAnterior != null ? String(e?.valorAnterior) : null,
        valor_nuevo: e?.valorNuevo != null ? String(e?.valorNuevo) : null,
        tipo_accion: e?.tipoAccion || 'actualizacion',
      }));

      const { data, error } = await supabase?.from('historial_cambios')?.insert(rows)?.select();

      if (error) {
        logServiceError('changeHistoryService.logChanges', error);
        return [];
      }

      return toCamelCase(data || []);
    } catch (err) {
      console.error('changeHistoryService.logChanges error:', err);
      return [];
    }
  },
};
