import React from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const DraftProjectsSection = ({ drafts = [], loading = false, onDelete, onRefresh }) => {
  const navigate = useNavigate();

  const handleContinue = (draft) => {
    navigate(`/project-creation-and-setup?draftId=${draft?.id}`);
  };

  const handleDelete = async (draft) => {
    if (window.confirm(`¿Está seguro de que desea eliminar el borrador "${draft?.nombre_proyecto || 'Sin nombre'}"? Esta acción no se puede deshacer.`)) {
      onDelete?.(draft?.id);
    }
  };

  const getStepLabel = (paso) => {
    const labels = [
      'Información del Cliente',
      'Especificaciones',
      'Asignación de Equipo',
      'Presupuesto',
      'Revisión'
    ];
    return labels?.[paso] || `Paso ${paso + 1}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr)?.toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return '—';
    }
  };

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Icon name="FileEdit" size={20} className="text-warning" />
          <h2 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Proyectos en Borrador
          </h2>
          {!loading && (
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-warning/15 text-warning text-xs font-semibold">
              {drafts?.length}
            </span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          iconName="RefreshCw"
          iconPosition="left"
          onClick={onRefresh}
        >
          Actualizar
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 bg-card rounded-lg border border-border">
          <Icon name="Loader2" size={24} className="text-muted-foreground animate-spin mr-2" />
          <span className="text-muted-foreground text-sm">Cargando borradores...</span>
        </div>
      ) : drafts?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 bg-card rounded-lg border border-dashed border-border">
          <Icon name="FileX" size={40} className="text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-sm font-medium">No hay proyectos en borrador</p>
          <p className="text-muted-foreground text-xs mt-1">Los borradores aparecerán aquí cuando inicies la creación de un proyecto</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {drafts?.map((draft) => (
            <div
              key={draft?.id}
              className="bg-card border border-border rounded-lg p-4 hover:border-warning/40 hover:shadow-sm transition-all duration-200"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground truncate">
                    {draft?.nombre_proyecto || <span className="text-muted-foreground italic">Sin nombre</span>}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {draft?.cliente?.company_name || draft?.company_name || 'Cliente no definido'}
                  </p>
                </div>
                <span className="ml-2 flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning/10 text-warning text-xs font-medium">
                  <Icon name="Clock" size={10} />
                  Borrador
                </span>
              </div>

              {/* Progress */}
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-muted-foreground">Progreso</span>
                  <span className="text-xs font-medium text-foreground">
                    Paso {(draft?.paso_actual || 0) + 1} de 5
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5">
                  <div
                    className="bg-warning h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${(((draft?.paso_actual || 0) + 1) / 5) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {getStepLabel(draft?.paso_actual || 0)}
                </p>
              </div>

              {/* Meta info */}
              <div className="space-y-1 mb-4">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Icon name="User" size={11} />
                  <span className="truncate">
                    Creado por: <span className="text-foreground">{draft?.creado_por_usuario?.nombre || '—'}</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Icon name="UserCheck" size={11} />
                  <span className="truncate">
                    Último: <span className="text-foreground">{draft?.ultimo_usuario_info?.nombre || '—'}</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Icon name="Calendar" size={11} />
                  <span>Actualizado: <span className="text-foreground">{formatDate(draft?.updated_at)}</span></span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  variant="default"
                  size="sm"
                  iconName="Play"
                  iconPosition="left"
                  className="flex-1"
                  onClick={() => handleContinue(draft)}
                >
                  Continuar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  iconName="Trash2"
                  iconPosition="left"
                  className="text-destructive hover:text-white hover:border-destructive/40"
                  onClick={() => handleDelete(draft)}
                >
                  Eliminar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DraftProjectsSection;
