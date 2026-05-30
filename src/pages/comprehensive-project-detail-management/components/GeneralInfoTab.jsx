import React, { useState, useEffect, useCallback } from 'react';
import Icon from '../../../components/AppIcon';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';
import { projectService } from '../../../services/projectService';
import { changeHistoryService } from '../../../services/changeHistoryService';
import { useAuth } from '../../../contexts/AuthContext';

const TIPO_ACCION_CONFIG = {
  actualizacion: { label: 'Actualización', color: 'bg-blue-500', icon: 'Edit3' },
  creacion: { label: 'Creación', color: 'bg-green-500', icon: 'PlusCircle' },
  eliminacion: { label: 'Eliminación', color: 'bg-red-500', icon: 'Trash2' },
  cambio_estado: { label: 'Cambio de Estado', color: 'bg-yellow-500', icon: 'RefreshCw' },
};

const SECCION_LABELS = {
  General: 'Información General',
  Anteproyecto: 'Anteproyecto',
  Presupuesto: 'Presupuesto',
  Ejecucion: 'Ejecución',
  Supervision: 'Supervisión',
  Cierre: 'Cierre',
};

const CAMPO_LABELS = {
  nombre_proyecto: 'Nombre del Proyecto',
  direccion: 'Dirección',
  fecha_inicio: 'Fecha de Inicio',
  fecha_fin_estimado: 'Fecha de Fin Estimado',
  descripcion: 'Descripción',
  estado_avance: 'Estado de Avance',
  progreso: 'Progreso (%)',
};

const formatHistorialDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr)?.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const GeneralInfoTab = ({ projectData, onUpdate, projectId, onRefetch }) => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(projectData);
  const [isSaving, setIsSaving] = useState(false);
  console.log(projectData);
  // Historial state
  const [historialEntries, setHistorialEntries] = useState([]);
  const [historialLoading, setHistorialLoading] = useState(true);
  const [historialError, setHistorialError] = useState(null);
  const [filterSeccion, setFilterSeccion] = useState('all');

  const statusOptions = [
    { value: 'Planificación', label: 'Planificación' },
    { value: 'En Progreso', label: 'En Progreso' },
    { value: 'Pausado', label: 'Pausado' },
    { value: 'Completado', label: 'Completado' },
    { value: 'Cancelado', label: 'Cancelado' }
  ];

  const estadoAvanceOptions = [
    { value: 'En Progreso', label: 'En Progreso' },
    { value: 'Pausado', label: 'Pausado' },
    { value: 'Completado', label: 'Completado' },
    { value: 'Cancelado', label: 'Cancelado' }
  ];

  const getAvanceColor = (avance) => {
    const avanceMap = {
      'En Progreso': 'bg-blue-500 text-white',
      'Pausado': 'bg-yellow-500 text-white',
      'Completado': 'bg-green-600 text-white',
      'Cancelado': 'bg-red-500 text-white'
    };
    return avanceMap?.[avance] || 'bg-muted text-muted-foreground';
  };

  const fetchHistory = useCallback(async () => {
    if (!projectId) return;
    setHistorialLoading(true);
    setHistorialError(null);
    try {
      const data = await changeHistoryService?.getByProjectId(projectId);
      setHistorialEntries(data);
    } catch (err) {
      setHistorialError('Error al cargar el historial de cambios');
    } finally {
      setHistorialLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
  console.log("Location actual:", formData?.location);
}, [formData?.location]);

  const secciones = ['all', ...new Set(historialEntries.map((e) => e?.seccion).filter(Boolean))];

  const filteredHistorial = filterSeccion === 'all'
    ? historialEntries
    : historialEntries?.filter((e) => e?.seccion === filterSeccion);

  const getAccionConfig = (tipo) =>
    TIPO_ACCION_CONFIG?.[tipo] || { label: tipo, color: 'bg-muted', icon: 'Activity' };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    setFormData(projectData);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!projectId) {
      alert('Error: No se puede guardar sin un ID de proyecto');
      return;
    }

    try {
      setIsSaving(true);
      
      const updates = {
        nombre_proyecto: formData?.name,
        direccion: formData?.location,
        fecha_inicio: formData?.startDate || null,
        fecha_fin_estimado: formData?.endDate || null,
        descripcion: formData?.description,
        estado_avance: formData?.estadoAvance,
      };

      const result = await projectService?.updateProject(projectId, updates);

      if (result?.error) {
        alert('Error al guardar los cambios');
        setIsSaving(false);
        return;
      }

      const fieldMap = [
        { campo: 'nombre_proyecto', label: 'nombre_proyecto', anterior: projectData?.name, nuevo: formData?.name },
        { campo: 'direccion', label: 'direccion', anterior: projectData?.location, nuevo: formData?.location },
        { campo: 'fecha_inicio', label: 'fecha_inicio', anterior: projectData?.startDate, nuevo: formData?.startDate },
        { campo: 'fecha_fin_estimado', label: 'fecha_fin_estimado', anterior: projectData?.endDate, nuevo: formData?.endDate },
        { campo: 'descripcion', label: 'descripcion', anterior: projectData?.description, nuevo: formData?.description },
        { campo: 'estado_avance', label: 'estado_avance', anterior: projectData?.estadoAvance, nuevo: formData?.estadoAvance },
      ];

      const changedEntries = fieldMap?.filter((f) => String(f?.anterior ?? '') !== String(f?.nuevo ?? ''))?.map((f) => ({
          proyectoId: projectId,
          usuarioId: user?.id || null,
          seccion: 'General',
          campoModificado: f?.label,
          valorAnterior: f?.anterior ?? null,
          valorNuevo: f?.nuevo ?? null,
          tipoAccion: 'actualizacion',
        }));

      if (changedEntries?.length > 0) {
        await changeHistoryService?.logChanges(changedEntries);
      }
      
      onUpdate(formData);
      setIsEditing(false);
      alert('Cambios guardados exitosamente');
      
      if (onRefetch) {
        await onRefetch();
      }

      // Refresh historial after save
      await fetchHistory();
    } catch (error) {
      console.error('Error al guardar cambios:', error);
      alert('Error al guardar los cambios');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Información General del Proyecto
          </h3>
          {!isEditing ? (
            <Button variant="outline" iconName="Edit" iconPosition="left" onClick={handleEdit}>
              Editar
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleCancel}>
                Cancelar
              </Button>
              <Button 
                variant="default" 
                iconName="Save" 
                iconPosition="left" 
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? 'Guardando...' : 'Guardar'}
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <div>
            <Input
              label="Nombre del Proyecto"
              type="text"
              value={formData?.name}
              onChange={(e) => handleChange('name', e?.target?.value)}
              disabled={!isEditing}
            />
          </div>

          <div>
            <Input
              label="Cliente"
              type="text"
              value={formData?.client}
              onChange={(e) => handleChange('client', e?.target?.value)}
              disabled
            />
          </div>

          <div>
            <Input
              label="Ubicación"
              type="text"
              value={formData?.location}
              onChange={(e) => handleChange('location', e?.target?.value)}
              disabled
            />
          </div>

          <div>
            <Input
              label="Estado"
              type="text"
              placeholder="Ej: Nuevo León"
              value={formData?.estadoUbicacion || ''}
              onChange={(e) => handleChange('estadoUbicacion', e?.target?.value)}
              disabled
            />
          </div>

          <div>
            <Input
              label="Responsable"
              type="text"
              value={formData?.responsible}
              onChange={(e) => handleChange('responsible', e?.target?.value)}
              disabled
            />
          </div>

          <div>
            <Input
              label="Fecha de Inicio"
              type="date"
              value={formData?.startDate}
              onChange={(e) => handleChange('startDate', e?.target?.value)}
              disabled={!isEditing}
            />
          </div>

          <div>
            <Input
              label="Fecha de Finalización Estimada"
              type="date"
              value={formData?.endDate}
              onChange={(e) => handleChange('endDate', e?.target?.value)}
              disabled={!isEditing}
            />
          </div>

          <div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Estado de Avance
              </label>
              {isEditing ? (
                <select
                  value={formData?.estadoAvance || 'En Progreso'}
                  onChange={(e) => handleChange('estadoAvance', e?.target?.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {estadoAvanceOptions?.map((opt) => (
                    <option key={opt?.value} value={opt?.value}>{opt?.label}</option>
                  ))}
                </select>
              ) : (
                <span className={`inline-flex items-center px-3 py-1 rounded-md text-sm font-medium ${getAvanceColor(formData?.estadoAvance)}`}>
                  {formData?.estadoAvance || 'En Progreso'}
                </span>
              )}
            </div>
          </div>

          <div>
            <Input
              label="Progreso (%)"
              type="number"
              min="0"
              max="100"
              value={formData?.progress}
              onChange={(e) => handleChange('progress', e?.target?.value)}
              disabled
            />
          </div>

          <div>
            <Input
              label="Área del Terreno (m²)"
              type="number"
              value={formData?.areaM2 || formData?.areaTerrenoM2 || ''}
              disabled
            />
          </div>

          <div>
            <Input
              label="Área de Construcción (m²)"
              type="number"
              value={formData?.areaConstruccionM2 || ''}
              disabled
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-foreground mb-2">
              Descripción
            </label>
            <textarea
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed"
              rows="4"
              value={formData?.description}
              onChange={(e) => handleChange('description', e?.target?.value)}
              disabled={!isEditing}
            />
          </div>
        </div>
      </div>
      {/* Historial de Cambios */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Icon name="History" size={22} className="text-primary" />
            <div>
              <h3 className="text-lg font-heading font-semibold text-foreground">
                Historial de Cambios
              </h3>
              <p className="text-sm text-muted-foreground">
                {filteredHistorial?.length} {filteredHistorial?.length === 1 ? 'registro' : 'registros'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground whitespace-nowrap">Sección:</label>
            <select
              value={filterSeccion}
              onChange={(e) => setFilterSeccion(e?.target?.value)}
              className="text-sm bg-background border border-input rounded-md px-3 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">Todas</option>
              {secciones?.filter((s) => s !== 'all')?.map((s) => (
                <option key={s} value={s}>
                  {SECCION_LABELS?.[s] || s}
                </option>
              ))}
            </select>

            <button
              onClick={fetchHistory}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Actualizar"
            >
              <Icon name="RefreshCw" size={16} />
            </button>
          </div>
        </div>

        {historialLoading ? (
          <div className="flex items-center justify-center py-12">
            <Icon name="Loader2" className="w-7 h-7 animate-spin text-primary mr-3" />
            <span className="text-muted-foreground">Cargando historial...</span>
          </div>
        ) : historialError ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Icon name="AlertCircle" className="w-10 h-10 text-destructive mb-3" />
            <p className="text-destructive font-medium">{historialError}</p>
            <button
              onClick={fetchHistory}
              className="mt-4 px-4 py-2 text-sm bg-primary text-white rounded-md hover:bg-primary/90"
            >
              Reintentar
            </button>
          </div>
        ) : filteredHistorial?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Icon name="ClipboardList" className="w-12 h-12 text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground font-medium">Sin registros de cambios</p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              Los cambios guardados en el proyecto aparecerán aquí
            </p>
          </div>
        ) : (
          <div className="relative">
            <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />
            <div className="space-y-4">
              {filteredHistorial?.map((entry, idx) => {
                const accion = getAccionConfig(entry?.tipoAccion);
                return (
                  <div key={entry?.id || idx} className="relative flex gap-4">
                    <div className={`relative z-10 flex-shrink-0 w-10 h-10 rounded-full ${accion?.color} flex items-center justify-center shadow-sm`}>
                      <Icon name={accion?.icon} size={16} className="text-white" />
                    </div>
                    <div className="flex-1 bg-background rounded-lg border border-border p-4 mb-1">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-2">
                        <div>
                          <span className="text-sm font-semibold text-foreground">
                            {CAMPO_LABELS?.[entry?.campoModificado] || entry?.campoModificado}
                          </span>
                          <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                            {SECCION_LABELS?.[entry?.seccion] || entry?.seccion}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatHistorialDate(entry?.fecha)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        {entry?.valorAnterior != null && (
                          <>
                            <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 line-through text-xs">
                              {entry?.valorAnterior || '(vacío)'}
                            </span>
                            <Icon name="ArrowRight" size={14} className="text-muted-foreground" />
                          </>
                        )}
                        {entry?.valorNuevo != null && (
                          <span className="px-2 py-0.5 rounded bg-green-50 text-green-700 border border-green-200 text-xs">
                            {entry?.valorNuevo || '(vacío)'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-2">
                        <Icon name="User" size={13} className="text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {entry?.usuario?.nombre || 'Usuario desconocido'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GeneralInfoTab;