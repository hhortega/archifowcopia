import React, { useState, useEffect, useCallback } from 'react';
import Icon from '../../../components/AppIcon';
import { changeHistoryService } from '../../../services/changeHistoryService';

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

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr)?.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ChangeHistoryTab = ({ projectId }) => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterSeccion, setFilterSeccion] = useState('all');

  const fetchHistory = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await changeHistoryService?.getByProjectId(projectId);
      setEntries(data);
    } catch (err) {
      setError('Error al cargar el historial de cambios');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const secciones = ['all', ...new Set(entries.map((e) => e?.seccion).filter(Boolean))];

  const filtered = filterSeccion === 'all'
    ? entries
    : entries?.filter((e) => e?.seccion === filterSeccion);

  const getAccionConfig = (tipo) =>
    TIPO_ACCION_CONFIG?.[tipo] || { label: tipo, color: 'bg-muted', icon: 'Activity' };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Icon name="Loader2" className="w-8 h-8 animate-spin text-primary mr-3" />
        <span className="text-muted-foreground">Cargando historial...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Icon name="AlertCircle" className="w-10 h-10 text-destructive mb-3" />
        <p className="text-destructive font-medium">{error}</p>
        <button
          onClick={fetchHistory}
          className="mt-4 px-4 py-2 text-sm bg-primary text-white rounded-md hover:bg-primary/90"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Icon name="History" size={22} className="text-primary" />
            <div>
              <h3 className="text-lg font-heading font-semibold text-foreground">
                Historial de Cambios
              </h3>
              <p className="text-sm text-muted-foreground">
                {filtered?.length} {filtered?.length === 1 ? 'registro' : 'registros'}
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

        {/* Timeline */}
        {filtered?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Icon name="ClipboardList" className="w-12 h-12 text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground font-medium">Sin registros de cambios</p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              Los cambios guardados en el proyecto aparecerán aquí
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />

            <div className="space-y-4">
              {filtered?.map((entry, idx) => {
                const accion = getAccionConfig(entry?.tipoAccion);
                return (
                  <div key={entry?.id || idx} className="relative flex gap-4">
                    {/* Dot */}
                    <div className={`relative z-10 flex-shrink-0 w-10 h-10 rounded-full ${accion?.color} flex items-center justify-center shadow-sm`}>
                      <Icon name={accion?.icon} size={16} className="text-white" />
                    </div>
                    {/* Card */}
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
                          {formatDate(entry?.fecha)}
                        </span>
                      </div>

                      {/* Change values */}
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

                      {/* User */}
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

export default ChangeHistoryTab;
