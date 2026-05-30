import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

export const solicitudesMaterialService = {
  async getByProyecto(proyectoId) {
    const { data, error } = await supabase
      ?.from('solicitudes_material')
      ?.select('*')
      ?.eq('proyecto_id', proyectoId)
      ?.order('created_at', { ascending: false });
    if (error) {
      logServiceError('solicitudesMaterialService.getByProyecto', error);
      throw error;
    }
    return data;
  },

  async create(payload) {
    const { data, error } = await supabase
      ?.from('solicitudes_material')
      ?.insert([payload])
      ?.select()
      ?.single();
    if (error) {
      logServiceError('solicitudesMaterialService.create', error);
      throw error;
    }
    return data;
  },

  // Insert all rows for a single import/solicitud in one DB call
  async createBatch(payloads) {
    const { data, error } = await supabase
      ?.from('solicitudes_material')
      ?.insert(payloads)
      ?.select();
    if (error) {
      logServiceError('solicitudesMaterialService.createBatch', error);
      throw error;
    }
    return data;
  },

  async updateEstado(id, estado) {
    const { data, error } = await supabase
      ?.from('solicitudes_material')
      ?.update({ estado, updated_at: new Date()?.toISOString() })
      ?.eq('id', id)
      ?.select()
      ?.single();
    if (error) {
      logServiceError('solicitudesMaterialService.updateEstado', error);
      throw error;
    }
    return data;
  },

  // Update estado for all items in a group
  async updateEstadoByGrupo(solicitudGrupoId, estado) {
    const { data, error } = await supabase
      ?.from('solicitudes_material')
      ?.update({ estado, updated_at: new Date()?.toISOString() })
      ?.eq('solicitud_grupo_id', solicitudGrupoId)
      ?.select();
    if (error) {
      logServiceError('solicitudesMaterialService.updateEstadoByGrupo', error);
      throw error;
    }
    return data;
  }
};
