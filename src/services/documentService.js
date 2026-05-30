import { supabase } from '../lib/supabase';

const BUCKET_NAME = 'project-documents';

// Helper to resolve content type, including DWG files
const resolveContentType = (file) => {
  const ext = file?.name?.split('.')?.pop()?.toLowerCase();
  const mimeMap = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    //dwg: 'application/acad',
    dwg: 'application/dwg',
    dxf: 'application/dxf',
    zip: 'application/zip',
    rar: 'application/x-rar-compressed',
    txt: 'text/plain',
    csv: 'text/csv',
    mp4: 'video/mp4',
    mp3: 'audio/mpeg',
  };
  if (ext && mimeMap?.[ext]) return mimeMap?.[ext];
  if (file?.type && file?.type !== 'application/octet-stream') return file?.type;
  return 'application/octet-stream';
};

// Helper function to convert snake_case to camelCase
const toCamelCase = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj?.map(toCamelCase);

  return Object.keys(obj)?.reduce((acc, key) => {
    const camelKey = key?.replace(/_([a-z])/g, (_, letter) => letter?.toUpperCase());
    acc[camelKey] = toCamelCase(obj?.[key]);
    return acc;
  }, {});
};

// Helper function to convert camelCase to snake_case
const toSnakeCase = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj?.map(toSnakeCase);

  return Object.keys(obj)?.reduce((acc, key) => {
    const snakeKey = key?.replace(/[A-Z]/g, (letter) => `_${letter?.toLowerCase()}`);
    acc[snakeKey] = toSnakeCase(obj?.[key]);
    return acc;
  }, {});
};

// Get required documents catalog for a project type
export const getRequiredDocuments = async (tipoProyectoId) => {
  try {
    //const { data, error } = await supabase?.from('cat_documentos_necesarios')?.select('*')?.eq('cat_tipo_proyecto_id', tipoProyectoId)?.eq('activo', true)?.order('nombre', { ascending: true });
    const { data, error } = await supabase?.from('cat_documentos_necesarios')?.select('*')?.eq('activo', true)?.order('nombre', { ascending: true });

    if (error) {
      if (error?.code && error?.code?.substring(0, 2) === '42') {
        console.error('Schema error:', error?.message);
        throw error;
      }
      console.log('Error fetching required documents:', error?.message);
      return { data: [], error };
    }

    return { data: toCamelCase(data), error: null };
  } catch (error) {
    console.error('Error in getRequiredDocuments:', error);
    throw error;
  }
};

// Get all documents for a project with their versions
export const getProjectDocuments = async (projectId) => {
  try {
    const { data, error } = await supabase?.from('documentos_proyecto')?.select(`
        *,
        cat_documento:cat_documentos_necesarios(*),
        usuario:usuarios(nombre, email)
      `)?.eq('proyecto_id', projectId)?.eq('activo', true)?.order('fecha_subida', { ascending: false });

    if (error) {
      if (error?.code && error?.code?.substring(0, 2) === '42') {
        console.error('Schema error:', error?.message);
        throw error;
      }
      console.log('Error fetching project documents:', error?.message);
      return { data: [], error };
    }

    return { data: toCamelCase(data), error: null };
  } catch (error) {
    console.error('Error in getProjectDocuments:', error);
    throw error;
  }
};

// Get document status for a project (which documents are uploaded)
export const getDocumentStatus = async (projectId, tipoProyectoId) => {
  try {
    // Get required documents
    const { data: requiredDocs, error: reqError } = await getRequiredDocuments(tipoProyectoId);
    if (reqError) return { data: [], error: reqError };

    // Get uploaded documents
    const { data: uploadedDocs, error: upError } = await getProjectDocuments(projectId);
    if (upError) return { data: [], error: upError };

    // Group uploaded documents by catalog document ID and get latest version
    const uploadedByCategory = uploadedDocs?.reduce((acc, doc) => {
      const catId = doc?.catDocumentoId;
      if (!acc?.[catId] || doc?.version > acc?.[catId]?.version) {
        acc[catId] = doc;
      }
      return acc;
    }, {});

    // Combine required documents with upload status
    const documentStatus = requiredDocs?.map(reqDoc => ({
      ...reqDoc,
      uploaded: !!uploadedByCategory?.[reqDoc?.id],
      latestDocument: uploadedByCategory?.[reqDoc?.id] || null,
      allVersions: uploadedDocs?.filter(doc => doc?.catDocumentoId === reqDoc?.id)
    }));

    return { data: documentStatus, error: null };
  } catch (error) {
    console.error('Error in getDocumentStatus:', error);
    throw error;
  }
};

// Get document status for a project filtered by categoria
export const getDocumentStatusByCategoria = async (projectId, categoria) => {
  try {
    // Get required documents filtered by categoria
    const { data: requiredDocs, error: reqError } = await supabase
      ?.from('cat_documentos_necesarios')
      ?.select('*')
      ?.eq('activo', true)
      ?.eq('categoria', categoria)
      ?.order('nombre', { ascending: true });

    if (reqError) {
      console.error('Error fetching required documents by categoria:', reqError?.message);
      return { data: [], error: reqError };
    }

    const camelDocs = toCamelCase(requiredDocs || []);

    // Get uploaded documents for this project
    const { data: uploadedDocs, error: upError } = await getProjectDocuments(projectId);
    if (upError) return { data: [], error: upError };

    // Group uploaded documents by catalog document ID and get latest version
    const uploadedByCategory = uploadedDocs?.reduce((acc, doc) => {
      const catId = doc?.catDocumentoId;
      if (!acc?.[catId] || doc?.version > acc?.[catId]?.version) {
        acc[catId] = doc;
      }
      return acc;
    }, {});

    // Combine required documents with upload status
    const documentStatus = camelDocs?.map(reqDoc => ({
      ...reqDoc,
      uploaded: !!uploadedByCategory?.[reqDoc?.id],
      latestDocument: uploadedByCategory?.[reqDoc?.id] || null,
      allVersions: uploadedDocs?.filter(doc => doc?.catDocumentoId === reqDoc?.id)
    }));

    return { data: documentStatus, error: null };
  } catch (error) {
    console.error('Error in getDocumentStatusByCategoria:', error);
    throw error;
  }
};

// Upload file to storage and create document record
export const uploadDocument = async (file, projectId, catDocumentoId, userId) => {
  try {
    // Check if document already exists for this category
    const { data: existingDocs } = await supabase?.from('documentos_proyecto')?.select('version')?.eq('proyecto_id', projectId)?.eq('cat_documento_id', catDocumentoId)?.eq('activo', true)?.order('version', { ascending: false })?.limit(1);

    const newVersion = existingDocs && existingDocs?.length > 0 ? existingDocs?.[0]?.version + 1 : 1;

    // Generate file path: projectId/catDocumentoId/version_timestamp_filename
    const timestamp = Date.now();
    const fileExt = file?.name?.split('.')?.pop();
    const fileName = file?.name?.replace(`.${fileExt}`, '');
    const filePath = `${projectId}/${catDocumentoId}/v${newVersion}_${timestamp}_${fileName}.${fileExt}`;
    console.log("Resolved MIME:", resolveContentType(file));

    // Upload file to storage
    const { data: uploadData, error: uploadError } = await supabase?.storage?.from(BUCKET_NAME)?.upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: resolveContentType(file)
      });

    if (uploadError) {
      console.error('Error uploading file:', uploadError?.message);
      return { data: null, error: uploadError };
    }

    // Create document record
    const { data: docData, error: docError } = await supabase?.from('documentos_proyecto')?.insert({
        proyecto_id: projectId,
        cat_documento_id: catDocumentoId,
        nombre_archivo: file?.name,
        version: newVersion,
        ruta_archivo: filePath,
        subido_por: userId,
        activo: true
      })?.select()?.single();

    if (docError) {
      if (docError?.code && docError?.code?.substring(0, 2) === '42') {
        console.error('Schema error:', docError?.message);
        throw docError;
      }
      console.log('Error creating document record:', docError?.message);
      // Try to delete uploaded file if record creation fails
      await supabase?.storage?.from(BUCKET_NAME)?.remove([filePath]);
      return { data: null, error: docError };
    }

    return { data: toCamelCase(docData), error: null };
  } catch (error) {
    console.error('Error in uploadDocument:', error);
    throw error;
  }
};

// Get signed URL for viewing/downloading a document
export const getDocumentUrl = async (filePath, expiresIn = 3600) => {
  try {
    const { data, error } = await supabase?.storage?.from(BUCKET_NAME)?.createSignedUrl(filePath, expiresIn);

    if (error) {
      console.error('Error creating signed URL:', error?.message);
      return { data: null, error };
    }

    return { data: data?.signedUrl, error: null };
  } catch (error) {
    console.error('Error in getDocumentUrl:', error);
    return { data: null, error };
  }
};

// Get all versions of a document
export const getDocumentVersions = async (projectId, catDocumentoId) => {
  try {
    const { data, error } = await supabase?.from('documentos_proyecto')?.select(`
        *,
        usuario:usuarios(nombre, email)
      `)?.eq('proyecto_id', projectId)?.eq('cat_documento_id', catDocumentoId)?.eq('activo', true)?.order('version', { ascending: false });

    if (error) {
      if (error?.code && error?.code?.substring(0, 2) === '42') {
        console.error('Schema error:', error?.message);
        throw error;
      }
      console.log('Error fetching document versions:', error?.message);
      return { data: [], error };
    }

    return { data: toCamelCase(data), error: null };
  } catch (error) {
    console.error('Error in getDocumentVersions:', error);
    throw error;
  }
};

// Delete document (soft delete - mark as inactive)
export const deleteDocument = async (documentId) => {
  try {
    const { data, error } = await supabase?.from('documentos_proyecto')?.update({ activo: false })?.eq('id', documentId)?.select()?.single();

    if (error) {
      if (error?.code && error?.code?.substring(0, 2) === '42') {
        console.error('Schema error:', error?.message);
        throw error;
      }
      console.log('Error deleting document:', error?.message);
      return { data: null, error };
    }

    return { data: toCamelCase(data), error: null };
  } catch (error) {
    console.error('Error in deleteDocument:', error);
    throw error;
  }
};

// Download document as blob
export const downloadDocument = async (filePath) => {
  try {
    const { data, error } = await supabase?.storage?.from(BUCKET_NAME)?.download(filePath);

    if (error) {
      console.error('Error downloading file:', error?.message);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error in downloadDocument:', error);
    return { data: null, error };
  }
};

// ─── Free Upload (no cat_documento_id required) ───────────────────────────────

// Get all free-upload documents for a project section
export const getFreeDocuments = async (projectId, seccion) => {
  try {
    const { data, error } = await supabase
      ?.from('documentos_proyecto')
      ?.select(`*, usuario:usuarios(nombre, email)`)
      ?.eq('proyecto_id', projectId)
      ?.eq('seccion', seccion)
      ?.eq('activo', true)
      ?.order('fecha_subida', { ascending: false });

    if (error) {
      console.error('Error fetching free documents:', error?.message);
      return { data: [], error };
    }
    return { data: toCamelCase(data || []), error: null };
  } catch (error) {
    console.error('Error in getFreeDocuments:', error);
    return { data: [], error };
  }
};

// Upload a free file (no catalog document required)
export const uploadFreeDocument = async (file, projectId, seccion, userId) => {
  try {
    const timestamp = Date.now();
    const fileExt = file?.name?.split('.')?.pop();
    const fileName = file?.name?.replace(`.${fileExt}`, '');
    const filePath = `${projectId}/${seccion}/${timestamp}_${fileName}.${fileExt}`;

    const { error: uploadError } = await supabase?.storage
      ?.from(BUCKET_NAME)
      ?.upload(filePath, file, { cacheControl: '3600', upsert: false, contentType: resolveContentType(file) });

    if (uploadError) {
      console.error('Error uploading free file:', uploadError?.message);
      return { data: null, error: uploadError };
    }

    const { data: docData, error: docError } = await supabase
      ?.from('documentos_proyecto')
      ?.insert({
        proyecto_id: projectId,
        cat_documento_id: null,
        nombre_archivo: file?.name,
        version: 1,
        ruta_archivo: filePath,
        subido_por: userId,
        activo: true,
        seccion,
      })
      ?.select()
      ?.single();

    if (docError) {
      console.error('Error creating free document record:', docError?.message);
      await supabase?.storage?.from(BUCKET_NAME)?.remove([filePath]);
      return { data: null, error: docError };
    }

    return { data: toCamelCase(docData), error: null };
  } catch (error) {
    console.error('Error in uploadFreeDocument:', error);
    return { data: null, error };
  }
};

export const documentService = {
  getRequiredDocuments,
  getProjectDocuments,
  getDocumentStatus,
  getDocumentStatusByCategoria,
  uploadDocument,
  getDocumentUrl,
  getDocumentVersions,
  deleteDocument,
  downloadDocument,
  getFreeDocuments,
  uploadFreeDocument,
};