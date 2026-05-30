import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

const BUCKET = 'evidencia-fotografica';

export const solicitudEvidenciaService = {
  /**
   * Upload a file to storage and record it in the DB linked to a solicitud group.
   */
  async uploadEvidencia(file, proyectoId, solicitudGrupoId) {
    const ext = file?.name?.split('.')?.pop();
    const path = `solicitudes/${proyectoId}/${solicitudGrupoId}/${Date.now()}_${file?.name}`;

    const { error: uploadError } = await supabase?.storage
      ?.from(BUCKET)
      ?.upload(path, file, { upsert: false });

    if (uploadError) {
      logServiceError('solicitudEvidenciaService.uploadEvidencia (storage)', uploadError);
      throw uploadError;
    }

    const { data, error: dbError } = await supabase
      ?.from('solicitudes_material_evidencia')
      ?.insert([{
        solicitud_grupo_id: solicitudGrupoId,
        proyecto_id: proyectoId,
        nombre_archivo: file?.name,
        ruta_archivo: path,
        tipo_archivo: file?.type || ext,
      }])
      ?.select()
      ?.single();

    if (dbError) {
      logServiceError('solicitudEvidenciaService.uploadEvidencia (db)', dbError);
      throw dbError;
    }

    return data;
  },

  /**
   * Get all evidence records for a solicitud group.
   */
  async getByGrupo(solicitudGrupoId) {
    const { data, error } = await supabase
      ?.from('solicitudes_material_evidencia')
      ?.select('*')
      ?.eq('solicitud_grupo_id', solicitudGrupoId)
      ?.order('created_at', { ascending: false });

    if (error) {
      logServiceError('solicitudEvidenciaService.getByGrupo', error);
      throw error;
    }
    return data || [];
  },

  /**
   * Delete a single evidence record and its storage file.
   */
  async deleteEvidencia(id, rutaArchivo) {
    const { error: storageError } = await supabase?.storage
      ?.from(BUCKET)
      ?.remove([rutaArchivo]);

    if (storageError) {
      logServiceError('solicitudEvidenciaService.deleteEvidencia (storage)', storageError);
    }

    const { error: dbError } = await supabase
      ?.from('solicitudes_material_evidencia')
      ?.delete()
      ?.eq('id', id);

    if (dbError) {
      logServiceError('solicitudEvidenciaService.deleteEvidencia (db)', dbError);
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
