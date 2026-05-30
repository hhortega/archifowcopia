import { supabase } from '../lib/supabase';

const BUCKET_NAME = 'evidencia-fotografica';

// Get all active categories from catalog
export const getCategorias = async () => {
  try {
    const { data, error } = await supabase
      ?.from('cat_evidencia_fotografica')
      ?.select('*')
      ?.eq('activo', true)
      ?.order('orden', { ascending: true });

    if (error) {
      console.error('Error fetching categorias evidencia:', error?.message);
      return { data: [], error };
    }
    return { data: data || [], error: null };
  } catch (err) {
    console.error('Error in getCategorias:', err);
    return { data: [], error: err };
  }
};

// Get all photo records for a project, grouped by categoria_id
export const getEvidenciasByProyecto = async (proyectoId) => {
  try {
    const { data, error } = await supabase
      ?.from('evidencia_fotografica')
      ?.select('*')
      ?.eq('proyecto_id', proyectoId)
      ?.order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching evidencias:', error?.message);
      return { data: [], error };
    }
    return { data: data || [], error: null };
  } catch (err) {
    console.error('Error in getEvidenciasByProyecto:', err);
    return { data: [], error: err };
  }
};

// Get photos for a specific category in a project
export const getEvidenciasByCategoria = async (proyectoId, categoriaId) => {
  try {
    const { data, error } = await supabase
      ?.from('evidencia_fotografica')
      ?.select('*')
      ?.eq('proyecto_id', proyectoId)
      ?.eq('categoria_id', categoriaId)
      ?.order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching evidencias by categoria:', error?.message);
      return { data: [], error };
    }
    return { data: data || [], error: null };
  } catch (err) {
    console.error('Error in getEvidenciasByCategoria:', err);
    return { data: [], error: err };
  }
};

// Upload a photo file and create a record
export const uploadFoto = async (file, proyectoId, categoriaId, userId = null) => {
  try {
    const timestamp = Date.now();
    const ext = file?.name?.split('.')?.pop()?.toLowerCase();
    const safeName = file?.name?.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${proyectoId}/${categoriaId}/${timestamp}_${safeName}`;

    // Determine content type — prefer file.type but fallback by extension
    let contentType = file?.type;
    if (!contentType || contentType === 'application/octet-stream') {
      if (ext === 'pdf') contentType = 'application/pdf';
      else if (ext === 'png') contentType = 'image/png';
      else if (ext === 'gif') contentType = 'image/gif';
      else if (ext === 'webp') contentType = 'image/webp';
      else contentType = 'image/jpeg';
    }

    const { error: uploadError } = await supabase?.storage
      ?.from(BUCKET_NAME)
      ?.upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType,
      });

    if (uploadError) {
      console.error('Error uploading foto:', uploadError?.message);
      return { data: null, error: uploadError };
    }

    const { data: record, error: insertError } = await supabase
      ?.from('evidencia_fotografica')
      ?.insert({
        proyecto_id: proyectoId,
        categoria_id: categoriaId,
        nombre_archivo: file?.name,
        ruta_archivo: filePath,
        estado: 'subida',
        subido_por: userId || null,
      })
      ?.select()
      ?.single();

    if (insertError) {
      console.error('Error inserting evidencia record:', insertError?.message);
      await supabase?.storage?.from(BUCKET_NAME)?.remove([filePath]);
      return { data: null, error: insertError };
    }

    return { data: record, error: null };
  } catch (err) {
    console.error('Error in uploadFoto:', err);
    return { data: null, error: err };
  }
};

// Get public URL for a photo
export const getFotoUrl = (filePath) => {
  if (!filePath) return null;
  const { data } = supabase?.storage?.from(BUCKET_NAME)?.getPublicUrl(filePath);
  return data?.publicUrl || null;
};

// Delete a single photo record and its storage file
export const deleteFoto = async (id, filePath) => {
  try {
    if (filePath) {
      await supabase?.storage?.from(BUCKET_NAME)?.remove([filePath]);
    }

    const { error } = await supabase
      ?.from('evidencia_fotografica')
      ?.delete()
      ?.eq('id', id);

    if (error) {
      console.error('Error deleting evidencia:', error?.message);
      return { error };
    }
    return { error: null };
  } catch (err) {
    console.error('Error in deleteFoto:', err);
    return { error: err };
  }
};

// Delete all photos for a project+category
export const deleteAllFotosByCategoria = async (proyectoId, categoriaId) => {
  try {
    const { data: records } = await getEvidenciasByCategoria(proyectoId, categoriaId);

    if (records?.length) {
      const paths = records?.map((r) => r?.ruta_archivo)?.filter(Boolean);
      if (paths?.length) {
        await supabase?.storage?.from(BUCKET_NAME)?.remove(paths);
      }
    }

    const { error } = await supabase
      ?.from('evidencia_fotografica')
      ?.delete()
      ?.eq('proyecto_id', proyectoId)
      ?.eq('categoria_id', categoriaId);

    if (error) {
      console.error('Error deleting all fotos by categoria:', error?.message);
      return { error };
    }
    return { error: null };
  } catch (err) {
    console.error('Error in deleteAllFotosByCategoria:', err);
    return { error: err };
  }
};
