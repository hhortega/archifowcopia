import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

const BUCKET_NAME = 'bitacora-fotos';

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

export const bitacoraService = {
  async getByProjectId(projectId) {
    try {
      const { data, error } = await supabase
        ?.from('bitacora_obra')
        ?.select('*, usuarios(nombre, email)')
        ?.eq('proyecto_id', projectId)
        ?.order('fecha', { ascending: false });
      if (error) {
        logServiceError('bitacoraService.getByProjectId', error);
        return [];
      }
      return toCamelCase(data || []);
    } catch (err) {
      console.error('Error in getByProjectId:', err);
      return [];
    }
  },

  async uploadPhoto(file, projectId) {
    try {
      const timestamp = Date.now();
      const sanitizedName = file?.name?.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `${projectId}/${timestamp}_${sanitizedName}`;
      const { error: uploadError } = await supabase?.storage
        ?.from(BUCKET_NAME)
        ?.upload(filePath, file, { cacheControl: '3600', upsert: false });
      if (uploadError) {
        logServiceError('bitacoraService.uploadPhoto', uploadError);
        return null;
      }
      const { data: urlData } = supabase?.storage?.from(BUCKET_NAME)?.getPublicUrl(filePath);
      return urlData?.publicUrl || null;
    } catch (err) {
      console.error('Error in uploadPhoto:', err);
      return null;
    }
  },

  async uploadPhotos(files, projectId) {
    try {
      const uploadPromises = Array.from(files)?.map(file => this.uploadPhoto(file, projectId));
      const urls = await Promise.all(uploadPromises);
      return urls?.filter(url => url !== null);
    } catch (err) {
      console.error('Error in uploadPhotos:', err);
      return [];
    }
  },

  async createEntry({ proyectoId, nombreActividad, descripcion, fotosUrls, usuarioId }) {
    try {
      const { data, error } = await supabase
        ?.from('bitacora_obra')
        ?.insert({
          proyecto_id: proyectoId,
          nombre_actividad: nombreActividad,
          descripcion: descripcion || null,
          fecha: new Date()?.toISOString(),
          usuario_id: usuarioId || null,
          fotos_urls: fotosUrls || []
        })
        ?.select('*, usuarios(nombre, email)')
        ?.single();
      if (error) {
        logServiceError('bitacoraService.createEntry', error);
        return { data: null, error: error?.message };
      }
      return { data: toCamelCase(data), error: null };
    } catch (err) {
      console.error('Error in createEntry:', err);
      return { data: null, error: err?.message };
    }
  },

  async deleteEntry(entryId) {
    try {
      const { error } = await supabase
        ?.from('bitacora_obra')
        ?.delete()
        ?.eq('id', entryId);
      if (error) {
        logServiceError('bitacoraService.deleteEntry', error);
        return { error: error?.message };
      }
      return { error: null };
    } catch (err) {
      console.error('Error in deleteEntry:', err);
      return { error: err?.message };
    }
  }
};
