import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

const BUCKET = 'evidencia-fotografica';

export const supervisionEvidenciaService = {
  /**
   * Get all named evidence groups for a project.
   */
  async getByProyecto(proyectoId) {
    const { data, error } = await supabase
      ?.from('supervision_evidencias')
      ?.select('*')
      ?.eq('proyecto_id', proyectoId)
      ?.order('created_at', { ascending: false });

    if (error) {
      logServiceError('supervisionEvidenciaService.getByProyecto', error);
      throw error;
    }
    return data || [];
  },

  /**
   * Create a new named evidence group.
   */
  async create(proyectoId, nombre) {
    const { data, error } = await supabase
      ?.from('supervision_evidencias')
      ?.insert([{ proyecto_id: proyectoId, nombre }])
      ?.select()
      ?.single();

    if (error) {
      logServiceError('supervisionEvidenciaService.create', error);
      throw error;
    }
    return data;
  },

  /**
   * Delete a named evidence group (cascades to archivos).
   */
  async delete(id) {
    const { error } = await supabase
      ?.from('supervision_evidencias')
      ?.delete()
      ?.eq('id', id);

    if (error) {
      logServiceError('supervisionEvidenciaService.delete', error);
      throw error;
    }
  },

  /**
   * Get all files for a specific evidence group.
   */
  async getArchivos(evidenciaId) {
    const { data, error } = await supabase
      ?.from('supervision_evidencias_archivos')
      ?.select('*')
      ?.eq('evidencia_id', evidenciaId)
      ?.order('created_at', { ascending: false });

    if (error) {
      logServiceError('supervisionEvidenciaService.getArchivos', error);
      throw error;
    }
    return data || [];
  },

  /**
   * Upload a file and link it to an evidence group.
   */
  async uploadArchivo(file, proyectoId, evidenciaId) {
    const path = `supervision/${proyectoId}/${evidenciaId}/${Date.now()}_${file?.name}`;

    const { error: uploadError } = await supabase?.storage
      ?.from(BUCKET)
      ?.upload(path, file, { upsert: false });

    if (uploadError) {
      logServiceError('supervisionEvidenciaService.uploadArchivo (storage)', uploadError);
      throw uploadError;
    }

    const { data, error: dbError } = await supabase
      ?.from('supervision_evidencias_archivos')
      ?.insert([{
        evidencia_id: evidenciaId,
        proyecto_id: proyectoId,
        nombre_archivo: file?.name,
        ruta_archivo: path,
        tipo_archivo: file?.type || file?.name?.split('.')?.pop(),
      }])
      ?.select()
      ?.single();

    if (dbError) {
      logServiceError('supervisionEvidenciaService.uploadArchivo (db)', dbError);
      throw dbError;
    }

    return data;
  },

  /**
   * Delete a single file record and its storage object.
   */
  async deleteArchivo(id, rutaArchivo) {
    const { error: storageError } = await supabase?.storage
      ?.from(BUCKET)
      ?.remove([rutaArchivo]);

    if (storageError) {
      logServiceError('supervisionEvidenciaService.deleteArchivo (storage)', storageError);
    }

    const { error: dbError } = await supabase
      ?.from('supervision_evidencias_archivos')
      ?.delete()
      ?.eq('id', id);

    if (dbError) {
      logServiceError('supervisionEvidenciaService.deleteArchivo (db)', dbError);
      throw dbError;
    }
  },

  /**
   * Get a public URL for a stored file.
   */
  getPublicUrl(rutaArchivo) {
    const { data } = supabase?.storage?.from(BUCKET)?.getPublicUrl(rutaArchivo);
    return data?.publicUrl || null;
  },
};
