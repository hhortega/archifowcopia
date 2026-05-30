import React, { useState, useEffect, useContext } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';

import { projectService } from '../../../services/projectService';
import { documentService } from '../../../services/documentService';
import { revisionService } from '../../../services/revisionService';
import { AuthContext } from '../../../contexts/AuthContext';

const SECCION_ANTEPROYECTO = 'anteproyecto_docs';

const AnteproyectoTab = ({ concepto = '', projectId, onRefetch, tipoProyectoId, onStatusChange, persistedStatus }) => {
  const [conceptDescription, setConceptDescription] = useState(concepto);
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [newRevision, setNewRevision] = useState({ comentario: '', estado: 'Pendiente', version: 1 });
  const [freeDocuments, setFreeDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [revisions, setRevisions] = useState([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [savingRevision, setSavingRevision] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [manualCompleted, setManualCompleted] = useState(persistedStatus === 'completado');
  const { user } = useContext(AuthContext);

  React.useEffect(() => {
    setConceptDescription(concepto);
  }, [concepto]);

  useEffect(() => {
    if (projectId) {
      loadFreeDocuments();
      loadRevisions();
    }
  }, [projectId]);

  // Compute and report status
  useEffect(() => {
    if (manualCompleted) {
      onStatusChange?.('completado');
      return;
    }
    const hasDocs = freeDocuments?.length > 0;
    if (hasDocs) {
      onStatusChange?.('en_progreso');
    } else {
      onStatusChange?.('pendiente');
    }
  }, [conceptDescription, freeDocuments, manualCompleted]);

  const loadFreeDocuments = async () => {
    try {
      setLoadingDocs(true);
      const { data, error } = await documentService?.getFreeDocuments(projectId, SECCION_ANTEPROYECTO);
      if (error) {
        console.error('Error loading free documents:', error);
        setFreeDocuments([]);
      } else {
        setFreeDocuments(data || []);
      }
    } catch (error) {
      console.error('Error in loadFreeDocuments:', error);
      setFreeDocuments([]);
    } finally {
      setLoadingDocs(false);
    }
  };

  const loadRevisions = async () => {
    try {
      setLoadingRevisions(true);
      const { data, error } = await revisionService?.getRevisionesByProyecto(projectId);
      if (error) {
        console.error('Error loading revisions:', error);
        setRevisions([]);
      } else {
        setRevisions(data || []);
      }
    } catch (error) {
      console.error('Error in loadRevisions:', error);
      setRevisions([]);
    } finally {
      setLoadingRevisions(false);
    }
  };

  const handleSaveDescription = async () => {
    if (!projectId) {
      alert('Error: No se puede guardar sin un ID de proyecto');
      return;
    }
    try {
      setIsSaving(true);
      const result = await projectService?.updateProject(projectId, { concepto: conceptDescription });
      if (result?.error) {
        alert('Error al guardar la descripción del concepto');
      } else {
        alert('Descripción del concepto guardada exitosamente');
        if (onRefetch) await onRefetch();
      }
    } catch (error) {
      console.error('Error al guardar descripción:', error);
      alert('Error al guardar la descripción del concepto');
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    if (file?.size > 52428800) {
      alert('El archivo excede el tamaño máximo de 50MB');
      return;
    }
    try {
      setUploading(true);
      const { data, error } = await documentService?.uploadFreeDocument(
        file,
        projectId,
        SECCION_ANTEPROYECTO,
        user?.id
      );
      if (error) {
        console.error('Error uploading document:', error);
        alert('Error al subir el archivo');
      } else {
        await loadFreeDocuments();
      }
    } catch (error) {
      console.error('Error in handleFileUpload:', error);
      alert('Error al subir el archivo');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleViewDocument = async (doc) => {
    try {
      const { data: url, error } = await documentService?.getDocumentUrl(doc?.rutaArchivo);
      if (error) {
        alert('Error al obtener el documento');
      } else {
        window.open(url, '_blank');
      }
    } catch (error) {
      console.error('Error in handleViewDocument:', error);
      alert('Error al abrir el documento');
    }
  };

  const handleDownloadDocument = async (doc) => {
    try {
      const { data: url, error } = await documentService?.getDocumentUrl(doc?.rutaArchivo);
      if (error) {
        alert('Error al descargar el archivo');
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = doc?.nombreArchivo;
        document.body?.appendChild(link);
        link?.click();
        document.body?.removeChild(link);
      }
    } catch (error) {
      console.error('Error in handleDownloadDocument:', error);
      alert('Error al descargar el archivo');
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!window.confirm('¿Está seguro de que desea eliminar este archivo?')) return;
    try {
      const { error } = await documentService?.deleteDocument(docId);
      if (error) {
        alert('Error al eliminar el documento');
      } else {
        await loadFreeDocuments();
      }
    } catch (error) {
      console.error('Error in handleDeleteDocument:', error);
      alert('Error al eliminar el documento');
    }
  };

  const handleAddRevision = () => setIsRevisionModalOpen(true);

  const handleRevisionSubmit = async (e) => {
    e?.preventDefault();
    if (!newRevision?.comentario?.trim()) {
      alert('Por favor ingrese un comentario');
      return;
    }
    try {
      setSavingRevision(true);
      const { data, error } = await revisionService?.addRevision({
        proyectoId: projectId,
        comentario: newRevision?.comentario,
        estado: newRevision?.estado,
        version: newRevision?.version,
        authUser: user,
      });
      if (error) {
        alert('Error al guardar la revisión: ' + error?.message);
      } else {
        await loadRevisions();
        alert('Revisión agregada exitosamente');
        setIsRevisionModalOpen(false);
        setNewRevision({ comentario: '', estado: 'Pendiente', version: 1 });
      }
    } catch (error) {
      console.error('Error in handleRevisionSubmit:', error);
      alert('Error al guardar la revisión');
    } finally {
      setSavingRevision(false);
    }
  };

  const formatDate = (date) =>
    new Date(date)?.toLocaleDateString('es-ES', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });

  return (
    <div className="space-y-6">
      {/* Status + Marcar Completo */}
      {!manualCompleted && freeDocuments?.length > 0 && (
        <div className="flex items-center justify-between bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block" />
            <span className="text-sm font-medium text-yellow-800">Anteproyecto en progreso — tiene documentos subidos</span>
          </div>
          <button
            onClick={() => setManualCompleted(true)}
            className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-md hover:bg-green-700 transition-colors"
          >
            Marcar Completo
          </button>
        </div>
      )}
      {manualCompleted && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
          <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" />
          <span className="text-sm font-medium text-green-800">Anteproyecto completado</span>
          <button
            onClick={() => setManualCompleted(false)}
            className="ml-auto px-3 py-1 text-xs text-green-700 underline hover:no-underline"
          >
            Desmarcar
          </button>
        </div>
      )}
      {/* Descripción del Concepto */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground mb-4">
          Descripción del Concepto
        </h3>
        <textarea
          className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          rows="6"
          value={conceptDescription}
          onChange={(e) => setConceptDescription(e?.target?.value)}
          placeholder="Describa el concepto del anteproyecto..."
        />
        <div className="flex justify-end mt-4">
          <Button
            variant="default"
            iconName="Save"
            iconPosition="left"
            onClick={handleSaveDescription}
            disabled={isSaving}
          >
            {isSaving ? 'Guardando...' : 'Guardar Descripción'}
          </Button>
        </div>
      </div>

      {/* Documentos Necesarios – free upload */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Documentos Anteproyecto
          </h3>
          <label htmlFor="free-upload-input">
            <Button
              variant="default"
              iconName="Upload"
              iconPosition="left"
              disabled={uploading}
              asChild
            >
              <span className="cursor-pointer">
                {uploading ? 'Subiendo...' : 'Subir Archivo'}
              </span>
            </Button>
            <input
              id="free-upload-input"
              type="file"
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.dwg,.DWG"
              onChange={handleFileUpload}
              disabled={uploading}
            />
          </label>
        </div>

        {loadingDocs ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Cargando documentos...</p>
          </div>
        ) : freeDocuments?.length === 0 ? (
          <div className="text-center py-8">
            <Icon name="FolderOpen" size={40} className="text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No hay archivos subidos aún</p>
            <p className="text-sm text-muted-foreground mt-1">Usa el botón "Subir Archivo" para agregar documentos</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Archivo</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden md:table-cell">Fecha</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden lg:table-cell">Subido por</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {freeDocuments?.map((doc) => (
                  <tr key={doc?.id} className="border-b border-border hover:bg-muted hover:bg-opacity-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Icon name="FileText" size={18} className="text-primary flex-shrink-0" />
                        <span className="text-sm text-foreground font-medium break-all">
                          {doc?.nombreArchivo}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground hidden md:table-cell">
                      {doc?.fechaSubida ? formatDate(doc?.fechaSubida) : '-'}
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground hidden lg:table-cell">
                      {doc?.usuario?.nombre || '-'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        {/* Upload new file button */}
                        <label htmlFor={`reupload-${doc?.id}`} title="Subir nuevo archivo">
                          <Button variant="ghost" size="sm" iconName="Upload" disabled={uploading} asChild>
                            <span className="cursor-pointer" />
                          </Button>
                          <input
                            id={`reupload-${doc?.id}`}
                            type="file"
                            className="hidden"
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.dwg,.DWG"
                            onChange={handleFileUpload}
                            disabled={uploading}
                          />
                        </label>
                        <Button
                          variant="ghost"
                          size="sm"
                          iconName="Eye"
                          title="Ver archivo"
                          onClick={() => handleViewDocument(doc)}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          iconName="Download"
                          title="Descargar archivo"
                          onClick={() => handleDownloadDocument(doc)}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          iconName="Trash2"
                          title="Eliminar archivo"
                          onClick={() => handleDeleteDocument(doc?.id)}
                          className="text-error hover:text-error"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Revisiones y Comentarios */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Revisiones y Comentarios
          </h3>
          <Button variant="default" iconName="Plus" iconPosition="left" onClick={handleAddRevision}>
            Agregar Revisión
          </Button>
        </div>

        {loadingRevisions ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Cargando revisiones...</p>
          </div>
        ) : revisions?.length === 0 ? (
          <div className="text-center py-8">
            <Icon name="MessageSquare" size={40} className="text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No hay revisiones registradas aún</p>
          </div>
        ) : (
          <div className="space-y-3">
            {revisions?.map((revision) => (
              <div key={revision?.id} className="p-4 bg-background rounded-lg border border-border">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3">
                    <Icon name="MessageSquare" size={20} className="text-primary flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Versión {revision?.version}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(revision?.fecha)}</p>
                      {revision?.usuarios?.nombre && (
                        <p className="text-xs text-muted-foreground">Por: {revision?.usuarios?.nombre}</p>
                      )}
                    </div>
                  </div>
                  <span className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-medium ${
                    revision?.estado === 'Aprobado con cambios'
                      ? 'bg-success text-success-foreground'
                      : revision?.estado === 'Pendiente' ? 'bg-warning text-warning-foreground' : 'bg-muted text-muted-foreground'
                  }`}>
                    {revision?.estado}
                  </span>
                </div>
                <p className="text-sm text-foreground pl-8">{revision?.comentario}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Revision Modal */}
      <Modal
        isOpen={isRevisionModalOpen}
        onClose={() => {
          setIsRevisionModalOpen(false);
          setNewRevision({ comentario: '', estado: 'Pendiente', version: 1 });
        }}
        title="Agregar Revisión"
        onSubmit={handleRevisionSubmit}
        submitLabel={savingRevision ? 'Guardando...' : 'Agregar'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Versión</label>
            <input
              type="number"
              min="1"
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              value={newRevision?.version}
              onChange={(e) => setNewRevision({ ...newRevision, version: parseInt(e?.target?.value) || 1 })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Comentarios</label>
            <textarea
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              rows="4"
              value={newRevision?.comentario}
              onChange={(e) => setNewRevision({ ...newRevision, comentario: e?.target?.value })}
              placeholder="Ingrese los comentarios de la revisión..."
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Estado</label>
            <select
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              value={newRevision?.estado}
              onChange={(e) => setNewRevision({ ...newRevision, estado: e?.target?.value })}
            >
              <option value="Pendiente">Pendiente</option>
              <option value="Aprobado con cambios">Aprobado con cambios</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AnteproyectoTab;