import React, { useState, useEffect, useRef } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import { getFreeDocuments, uploadFreeDocument, getDocumentUrl, downloadDocument, deleteDocument } from '../../../services/documentService';

const SECCION = 'planos_as_built';

const ProjectClosureTab = ({ projectId, userId }) => {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [newReport, setNewReport] = useState({ title: '', description: '' });

  // Planos As Built state
  const [asBuiltPlans, setAsBuiltPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [uploadingPlan, setUploadingPlan] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const fileInputRef = useRef(null);

  const [finalObservations, setFinalObservations] = useState(`Proyecto completado satisfactoriamente dentro del plazo establecido.\n\nObservaciones generales:\n- Todas las instalaciones fueron probadas y funcionan correctamente\n- Se entregó manual de mantenimiento al cliente\n- Garantías de materiales y mano de obra documentadas\n- Cliente satisfecho con el resultado final\n\nPendientes menores:\n- Retoques de pintura en áreas específicas (programados para la próxima semana)\n- Instalación de accesorios finales en baños (en proceso)\n\nRecomendaciones:\n- Mantenimiento preventivo cada 6 meses\n- Revisión de impermeabilización anual\n- Limpieza de sistemas de drenaje trimestral`);

  const [projectFinalized, setProjectFinalized] = useState(false);

  // Load plans from Supabase
  const loadPlans = async () => {
    if (!projectId) return;
    setLoadingPlans(true);
    try {
      const { data, error } = await getFreeDocuments(projectId, SECCION);
      if (!error) setAsBuiltPlans(data || []);
    } catch (err) {
      console.error('Error loading planos as built:', err);
    } finally {
      setLoadingPlans(false);
    }
  };

  useEffect(() => {
    loadPlans();
  }, [projectId]);

  const handleUploadAsBuilt = () => {
    fileInputRef?.current?.click();
  };

  const handleFileSelected = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    if (!projectId) {
      alert('No se pudo identificar el proyecto. Intente de nuevo.');
      return;
    }
    setUploadingPlan(true);
    try {
      const { data, error } = await uploadFreeDocument(file, projectId, SECCION, userId);
      if (error) {
        alert('Error al subir el plano: ' + (error?.message || 'Error desconocido'));
      } else {
        await loadPlans();
      }
    } catch (err) {
      alert('Error al subir el plano.');
      console.error(err);
    } finally {
      setUploadingPlan(false);
      if (fileInputRef?.current) fileInputRef.current.value = '';
    }
  };

  const handleViewPlan = async (plan) => {
    try {
      const { data: url, error } = await getDocumentUrl(plan?.rutaArchivo);
      if (error || !url) {
        alert('No se pudo obtener el enlace del plano.');
        return;
      }
      window.open(url, '_blank');
    } catch (err) {
      console.error('Error viewing plan:', err);
    }
  };

  const handleDownloadPlan = async (plan) => {
    try {
      const { data: blob, error } = await downloadDocument(plan?.rutaArchivo);
      if (error || !blob) {
        alert('No se pudo descargar el plano.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = plan?.nombreArchivo || 'plano_as_built';
      document.body?.appendChild(a);
      a?.click();
      document.body?.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading plan:', err);
    }
  };

  const handleDeletePlan = async (plan) => {
    if (!window.confirm(`¿Desea eliminar el plano "${plan?.nombreArchivo}"?`)) return;
    setDeletingId(plan?.id);
    try {
      const { error } = await deleteDocument(plan?.id);
      if (error) {
        alert('Error al eliminar el plano.');
      } else {
        await loadPlans();
      }
    } catch (err) {
      console.error('Error deleting plan:', err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveObservations = () => {
    console.log('Guardando observaciones finales:', finalObservations);
    alert('Observaciones finales guardadas exitosamente');
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr)?.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '-';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024)?.toFixed(1) + ' KB';
    return (bytes / (1024 * 1024))?.toFixed(1) + ' MB';
  };

  const getFileIcon = (fileName) => {
    const ext = fileName?.split('.')?.pop()?.toLowerCase();
    if (['dwg', 'dxf']?.includes(ext)) return 'Layers';
    if (['pdf']?.includes(ext)) return 'FileText';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp']?.includes(ext)) return 'Image';
    return 'File';
  };

  const handleFinalizeProject = () => {
    if (window.confirm('¿Está seguro de que desea finalizar este proyecto? Esta acción no se puede deshacer.')) {
      setProjectFinalized(true);
    }
  };

  const handleAddReport = () => setIsReportModalOpen(true);

  const handleReportSubmit = (e) => {
    e?.preventDefault();
    alert(`Reporte agregado exitosamente:\nTítulo: ${newReport?.title}\nDescripción: ${newReport?.description}`);
    setIsReportModalOpen(false);
    setNewReport({ title: '', description: '' });
  };

  return (
    <div className="space-y-6">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".dwg,.dxf,.pdf,.png,.jpg,.jpeg,.zip,.rar"
        onChange={handleFileSelected}
      />

      {projectFinalized && (
        <div className="bg-success bg-opacity-10 border border-success rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Icon name="CheckCircle" size={24} className="text-success flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-success mb-1">Proyecto Finalizado Exitosamente</p>
              <p className="text-sm text-foreground">El proyecto ha sido marcado como completado. Todos los documentos y registros han sido archivados.</p>
            </div>
          </div>
        </div>
      )}

      {/* Planos As Built */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Planos As Built (Como Construido)
          </h3>
          <Button
            variant="default"
            iconName="Upload"
            iconPosition="left"
            disabled={projectFinalized || uploadingPlan}
            onClick={handleUploadAsBuilt}
          >
            {uploadingPlan ? 'Subiendo...' : 'Subir Plano As Built'}
          </Button>
        </div>

        <div className="mb-6 p-4 bg-accent bg-opacity-10 border border-accent rounded-lg">
          <div className="flex items-start gap-3">
            <Icon name="Info" size={20} className="text-white flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-white mb-1">Documentación As Built</p>
              <p className="text-sm text-white">
                Los planos As Built documentan las condiciones finales de construcción, incluyendo cualquier modificación realizada durante la ejecución del proyecto. Formatos aceptados: DWG, DXF, PDF, imágenes, ZIP.
              </p>
            </div>
          </div>
        </div>

        {loadingPlans ? (
          <div className="flex items-center justify-center py-10 gap-3">
            <Icon name="Loader" size={20} className="text-primary animate-spin" />
            <span className="text-sm text-muted-foreground">Cargando planos...</span>
          </div>
        ) : asBuiltPlans?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-3 text-muted-foreground">
            <Icon name="Layers" size={40} className="opacity-30" />
            <p className="text-sm">No hay planos As Built cargados aún.</p>
            {/*!projectFinalized && (
              <Button variant="outline" iconName="Upload" iconPosition="left" onClick={handleUploadAsBuilt} disabled={uploadingPlan}>
                Subir primer plano
              </Button>
            )*/}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Nombre del Plano</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden lg:table-cell">Fecha de Carga</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden md:table-cell">Subido Por</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {asBuiltPlans?.map((plan) => (
                  <tr key={plan?.id} className="border-b border-border hover:bg-background transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Icon name={getFileIcon(plan?.nombreArchivo)} size={18} className="text-primary flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm text-foreground font-medium truncate">{plan?.nombreArchivo}</p>
                          <p className="text-xs text-muted-foreground md:hidden">{formatDate(plan?.fechaSubida)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground hidden lg:table-cell">
                      {formatDate(plan?.fechaSubida)}
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground hidden md:table-cell">
                      {plan?.usuario?.nombre || plan?.usuario?.email || '-'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          className="p-1 hover:bg-background rounded transition-colors"
                          title="Ver"
                          onClick={() => handleViewPlan(plan)}
                        >
                          <Icon name="Eye" size={18} className="text-primary" />
                        </button>
                        <button
                          className="p-1 hover:bg-background rounded transition-colors"
                          title="Descargar"
                          onClick={() => handleDownloadPlan(plan)}
                        >
                          <Icon name="Download" size={18} className="text-primary" />
                        </button>
                        {!projectFinalized && (
                          <button
                            className="p-1 hover:bg-background rounded transition-colors"
                            title="Eliminar"
                            onClick={() => handleDeletePlan(plan)}
                            disabled={deletingId === plan?.id}
                          >
                            {deletingId === plan?.id
                              ? <Icon name="Loader" size={18} className="text-destructive animate-spin" />
                              : <Icon name="Trash2" size={18} className="text-destructive" />
                            }
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Observaciones Finales */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground mb-4">
          Observaciones Finales
        </h3>
        <textarea
          className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed"
          rows="12"
          value={finalObservations}
          onChange={(e) => setFinalObservations(e?.target?.value)}
          disabled={projectFinalized}
          placeholder="Ingrese las observaciones finales del proyecto..."
        />
        {!projectFinalized && (
          <div className="flex justify-end mt-4">
            <Button variant="default" iconName="Save" iconPosition="left" onClick={handleSaveObservations}>
              Guardar Observaciones
            </Button>
          </div>
        )}
      </div>

      {/* Finalización del Proyecto */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground mb-4">
          Finalización del Proyecto
        </h3>

        <div className="space-y-4 mb-6">
          <div className="flex items-start gap-3 p-3 bg-success bg-opacity-5 rounded-lg border border-success border-opacity-20">
            <Icon name="CheckCircle" size={20} className="text-white flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-white">Planos As Built</p>
              <p className="text-xs text-[rgba(226,226,228,0.8)]">{asBuiltPlans?.length} plano(s) cargado(s)</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 bg-success bg-opacity-5 rounded-lg border border-success border-opacity-20">
            <Icon name="CheckCircle" size={20} className="text-white flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-white">Observaciones Documentadas</p>
              <p className="text-xs text-[rgba(226,226,228,0.8)]">Observaciones finales registradas</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 bg-success bg-opacity-5 rounded-lg border border-success border-opacity-20">
            <Icon name="CheckCircle" size={20} className="text-white flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-white">Documentación Completa</p>
              <p className="text-xs text-[rgba(226,226,228,0.8)]">Todos los documentos del proyecto archivados</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end mb-6">
          <Button variant="outline" iconName="Plus" iconPosition="left" onClick={handleAddReport} disabled={projectFinalized}>
            Agregar Reporte
          </Button>
        </div>

        {!projectFinalized && (
          <div className="p-4 bg-warning bg-opacity-10 border border-warning rounded-lg mb-6">
            <div className="flex items-start gap-3">
              <Icon name="AlertTriangle" size={20} className="text-white flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium mb-1 text-white">Advertencia: Acción Irreversible</p>
                <p className="text-sm text-[rgba(226,226,228,0.8)]">
                  Una vez finalizado el proyecto, no podrá realizar más modificaciones. Asegúrese de que toda la documentación esté completa antes de continuar.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            variant={projectFinalized ? 'outline' : 'default'}
            iconName={projectFinalized ? 'CheckCircle' : 'Flag'}
            iconPosition="left"
            onClick={handleFinalizeProject}
            disabled={projectFinalized}
          >
            {projectFinalized ? 'Proyecto Finalizado' : 'Finalizar Proyecto'}
          </Button>
        </div>
      </div>

      <Modal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Agregar Reporte de Cierre"
        onSubmit={handleReportSubmit}
        submitLabel="Agregar"
      >
        <div className="space-y-4">
          <Input
            label="Título del Reporte"
            type="text"
            value={newReport?.title}
            onChange={(e) => setNewReport({ ...newReport, title: e?.target?.value })}
            placeholder="Ej: Reporte Final de Entrega"
            required
          />
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Descripción</label>
            <textarea
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              rows="4"
              value={newReport?.description}
              onChange={(e) => setNewReport({ ...newReport, description: e?.target?.value })}
              placeholder="Describa el contenido del reporte..."
              required
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProjectClosureTab;