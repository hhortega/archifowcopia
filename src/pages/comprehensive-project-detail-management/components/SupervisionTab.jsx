import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

import { solicitudesMaterialService } from '../../../services/solicitudesMaterialService';
import { solicitudEvidenciaService } from '../../../services/solicitudEvidenciaService';
import { supervisionEvidenciaService } from '../../../services/supervisionEvidenciaService';
import { getCategorias, getEvidenciasByProyecto, uploadFoto, getFotoUrl, deleteFoto } from '../../../services/evidenciaFotograficaService';
import * as XLSX from 'xlsx';

// ─── Evidencia por Solicitud Modal ────────────────────────────────────────────

const SolicitudEvidenciaModal = ({ grupoId, proyectoId, solicitudNum, onClose }) => {
  const [archivos, setArchivos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const fileInputRef = useRef(null);

  const fetchArchivos = useCallback(async () => {
    if (!grupoId) return;
    setLoading(true);
    try {
      const data = await solicitudEvidenciaService?.getByGrupo(grupoId);
      setArchivos(data || []);
    } catch (err) {
      console.error('Error cargando evidencia:', err);
    } finally {
      setLoading(false);
    }
  }, [grupoId]);

  useEffect(() => {
    fetchArchivos();
  }, [fetchArchivos]);

  const handleUploadClick = () => {
    fileInputRef?.current?.click();
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e?.target?.files || []);
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        await solicitudEvidenciaService?.uploadEvidencia(file, proyectoId, grupoId);
      }
      await fetchArchivos();
    } catch (err) {
      alert('Error al subir archivo: ' + (err?.message || 'Error desconocido'));
    } finally {
      setUploading(false);
      if (fileInputRef?.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (archivo) => {
    if (!window.confirm(`¿Eliminar "${archivo?.nombre_archivo}"?`)) return;
    setDeletingId(archivo?.id);
    try {
      await solicitudEvidenciaService?.deleteEvidencia(archivo?.id, archivo?.ruta_archivo);
      setArchivos((prev) => prev?.filter((a) => a?.id !== archivo?.id));
    } catch (err) {
      alert('Error al eliminar: ' + (err?.message || 'Error desconocido'));
    } finally {
      setDeletingId(null);
    }
  };

  const isPdf = (archivo) =>
    archivo?.nombre_archivo?.toLowerCase()?.endsWith('.pdf') ||
    archivo?.tipo_archivo?.includes('pdf');

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => { if (e?.target === e?.currentTarget) onClose(); }}
    >
      <div className="bg-card rounded-xl shadow-2xl w-full max-w-lg border border-border flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <Icon name="Paperclip" size={18} className="text-primary" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Evidencia — Solicitud #{solicitudNum}
              </h3>
              <p className="text-xs text-muted-foreground">PDF o imágenes adjuntas</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-background transition-colors text-muted-foreground hover:text-foreground"
          >
            <Icon name="X" size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />

          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Icon name="Loader2" size={22} className="animate-spin text-primary mr-2" />
              <span className="text-sm text-muted-foreground">Cargando archivos...</span>
            </div>
          ) : archivos?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <Icon name="FileX" size={36} className="mb-3 opacity-40" />
              <p className="text-sm">No hay evidencia adjunta.</p>
              <p className="text-xs mt-1">Sube PDFs o imágenes como respaldo.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {archivos?.map((archivo) => {
                const url = solicitudEvidenciaService?.getPublicUrl(archivo?.ruta_archivo);
                const isDeleting = deletingId === archivo?.id;
                const pdf = isPdf(archivo);
                return (
                  <div
                    key={archivo?.id}
                    className="flex items-center gap-3 p-3 rounded-lg border border-border bg-background hover:bg-muted/30 transition-colors"
                  >
                    <div className={`flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${pdf ? 'bg-red-50' : 'bg-blue-50'}`}>
                      <Icon name={pdf ? 'FileText' : 'Image'} size={18} className={pdf ? 'text-red-500' : 'text-blue-500'} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{archivo?.nombre_archivo}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(archivo?.created_at)?.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded hover:bg-primary/10 text-primary transition-colors"
                          title="Abrir archivo"
                        >
                          <Icon name="ExternalLink" size={15} />
                        </a>
                      )}
                      <button
                        onClick={() => handleDelete(archivo)}
                        disabled={isDeleting}
                        className="p-1.5 rounded hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors disabled:opacity-50"
                        title="Eliminar archivo"
                      >
                        {isDeleting ? (
                          <Icon name="Loader2" size={15} className="animate-spin" />
                        ) : (
                          <Icon name="Trash2" size={15} />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border flex items-center justify-between gap-3 flex-shrink-0">
          <button
            onClick={handleUploadClick}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <Icon name="Loader2" size={15} className="animate-spin" />
            ) : (
              <Icon name="Upload" size={15} />
            )}
            {uploading ? 'Subiendo...' : 'Subir archivo'}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-border text-foreground hover:bg-muted transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Evidencia Fotográfica Section ────────────────────────────────────────────

const EvidenciaFotograficaSection = ({ projectId }) => {
  const [categorias, setCategorias] = useState([]);
  const [evidencias, setEvidencias] = useState([]);
  const [loadingCat, setLoadingCat] = useState(false);
  const [uploadingId, setUploadingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [viewModal, setViewModal] = useState({ open: false, categoria: null, fotos: [], selectionMode: false });
  const [selectedFotos, setSelectedFotos] = useState([]);
  const [deletingSelected, setDeletingSelected] = useState(false);
  const [sectionStatus, setSectionStatus] = useState('pendiente');
  const fileInputRef = useRef(null);
  const [activeUploadCatId, setActiveUploadCatId] = useState(null);

  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoadingCat(true);
    try {
      const [catResult, evResult] = await Promise.all([
      getCategorias(),
      getEvidenciasByProyecto(projectId)]
      );
      setCategorias(catResult?.data || []);
      setEvidencias(evResult?.data || []);
    } catch (err) {
      console.error('Error fetching evidencia data:', err);
    } finally {
      setLoadingCat(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Compute section status
  useEffect(() => {
    if (!categorias?.length) {
      setSectionStatus('pendiente');
      return;
    }
    const withPhotos = categorias?.filter((cat) =>
    evidencias?.some((e) => e?.categoria_id === cat?.id)
    );
    if (withPhotos?.length === 0) {
      setSectionStatus('pendiente');
    } else if (withPhotos?.length === categorias?.length) {
      setSectionStatus('completado');
    } else {
      setSectionStatus('en_progreso');
    }
  }, [categorias, evidencias]);

  const getCountForCategoria = (catId) =>
  evidencias?.filter((e) => e?.categoria_id === catId)?.length || 0;

  const getStatusForCategoria = (catId) => {
    const count = getCountForCategoria(catId);
    if (count === 0) return { label: 'Sin archivos', color: 'bg-gray-100 text-gray-600' };
    return { label: `${count} archivo${count !== 1 ? 's' : ''}`, color: 'bg-green-100 text-green-700' };
  };

  const getSectionStatusBadge = () => {
    const map = {
      pendiente: { label: 'Pendiente', color: 'bg-gray-100 text-gray-700' },
      en_progreso: { label: 'En Progreso', color: 'bg-yellow-100 text-yellow-700' },
      completado: { label: 'Completado', color: 'bg-green-100 text-green-700' }
    };
    return map?.[sectionStatus] || map?.pendiente;
  };

  const handleAgregarFotos = (catId) => {
    setActiveUploadCatId(catId);
    fileInputRef?.current?.click();
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e?.target?.files || []);
    if (!files?.length || !activeUploadCatId) return;
    setUploadingId(activeUploadCatId);
    try {
      for (const file of files) {
        await uploadFoto(file, projectId, activeUploadCatId);
      }
      await fetchData();
    } catch (err) {
      alert('Error al subir archivos: ' + err?.message);
    } finally {
      setUploadingId(null);
      setActiveUploadCatId(null);
      if (fileInputRef?.current) fileInputRef.current.value = '';
    }
  };

  const handleVerFotos = (cat) => {
    const fotos = evidencias?.filter((e) => e?.categoria_id === cat?.id);
    setViewModal({ open: true, categoria: cat, fotos, selectionMode: false });
    setSelectedFotos([]);
  };

  const handleEliminarFotos = (cat) => {
    const fotos = evidencias?.filter((e) => e?.categoria_id === cat?.id);
    setViewModal({ open: true, categoria: cat, fotos, selectionMode: true });
    setSelectedFotos([]);
  };

  const handleDeleteSingleFoto = async (foto) => {
    if (!window.confirm('¿Eliminar esta foto?')) return;
    try {
      await deleteFoto(foto?.id, foto?.ruta_archivo);
      const updated = evidencias?.filter((e) => e?.id !== foto?.id);
      setEvidencias(updated);
      setViewModal((prev) => ({
        ...prev,
        fotos: prev?.fotos?.filter((f) => f?.id !== foto?.id)
      }));
    } catch (err) {
      alert('Error al eliminar foto: ' + err?.message);
    }
  };

  const handleToggleSelectFoto = (fotoId) => {
    setSelectedFotos((prev) =>
    prev?.includes(fotoId) ? prev?.filter((id) => id !== fotoId) : [...prev, fotoId]
    );
  };

  const handleSelectAll = () => {
    if (selectedFotos?.length === viewModal?.fotos?.length) {
      setSelectedFotos([]);
    } else {
      setSelectedFotos(viewModal?.fotos?.map((f) => f?.id));
    }
  };

  const handleDeleteSelected = async () => {
    if (!selectedFotos?.length) return;
    if (!window.confirm(`¿Eliminar ${selectedFotos?.length} foto${selectedFotos?.length !== 1 ? 's' : ''} seleccionada${selectedFotos?.length !== 1 ? 's' : ''}?`)) return;
    setDeletingSelected(true);
    try {
      const fotosToDelete = viewModal?.fotos?.filter((f) => selectedFotos?.includes(f?.id));
      for (const foto of fotosToDelete) {
        await deleteFoto(foto?.id, foto?.ruta_archivo);
      }
      const updatedEvidencias = evidencias?.filter((e) => !selectedFotos?.includes(e?.id));
      setEvidencias(updatedEvidencias);
      setViewModal((prev) => ({
        ...prev,
        fotos: prev?.fotos?.filter((f) => !selectedFotos?.includes(f?.id))
      }));
      setSelectedFotos([]);
    } catch (err) {
      alert('Error al eliminar fotos: ' + err?.message);
    } finally {
      setDeletingSelected(false);
    }
  };

  const handleCloseModal = () => {
    setViewModal({ open: false, categoria: null, fotos: [], selectionMode: false });
    setSelectedFotos([]);
  };

  const badge = getSectionStatusBadge();

  return (
    <div className="bg-card rounded-lg border border-border p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <Icon name="Camera" size={22} className="text-primary flex-shrink-0" />
          <div>
            <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">Evidencia Fotográfica y/o PDF

            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Listado de respaldo de fotos a subir en ejecución y avances de obra
            </p>
          </div>
        </div>
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${badge?.color}`}>
          {badge?.label}
        </span>
      </div>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        multiple
        className="hidden"
        onChange={handleFileChange} />

      {loadingCat ?
      <div className="flex items-center justify-center py-10">
          <Icon name="Loader2" size={24} className="animate-spin text-primary mr-2" />
          <span className="text-sm text-muted-foreground">Cargando categorías...</span>
        </div> :

      <div className="space-y-2">
          {categorias?.map((cat, idx) => {
          const status = getStatusForCategoria(cat?.id);
          const isUploading = uploadingId === cat?.id;
          const isDeleting = deletingId === cat?.id;
          const count = getCountForCategoria(cat?.id);

          return (
            <div
              key={cat?.id}
              className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border border-border hover:bg-background transition-colors">

                {/* Number + Name */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="text-sm text-foreground font-medium truncate">
                    {cat?.nombre}
                  </span>
                </div>

                {/* Status badge */}
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium flex-shrink-0 ${status?.color}`}>
                  {isUploading ?
                <><Icon name="Loader2" size={12} className="animate-spin mr-1" />Subiendo...</> :

                status?.label
                }
                </span>

                {/* Action buttons */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                  onClick={() => handleAgregarFotos(cat?.id)}
                  disabled={isUploading || isDeleting}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50"
                  title="Agregar fotos">

                    <Icon name="Upload" size={13} />
                    <span className="hidden sm:inline">Agregar</span>
                  </button>

                  <button
                  onClick={() => handleVerFotos(cat)}
                  disabled={count === 0 || isUploading || isDeleting}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Ver fotos">

                    <Icon name="Eye" size={13} />
                    <span className="hidden sm:inline">Ver</span>
                  </button>

                  <button
                  onClick={() => handleEliminarFotos(cat)}
                  disabled={count === 0 || isUploading || isDeleting}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Eliminar fotos">

                    {isDeleting ?
                  <Icon name="Loader2" size={13} className="animate-spin" /> :

                  <Icon name="Trash2" size={13} />
                  }
                    <span className="hidden sm:inline">Eliminar</span>
                  </button>
                </div>
              </div>);

        })}
        </div>
      }
      {/* View Photos Modal */}
      {viewModal?.open &&
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-card rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
            {/* Modal header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2 flex-wrap">
                <Icon name="Camera" size={18} className="text-primary" />
                <h4 className="font-semibold text-foreground text-sm">
                  {viewModal?.categoria?.nombre}
                </h4>
                <span className="text-xs text-muted-foreground">
                  ({viewModal?.fotos?.length} archivo{viewModal?.fotos?.length !== 1 ? 's' : ''})
                </span>
                {viewModal?.selectionMode &&
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700">
                    Modo selección
                  </span>
              }
              </div>
              <button
              onClick={handleCloseModal}
              className="p-1.5 rounded hover:bg-background transition-colors text-muted-foreground hover:text-foreground">

                <Icon name="X" size={18} />
              </button>
            </div>

            {/* Selection toolbar */}
            {viewModal?.selectionMode && viewModal?.fotos?.length > 0 &&
          <div className="flex items-center justify-between px-4 py-2 bg-red-50 border-b border-red-100">
                <button
              onClick={handleSelectAll}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-900 transition-colors">

                  <Icon name={selectedFotos?.length === viewModal?.fotos?.length ? "CheckSquare" : "Square"} size={14} />
                  {selectedFotos?.length === viewModal?.fotos?.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                </button>
                <span className="text-xs text-red-600 font-medium">
                  {selectedFotos?.length} seleccionado{selectedFotos?.length !== 1 ? 's' : ''}
                </span>
              </div>
          }

            {/* Modal body */}
            <div className="flex-1 overflow-y-auto p-4">
              {viewModal?.fotos?.length === 0 ?
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Icon name="ImageOff" size={40} className="mb-3 opacity-40" />
                  <p className="text-sm">No hay archivos en esta categoría.</p>
                </div> :

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {viewModal?.fotos?.map((foto) => {
                const url = getFotoUrl(foto?.ruta_archivo);
                const isSelected = selectedFotos?.includes(foto?.id);
                const isPdf = foto?.nombre_archivo?.toLowerCase()?.endsWith('.pdf') ||
                foto?.ruta_archivo?.toLowerCase()?.endsWith('.pdf');
                return (
                  <div
                    key={foto?.id}
                    className={`relative group rounded-lg overflow-hidden border bg-background aspect-square cursor-pointer transition-all ${
                    viewModal?.selectionMode ?
                    isSelected ?
                    'border-red-500 ring-2 ring-red-400' : 'border-border hover:border-red-300' : 'border-border'}`
                    }
                    onClick={viewModal?.selectionMode ? () => handleToggleSelectFoto(foto?.id) : undefined}>

                        {isPdf ?
                    <div className="w-full h-full flex flex-col items-center justify-center bg-red-50 gap-2 p-2">
                            <Icon name="FileText" size={36} className="text-red-500" />
                            <span className="text-xs text-red-700 font-medium text-center truncate w-full px-1">
                              {foto?.nombre_archivo}
                            </span>
                          </div> :
                    url ?
                    <img
                      src={url}
                      alt={foto?.nombre_archivo}
                      className="w-full h-full object-cover" /> :


                    <div className="w-full h-full flex items-center justify-center">
                            <Icon name="Image" size={32} className="text-muted-foreground opacity-40" />
                          </div>
                    }

                        {/* Checkbox overlay in selection mode */}
                        {viewModal?.selectionMode &&
                    <div className="absolute top-2 left-2">
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                      isSelected ? 'bg-red-500 border-red-500' : 'bg-white/80 border-gray-400'}`
                      }>
                              {isSelected && <Icon name="Check" size={12} className="text-white" />}
                            </div>
                          </div>
                    }

                        {/* Overlay on hover (only in view mode) */}
                        {!viewModal?.selectionMode &&
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
                            <p className="text-white text-xs text-center truncate w-full px-1">
                              {foto?.nombre_archivo}
                            </p>
                            <div className="flex gap-2">
                              {url &&
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded bg-white/20 hover:bg-white/30 text-white transition-colors"
                          title={isPdf ? "Abrir PDF" : "Ver en pantalla completa"}>

                                  <Icon name="ExternalLink" size={14} />
                                </a>
                        }
                              <button
                          onClick={() => handleDeleteSingleFoto(foto)}
                          className="p-1.5 rounded bg-red-500/80 hover:bg-red-600 text-white transition-colors"
                          title="Eliminar archivo">

                                <Icon name="Trash2" size={14} />
                              </button>
                            </div>
                          </div>
                    }
                      </div>);

              })}
                </div>
            }
            </div>

            {/* Modal footer */}
            <div className="p-4 border-t border-border flex items-center justify-between gap-3">
              {viewModal?.selectionMode ?
            <>
                  <button
                onClick={handleDeleteSelected}
                disabled={selectedFotos?.length === 0 || deletingSelected}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">

                    {deletingSelected ?
                <Icon name="Loader2" size={15} className="animate-spin" /> :

                <Icon name="Trash2" size={15} />
                }
                    {deletingSelected ?
                'Eliminando...' :
                `Eliminar${selectedFotos?.length > 0 ? ` (${selectedFotos?.length})` : ''}`}
                  </button>
                  <Button variant="outline" onClick={handleCloseModal}>
                    Cancelar
                  </Button>
                </> :

            <div className="ml-auto">
                  <Button variant="outline" onClick={handleCloseModal}>
                    Cerrar
                  </Button>
                </div>
            }
            </div>
          </div>
        </div>
      }
    </div>);

};

// ─── Evidencias de Supervisión Section ───────────────────────────────────────

const EvidenciasSupervisionSection = ({ projectId }) => {
  const [evidencias, setEvidencias] = useState([]);
  const [loading, setLoading] = useState(false);
  // Modal: create new evidencia
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newNombre, setNewNombre] = useState('');
  const [creating, setCreating] = useState(false);
  // Modal: add files to existing evidencia
  const [uploadModal, setUploadModal] = useState({ open: false, evidencia: null });
  const [archivos, setArchivos] = useState([]);
  const [loadingArchivos, setLoadingArchivos] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingArchivoId, setDeletingArchivoId] = useState(null);
  const fileInputRef = useRef(null);
  const createFileInputRef = useRef(null);
  const [pendingFiles, setPendingFiles] = useState([]);

  const fetchEvidencias = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const data = await supervisionEvidenciaService?.getByProyecto(projectId);
      setEvidencias(data || []);
    } catch (err) {
      console.error('Error cargando evidencias de supervisión:', err);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchEvidencias();
  }, [fetchEvidencias]);

  // ── Create evidencia ──────────────────────────────────────────────────────
  const handleOpenCreate = () => {
    setNewNombre('');
    setPendingFiles([]);
    setShowCreateModal(true);
  };

  const handleCreateFileSelect = (e) => {
    const files = Array.from(e?.target?.files || []);
    if (files?.length) {
      setPendingFiles((prev) => [...prev, ...files]);
    }
    if (createFileInputRef?.current) createFileInputRef.current.value = '';
  };

  const handleRemovePendingFile = (index) => {
    setPendingFiles((prev) => prev?.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    if (!newNombre?.trim() || !projectId) return;
    setCreating(true);
    try {
      const created = await supervisionEvidenciaService?.create(projectId, newNombre?.trim());
      // Upload any pending files
      for (const file of pendingFiles) {
        await supervisionEvidenciaService?.uploadArchivo(file, projectId, created?.id);
      }
      setShowCreateModal(false);
      setNewNombre('');
      setPendingFiles([]);
      await fetchEvidencias();
    } catch (err) {
      alert('Error al crear evidencia: ' + (err?.message || 'Error desconocido'));
    } finally {
      setCreating(false);
    }
  };

  // ── Upload files to existing evidencia ───────────────────────────────────
  const handleOpenUploadModal = async (evidencia) => {
    setUploadModal({ open: true, evidencia });
    setLoadingArchivos(true);
    try {
      const data = await supervisionEvidenciaService?.getArchivos(evidencia?.id);
      setArchivos(data || []);
    } catch (err) {
      console.error('Error cargando archivos:', err);
    } finally {
      setLoadingArchivos(false);
    }
  };

  const handleCloseUploadModal = () => {
    setUploadModal({ open: false, evidencia: null });
    setArchivos([]);
  };

  const handleUploadClick = () => {
    fileInputRef?.current?.click();
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e?.target?.files || []);
    if (!files?.length || !uploadModal?.evidencia) return;
    setUploading(true);
    try {
      for (const file of files) {
        await supervisionEvidenciaService?.uploadArchivo(file, projectId, uploadModal?.evidencia?.id);
      }
      const updated = await supervisionEvidenciaService?.getArchivos(uploadModal?.evidencia?.id);
      setArchivos(updated || []);
    } catch (err) {
      alert('Error al subir archivo: ' + (err?.message || 'Error desconocido'));
    } finally {
      setUploading(false);
      if (fileInputRef?.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteArchivo = async (archivo) => {
    if (!window.confirm(`¿Eliminar "${archivo?.nombre_archivo}"?`)) return;
    setDeletingArchivoId(archivo?.id);
    try {
      await supervisionEvidenciaService?.deleteArchivo(archivo?.id, archivo?.ruta_archivo);
      setArchivos((prev) => prev?.filter((a) => a?.id !== archivo?.id));
    } catch (err) {
      alert('Error al eliminar: ' + (err?.message || 'Error desconocido'));
    } finally {
      setDeletingArchivoId(null);
    }
  };

  const isPdf = (archivo) =>
    archivo?.nombre_archivo?.toLowerCase()?.endsWith('.pdf') ||
    archivo?.tipo_archivo?.includes?.('pdf');

  return (
    <div className="bg-card rounded-lg border border-border p-4 md:p-6 mt-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <Icon name="FolderOpen" size={22} className="text-primary flex-shrink-0" />
          <div>
            <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
              Evidencias Fotográficas y PDF
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Registros de evidencia con archivos adjuntos (imágenes y PDF)
            </p>
          </div>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex-shrink-0"
        >
          <Icon name="Plus" size={15} />
          Nueva Evidencia
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Icon name="Loader2" size={22} className="animate-spin text-primary mr-2" />
          <span className="text-sm text-muted-foreground">Cargando evidencias...</span>
        </div>
      ) : evidencias?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-muted-foreground border border-dashed border-border rounded-lg">
          <Icon name="FolderOpen" size={36} className="mb-3 opacity-30" />
          <p className="text-sm font-medium">Sin evidencias registradas</p>
          <p className="text-xs mt-1">Crea una nueva evidencia para adjuntar archivos.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {evidencias?.map((ev, idx) => (
            <div
              key={ev?.id}
              className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border border-border hover:bg-background transition-colors"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                  {idx + 1}
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  <Icon name="FileStack" size={15} className="text-muted-foreground flex-shrink-0" />
                  <span className="text-sm text-foreground font-medium truncate">{ev?.nombre}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-xs text-muted-foreground">
                  {new Date(ev?.created_at)?.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                </span>
                <button
                  onClick={() => handleOpenUploadModal(ev)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                  title="Ver y agregar archivos"
                >
                  <Icon name="Paperclip" size={13} />
                  <span className="hidden sm:inline">Archivos</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Create Evidencia Modal ── */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={(e) => { if (e?.target === e?.currentTarget) setShowCreateModal(false); }}
        >
          <div className="bg-card rounded-xl shadow-2xl w-full max-w-md border border-border flex flex-col max-h-[85vh]">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border flex-shrink-0">
              <div className="flex items-center gap-2">
                <Icon name="FolderPlus" size={18} className="text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Nueva Evidencia</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded hover:bg-background transition-colors text-muted-foreground hover:text-foreground"
              >
                <Icon name="X" size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Nombre de la evidencia <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newNombre}
                  onChange={(e) => setNewNombre(e?.target?.value)}
                  placeholder="Ej: Avance semana 1, Inspección cimentación..."
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
                  autoFocus
                />
              </div>

              {/* File upload */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Archivos (PDF o imágenes)
                </label>
                <input
                  ref={createFileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  multiple
                  className="hidden"
                  onChange={handleCreateFileSelect}
                />
                <button
                  type="button"
                  onClick={() => createFileInputRef?.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors w-full justify-center"
                >
                  <Icon name="Upload" size={15} />
                  Seleccionar archivos
                </button>

                {pendingFiles?.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {pendingFiles?.map((file, i) => {
                      const isPdfFile = file?.type?.includes('pdf') || file?.name?.toLowerCase()?.endsWith('.pdf');
                      return (
                        <div key={i} className="flex items-center gap-2 p-2 rounded-lg border border-border bg-background">
                          <div className={`flex-shrink-0 w-7 h-7 rounded flex items-center justify-center ${isPdfFile ? 'bg-red-50' : 'bg-blue-50'}`}>
                            <Icon name={isPdfFile ? 'FileText' : 'Image'} size={14} className={isPdfFile ? 'text-red-500' : 'text-blue-500'} />
                          </div>
                          <span className="flex-1 text-xs text-foreground truncate">{file?.name}</span>
                          <button
                            onClick={() => handleRemovePendingFile(i)}
                            className="p-1 rounded hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"
                          >
                            <Icon name="X" size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-border flex items-center justify-end gap-3 flex-shrink-0">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-border text-foreground hover:bg-muted transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={creating || !newNombre?.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {creating ? (
                  <><Icon name="Loader2" size={15} className="animate-spin" />Guardando...</>
                ) : (
                  <><Icon name="Save" size={15} />Guardar</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Upload Files Modal (for existing evidencia) ── */}
      {uploadModal?.open && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={(e) => { if (e?.target === e?.currentTarget) handleCloseUploadModal(); }}
        >
          <div className="bg-card rounded-xl shadow-2xl w-full max-w-lg border border-border flex flex-col max-h-[85vh]">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border flex-shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Icon name="Paperclip" size={18} className="text-primary flex-shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground truncate">
                    {uploadModal?.evidencia?.nombre}
                  </h3>
                  <p className="text-xs text-muted-foreground">Archivos adjuntos</p>
                </div>
              </div>
              <button
                onClick={handleCloseUploadModal}
                className="p-1.5 rounded hover:bg-background transition-colors text-muted-foreground hover:text-foreground flex-shrink-0"
              >
                <Icon name="X" size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />

              {loadingArchivos ? (
                <div className="flex items-center justify-center py-10">
                  <Icon name="Loader2" size={22} className="animate-spin text-primary mr-2" />
                  <span className="text-sm text-muted-foreground">Cargando archivos...</span>
                </div>
              ) : archivos?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                  <Icon name="FileX" size={36} className="mb-3 opacity-40" />
                  <p className="text-sm">No hay archivos adjuntos.</p>
                  <p className="text-xs mt-1">Sube PDFs o imágenes como evidencia.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {archivos?.map((archivo) => {
                    const url = supervisionEvidenciaService?.getPublicUrl(archivo?.ruta_archivo);
                    const isDeleting = deletingArchivoId === archivo?.id;
                    const pdf = isPdf(archivo);
                    return (
                      <div
                        key={archivo?.id}
                        className="flex items-center gap-3 p-3 rounded-lg border border-border bg-background hover:bg-muted/30 transition-colors"
                      >
                        <div className={`flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${pdf ? 'bg-red-50' : 'bg-blue-50'}`}>
                          <Icon name={pdf ? 'FileText' : 'Image'} size={18} className={pdf ? 'text-red-500' : 'text-blue-500'} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{archivo?.nombre_archivo}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(archivo?.created_at)?.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {url && (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded hover:bg-primary/10 text-primary transition-colors"
                              title="Abrir archivo"
                            >
                              <Icon name="ExternalLink" size={15} />
                            </a>
                          )}
                          <button
                            onClick={() => handleDeleteArchivo(archivo)}
                            disabled={isDeleting}
                            className="p-1.5 rounded hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors disabled:opacity-50"
                            title="Eliminar archivo"
                          >
                            {isDeleting ? (
                              <Icon name="Loader2" size={15} className="animate-spin" />
                            ) : (
                              <Icon name="Trash2" size={15} />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-border flex items-center justify-between gap-3 flex-shrink-0">
              <button
                onClick={handleUploadClick}
                disabled={uploading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? (
                  <><Icon name="Loader2" size={15} className="animate-spin" />Subiendo...</>
                ) : (
                  <><Icon name="Upload" size={15} />Agregar archivos</>
                )}
              </button>
              <button
                onClick={handleCloseUploadModal}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-border text-foreground hover:bg-muted transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main SupervisionTab ───────────────────────────────────────────────────────

const SupervisionTab = ({ onStatusChange, projectId }) => {
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [proveedor, setProveedor] = useState('');
  const [materialRows, setMaterialRows] = useState([
    { material: '', unidad: '', quantity: '', requiredDate: '' }
  ]);
  const [materialRequests, setMaterialRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updatingGrupo, setUpdatingGrupo] = useState(null);
  const [error, setError] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState(null);
  const [importSuccess, setImportSuccess] = useState(null);
  // Track which solicitud groups are expanded
  const [expandedGroups, setExpandedGroups] = useState({});
  // Evidence modal state
  const [evidenciaModal, setEvidenciaModal] = useState({ open: false, grupoId: null, solicitudNum: null });
  const excelInputRef = useRef(null);

  const fetchSolicitudes = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await solicitudesMaterialService?.getByProyecto(projectId);
      setMaterialRequests(data || []);
    } catch (err) {
      setError('Error al cargar solicitudes: ' + err?.message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchSolicitudes();
  }, [fetchSolicitudes]);
  const lastStatusRef = useRef(null);

  // Group items by solicitud_grupo_id
  const solicitudGroups = React.useMemo(() => {
    const groups = {};
    materialRequests?.forEach((item) => {
      const grupoId = item?.solicitud_grupo_id || item?.id;
      if (!groups?.[grupoId]) {
        groups[grupoId] = {
          grupoId,
          items: [],
          estado: item?.estado,
          fecha_solicitud: item?.fecha_solicitud,
          responsable: item?.responsable,
          created_at: item?.created_at,
          proveedor: item?.proveedor || null,
        };
      }
      groups?.[grupoId]?.items?.push(item);
      // Inherit proveedor from any item that has it
      if (!groups?.[grupoId]?.proveedor && item?.proveedor) {
        groups[grupoId].proveedor = item?.proveedor;
      }
      // Group estado: if any item is pendiente → pendiente; all aceptada → aceptada; all rechazada → rechazada
      const estados = groups?.[grupoId]?.items?.map((i) => i?.estado);
      if (estados?.every((e) => e === 'aceptada')) {
        groups[grupoId].estado = 'aceptada';
      } else if (estados?.every((e) => e === 'rechazada')) {
        groups[grupoId].estado = 'rechazada';
      } else {
        groups[grupoId].estado = 'pendiente';
      }
    });
    // Sort groups by created_at descending
    return Object.values(groups)?.sort((a, b) =>
      new Date(b?.created_at) - new Date(a?.created_at)
    );
  }, [materialRequests]);

  // Compute and report supervision status
  useEffect(() => {
    let newStatus = 'pendiente';
    if (solicitudGroups?.length) {
      if (solicitudGroups?.every((g) => g?.estado === 'aceptada')) {
        newStatus = 'completado';
      } else {
        newStatus = 'en_progreso';
      }
    }
    if (lastStatusRef?.current !== newStatus) {
      lastStatusRef.current = newStatus;
      onStatusChange?.(newStatus);
    }
  }, [solicitudGroups]);

  const handleNewRequest = () => {
    setIsMaterialModalOpen(true);
  };

  const handleAddMaterialRow = () => {
    setMaterialRows((prev) => [...prev, { material: '', unidad: '', quantity: '', requiredDate: '' }]);
  };

  const handleRemoveMaterialRow = (index) => {
    setMaterialRows((prev) => prev?.filter((_, i) => i !== index));
  };

  const handleMaterialRowChange = (index, field, value) => {
    setMaterialRows((prev) =>
      prev?.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleMaterialSubmit = async () => {
    if (!projectId) return;
    const validRows = materialRows?.filter((r) => r?.material?.trim() && r?.quantity?.trim());
    if (!validRows?.length) return;
    setSubmitting(true);
    try {
      const grupoId = crypto.randomUUID();
      const payloads = validRows?.map((row) => ({
        proyecto_id: projectId,
        material: row?.material?.trim(),
        cantidad: row?.quantity?.trim(),
        unidad_medida: row?.unidad?.trim() || null,
        fecha_requerida: row?.requiredDate || null,
        responsable: 'Usuario Actual',
        estado: 'pendiente',
        solicitud_grupo_id: grupoId,
        proveedor: proveedor?.trim() || null,
      }));
      await solicitudesMaterialService?.createBatch(payloads);
      setIsMaterialModalOpen(false);
      setProveedor('');
      setMaterialRows([{ material: '', unidad: '', quantity: '', requiredDate: '' }]);
      await fetchSolicitudes();
    } catch (err) {
      alert('Error al crear solicitud: ' + err?.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateEstadoGrupo = async (grupoId, nuevoEstado) => {
    setUpdatingGrupo(grupoId);
    try {
      await solicitudesMaterialService?.updateEstadoByGrupo(grupoId, nuevoEstado);
      await fetchSolicitudes();
    } catch (err) {
      alert('Error al actualizar estado: ' + err?.message);
    } finally {
      setUpdatingGrupo(null);
    }
  };

  const handleOpenEvidencia = (grupoId, solicitudNum) => {
    setEvidenciaModal({ open: true, grupoId, solicitudNum });
  };

  const handleCloseEvidencia = () => {
    setEvidenciaModal({ open: false, grupoId: null, solicitudNum: null });
  };

  const toggleGroup = (grupoId) => {
    setExpandedGroups((prev) => ({ ...prev, [grupoId]: !prev?.[grupoId] }));
  };

  const getStatusColor = (estado) => {
    const map = {
      pendiente: 'bg-gray-100 text-gray-700',
      aceptada: 'bg-green-100 text-green-700',
      rechazada: 'bg-red-100 text-red-700'
    };
    return map?.[estado] || 'bg-gray-100 text-gray-600';
  };

  const getStatusLabel = (estado) => {
    const map = {
      pendiente: 'Pendiente',
      aceptada: 'Aceptada',
      rechazada: 'Rechazada'
    };
    return map?.[estado] || estado;
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date)?.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const handleImportExcel = () => {
    setImportError(null);
    setImportSuccess(null);
    excelInputRef?.current?.click();
  };

  const handleExcelFileChange = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file || !projectId) return;

    setImporting(true);
    setImportError(null);
    setImportSuccess(null);

    try {
      const data = await file?.arrayBuffer();
      const workbook = XLSX?.read(data, { type: 'array' });
      const sheetName = workbook?.SheetNames?.[0];
      const worksheet = workbook?.Sheets?.[sheetName];

      // ── Extract proveedor name from header area (rows 1-14) ──────────────
      // The proveedor appears as a large bold merged cell around row 10-11
      // We scan all cells in rows 1-14 looking for the PROVEEDOR label row,
      // then grab the large text value in the next row(s) in the right half of the sheet.
      let proveedorName = '';

      // Strategy 1: look for a cell whose value contains "PROVEEDOR" (label),
      // then the actual name is in the next row in the same column range.
      // Strategy 2: scan rows 8-13 for a non-empty cell that is NOT a known
      // header keyword and is longer than 10 chars (the supplier name).
      const headerKeywords = [
        'ELABORO', 'LUGAR', 'GUNDERSON', 'REQ', 'PRESUPUESTO', 'REQUISICION',
        'SOLUCIONES', 'SOLICITO', 'COLOCAR', 'EN OBRA', 'ARTICULO', 'U. MED',
        'UNIDADES', 'PRECIO', 'DESCTO', 'IMPORTE', 'PROYECTO', 'PROVEEDOR',
        'N', 'DE', 'S', 'RL', 'CV', 'OC'
      ];

      // Primary strategy: find the cell with "PROVEEDOR" label and read the cell below it
      const maxRows = 20;
      const maxCols = 20;
      for (let r = 0; r < maxRows && !proveedorName; r++) {
        for (let c = 0; c < maxCols && !proveedorName; c++) {
          const cellAddr = XLSX?.utils?.encode_cell({ r, c });
          const cell = worksheet?.[cellAddr];
          if (!cell) continue;
          const val = cell?.v?.toString()?.trim()?.toUpperCase();
          if (val === 'PROVEEDOR' || val === 'P R O V E E D O R') {
            // Read the cell directly below (r+1, same column)
            // Also check merged cells — the supplier name may span multiple columns
            // so scan a few columns starting from c
            for (let dc = 0; dc < 8; dc++) {
              const belowAddr = XLSX?.utils?.encode_cell({ r: r + 1, c: c + dc });
              const belowCell = worksheet?.[belowAddr];
              if (!belowCell) continue;
              const belowVal = belowCell?.v?.toString()?.trim();
              if (belowVal && belowVal?.length > 3 && !/^\d[\d/.,\s]*$/?.test(belowVal)) {
                const upperBelow = belowVal?.toUpperCase();
                if (!upperBelow?.includes('SOLUCIONES ECOLOGICAS') &&
                    !upperBelow?.includes('ARTICULO') &&
                    !upperBelow?.includes('U. MED')) {
                  proveedorName = belowVal;
                  break;
                }
              }
            }
          }
        }
      }

      // Fallback: scan rows 8-13, columns E-P (5-16) for the proveedor name
      if (!proveedorName) {
        for (let r = 8; r <= 13 && !proveedorName; r++) {
          for (let c = 4; c <= 16 && !proveedorName; c++) {
            const cellAddr = XLSX?.utils?.encode_cell({ r: r - 1, c: c - 1 });
            const cell = worksheet?.[cellAddr];
            if (!cell) continue;
            const val = cell?.v?.toString()?.trim();
            if (!val || val?.length < 8) continue;
            // Skip if it matches known header keywords
            const upper = val?.toUpperCase();
            const isKeyword = headerKeywords?.some((kw) => upper === kw || upper?.startsWith(kw + ' ') || upper?.startsWith(kw + ':'));
            if (isKeyword) continue;
            // Skip pure numbers or dates
            if (/^\d[\d/.,\s]*$/?.test(val)) continue;
            // Skip company name row (SOLUCIONES ECOLOGICAS...)
            if (upper?.includes('SOLUCIONES ECOLOGICAS')) continue;
            // This looks like the proveedor name
            proveedorName = val;
          }
        }
      }

      // Fallback: scan merged cell values via worksheet['!merges']
      if (!proveedorName) {
        const merges = worksheet?.['!merges'] || [];
        for (const merge of merges) {
          // Only look at merges in rows 7-13 (0-indexed: 6-12)
          if (merge?.s?.r < 6 || merge?.s?.r > 12) continue;
          const cellAddr = XLSX?.utils?.encode_cell({ r: merge?.s?.r, c: merge?.s?.c });
          const cell = worksheet?.[cellAddr];
          if (!cell) continue;
          const val = cell?.v?.toString()?.trim();
          if (!val || val?.length < 8) continue;
          const upper = val?.toUpperCase();
          if (upper?.includes('SOLUCIONES ECOLOGICAS')) continue;
          if (upper?.includes('PROVEEDOR')) continue;
          if (/^\d[\d/.,\s]*$/?.test(val)) continue;
          proveedorName = val;
          break;
        }
      }

      const rows = [];
      for (let r = 15; r <= 245; r++) {
        const material = worksheet?.[`D${r}`]?.v || '';
        const unidad = worksheet?.[`E${r}`]?.v || '';
        const cantidad = worksheet?.[`F${r}`]?.v || '';
        if (!material?.toString()?.trim()) continue;
        rows?.push({ material, unidad, cantidad });
      }

      if (!rows?.length) {
        setImportError("No se encontraron materiales");
        return;
      }

      // All items from this import share the same grupo_id — single batch insert
      const grupoId = crypto.randomUUID();
      const payloads = rows?.map((row) => ({
        proyecto_id: projectId,
        material: row?.material?.toString()?.trim(),
        cantidad: row?.cantidad?.toString(),
        unidad_medida: row?.unidad?.toString()?.trim() || null,
        fecha_requerida: null,
        responsable: "Importado Excel",
        estado: "pendiente",
        solicitud_grupo_id: grupoId,
        proveedor: proveedorName || null,
      }));

      await solicitudesMaterialService?.createBatch(payloads);

      await fetchSolicitudes();
      setImportSuccess(`Se importaron ${rows?.length} material${rows?.length !== 1 ? 'es' : ''} en una nueva solicitud${proveedorName ? ` (Proveedor: ${proveedorName})` : ''}.`);
    } catch (err) {
      setImportError('Error al procesar el archivo Excel: ' + (err?.message || 'Error desconocido'));
    } finally {
      setImporting(false);
      if (excelInputRef?.current) excelInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Solicitudes de Material */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Solicitudes de Material
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleExcelFileChange}
            />
            <button
              onClick={handleImportExcel}
              disabled={importing}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {importing ? (
                <Icon name="Loader2" size={16} className="animate-spin" />
              ) : (
                <Icon name="FileSpreadsheet" size={16} />
              )}
              {importing ? 'Importando...' : 'Importar Excel'}
            </button>
            <Button variant="default" iconName="Plus" iconPosition="left" onClick={handleNewRequest}>
              Solicitar Material
            </Button>
          </div>
        </div>

        {/* Import feedback messages */}
        {importError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700 flex items-start gap-2">
            <Icon name="AlertCircle" size={16} className="flex-shrink-0 mt-0.5" />
            <span>{importError}</span>
          </div>
        )}
        {importSuccess && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md text-sm text-green-700 flex items-start gap-2">
            <Icon name="CheckCircle" size={16} className="flex-shrink-0 mt-0.5" />
            <span>{importSuccess}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Icon name="Loader2" size={24} className="animate-spin text-primary mr-2" />
            <span className="text-sm text-muted-foreground">Cargando solicitudes...</span>
          </div>
        ) : solicitudGroups?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
            <Icon name="Package" size={40} className="mb-3 opacity-40" />
            <p className="text-sm">No hay solicitudes de material registradas.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {solicitudGroups?.map((grupo, idx) => {
              const isExpanded = !!expandedGroups?.[grupo?.grupoId];
              const isUpdating = updatingGrupo === grupo?.grupoId;
              const solicitudNum = solicitudGroups?.length - idx;

              return (
                <div key={grupo?.grupoId} className="border border-border rounded-lg overflow-hidden">
                  {/* Solicitud header row */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 bg-background">
                    {/* Toggle + title */}
                    <button
                      onClick={() => toggleGroup(grupo?.grupoId)}
                      className="flex items-center gap-2 flex-1 min-w-0 text-left"
                    >
                      <Icon
                        name={isExpanded ? 'ChevronDown' : 'ChevronRight'}
                        size={16}
                        className="text-muted-foreground flex-shrink-0"
                      />
                      <Icon name="ClipboardList" size={18} className="text-primary flex-shrink-0" />
                      <div className="min-w-0">
                        <span className="text-sm font-semibold text-foreground">
                          Solicitud #{solicitudNum}
                        </span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {grupo?.items?.length} material{grupo?.items?.length !== 1 ? 'es' : ''}
                        </span>
                        {grupo?.proveedor && (
                          <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-50 text-yellow-800 border border-yellow-200">
                            <Icon name="Store" size={11} className="flex-shrink-0" />
                            {grupo?.proveedor}
                          </span>
                        )}
                      </div>
                    </button>

                    {/* Meta info */}
                    <div className="flex items-center gap-3 flex-shrink-0 flex-wrap">
                      <span className="text-xs text-muted-foreground hidden md:inline">
                        {formatDate(grupo?.fecha_solicitud || grupo?.created_at)}
                      </span>
                      <span className="text-xs text-muted-foreground hidden lg:inline">
                        {grupo?.responsable || '-'}
                      </span>
                      {/* Status badge */}
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${getStatusColor(grupo?.estado)}`}>
                        {getStatusLabel(grupo?.estado)}
                      </span>
                      {/* Accept / Reject actions on the solicitud */}
                      <div className="flex items-center gap-2">
                        {grupo?.estado !== 'aceptada' && (
                          <button
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-green-50 text-green-700 hover:bg-green-100 transition-colors disabled:opacity-50"
                            title="Aceptar solicitud"
                            disabled={isUpdating}
                            onClick={() => handleUpdateEstadoGrupo(grupo?.grupoId, 'aceptada')}
                          >
                            {isUpdating ? (
                              <Icon name="Loader2" size={14} className="animate-spin" />
                            ) : (
                              <Icon name="CheckCircle" size={14} />
                            )}
                            Aceptar
                          </button>
                        )}
                        {grupo?.estado !== 'rechazada' && (
                          <button
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 transition-colors disabled:opacity-50"
                            title="Rechazar solicitud"
                            disabled={isUpdating}
                            onClick={() => handleUpdateEstadoGrupo(grupo?.grupoId, 'rechazada')}
                          >
                            {isUpdating ? (
                              <Icon name="Loader2" size={14} className="animate-spin" />
                            ) : (
                              <Icon name="XCircle" size={14} />
                            )}
                            Rechazar
                          </button>
                        )}
                        {/* Importar Evidencia button */}
                        <button
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                          title="Importar evidencia (PDF o imágenes)"
                          onClick={() => handleOpenEvidencia(grupo?.grupoId, solicitudNum)}
                        >
                          <Icon name="Paperclip" size={14} />
                          Importar Evidencia
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expandable items list */}
                  {isExpanded && (
                    <div className="border-t border-border">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            <th className="text-left py-2 px-4 text-xs font-medium text-muted-foreground">Material</th>
                            <th className="text-left py-2 px-4 text-xs font-medium text-muted-foreground">U. Med</th>
                            <th className="text-left py-2 px-4 text-xs font-medium text-muted-foreground">Cantidad</th>
                          </tr>
                        </thead>
                        <tbody>
                          {grupo?.items?.map((item) => (
                            <tr key={item?.id} className="border-b border-border last:border-0 hover:bg-background/50 transition-colors">
                              <td className="py-2.5 px-4">
                                <div className="flex items-center gap-2">
                                  <Icon name="Package" size={14} className="text-muted-foreground flex-shrink-0" />
                                  <span className="text-sm text-foreground">{item?.material}</span>
                                </div>
                              </td>
                              <td className="py-2.5 px-4 text-sm text-muted-foreground">{item?.unidad_medida || '-'}</td>
                              <td className="py-2.5 px-4 text-sm text-foreground">{item?.cantidad}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {/* Evidencia Fotográfica Section */}
      <EvidenciaFotograficaSection projectId={projectId} />

      {/* Evidencias Fotográficas y PDF Section */}
      <EvidenciasSupervisionSection projectId={projectId} />

      {/* Evidencia por Solicitud Modal */}
      {evidenciaModal?.open && (
        <SolicitudEvidenciaModal
          grupoId={evidenciaModal?.grupoId}
          proyectoId={projectId}
          solicitudNum={evidenciaModal?.solicitudNum}
          onClose={handleCloseEvidencia}
        />
      )}
      {/* ── Nueva Solicitud de Material Modal (inline, no nested form) ── */}
      {isMaterialModalOpen && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={(e) => { if (e?.target === e?.currentTarget) setIsMaterialModalOpen(false); }}
        >
          <div className="bg-card rounded-xl shadow-2xl w-full max-w-2xl border border-border flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border flex-shrink-0">
              <div className="flex items-center gap-2">
                <Icon name="ClipboardList" size={20} className="text-primary" />
                <h2 className="text-lg font-heading font-semibold text-foreground">Nueva Solicitud de Material</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsMaterialModalOpen(false);
                  setProveedor('');
                  setMaterialRows([{ material: '', unidad: '', quantity: '', requiredDate: '' }]);
                }}
                className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              >
                <Icon name="X" size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-5 overflow-y-auto flex-1">
              {/* Proveedor */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Proveedor
                </label>
                <input
                  type="text"
                  value={proveedor}
                  onChange={(e) => setProveedor(e?.target?.value)}
                  placeholder="Ej: Ferretería El Constructor S.A."
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
                />
              </div>

              {/* Materials list */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-foreground">
                    Materiales <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddMaterialRow}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                  >
                    <Icon name="Plus" size={13} />
                    Agregar material
                  </button>
                </div>

                {/* Column headers */}
                <div className="grid grid-cols-[1fr_100px_100px_130px_32px] gap-2 mb-1 px-1">
                  <span className="text-xs text-muted-foreground font-medium">Material</span>
                  <span className="text-xs text-muted-foreground font-medium">Unidad de Medida</span>
                  <span className="text-xs text-muted-foreground font-medium">Cantidad</span>
                  <span className="text-xs text-muted-foreground font-medium">Fecha requerida</span>
                  <span />
                </div>

                <div className="space-y-2">
                  {materialRows?.map((row, index) => (
                    <div key={index} className="grid grid-cols-[1fr_100px_100px_130px_32px] gap-2 items-center">
                      <input
                        type="text"
                        value={row?.material}
                        onChange={(e) => handleMaterialRowChange(index, 'material', e?.target?.value)}
                        placeholder="Ej: Cemento Portland"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
                      />
                      <input
                        type="text"
                        value={row?.unidad}
                        onChange={(e) => handleMaterialRowChange(index, 'unidad', e?.target?.value)}
                        placeholder="Ej: kg, m², pza"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
                      />
                      <input
                        type="text"
                        value={row?.quantity}
                        onChange={(e) => handleMaterialRowChange(index, 'quantity', e?.target?.value)}
                        placeholder="Ej: 50"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
                      />
                      <input
                        type="date"
                        value={row?.requiredDate}
                        onChange={(e) => handleMaterialRowChange(index, 'requiredDate', e?.target?.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveMaterialRow(index)}
                        disabled={materialRows?.length === 1}
                        className="flex items-center justify-center w-8 h-8 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Eliminar fila"
                      >
                        <Icon name="Trash2" size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <p className="mt-2 text-xs text-muted-foreground">
                  {materialRows?.filter((r) => r?.material?.trim() && r?.quantity?.trim())?.length} de {materialRows?.length} fila{materialRows?.length !== 1 ? 's' : ''} válida{materialRows?.filter((r) => r?.material?.trim() && r?.quantity?.trim())?.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-border flex-shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsMaterialModalOpen(false);
                  setProveedor('');
                  setMaterialRows([{ material: '', unidad: '', quantity: '', requiredDate: '' }]);
                }}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-border text-foreground hover:bg-muted transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={submitting || !materialRows?.some((r) => r?.material?.trim() && r?.quantity?.trim())}
                onClick={handleMaterialSubmit}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Icon name="Loader2" size={15} className="animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Icon name="Save" size={15} />
                    Guardar Solicitud
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupervisionTab;