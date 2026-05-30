import React from 'react';
import Icon from '../AppIcon';

const ProjectContextHeader = ({ 
  projectName = 'Proyecto Sin Nombre',
  status = 'En Progreso',
  progress = 0,
  responsiblePerson = 'Sin Asignar',
  startDate = null,
  endDate = null
}) => {
  const getStatusColor = (status) => {
    const statusMap = {
      'En Progreso': 'bg-warning text-warning-foreground',
      'Completado': 'bg-success text-success-foreground',
      'Pausado': 'bg-muted text-muted-foreground',
      'Cancelado': 'bg-error text-error-foreground',
      'Planificación': 'bg-accent text-accent-foreground'
    };
    return statusMap?.[status] || 'bg-muted text-muted-foreground';
  };
  
  const getAvanceColor = (avance) => {
    const avanceMap = {
      'En Progreso': 'bg-blue-500 text-white',
      'Pausado': 'bg-yellow-500 text-white',
      'Completado': 'bg-green-600 text-white',
      'Cancelado': 'bg-red-500 text-white'
    };
    return avanceMap?.[avance] || 'bg-muted text-muted-foreground';
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date)?.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="project-context-header">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-xl lg:text-2xl font-heading font-semibold text-foreground truncate">
              {projectName}
            </h2>
            <span className={`inline-flex items-center px-3 py-1 rounded-md text-sm font-medium ${getAvanceColor(status)}`}>
              {status}
            </span>
          </div>
          
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Icon name="User" size={16} />
              <span className="hidden sm:inline">Responsable:</span>
              <span className="font-medium text-foreground">{responsiblePerson}</span>
            </div>
            
            {startDate && (
              <div className="flex items-center gap-2">
                <Icon name="Calendar" size={16} />
                <span className="hidden sm:inline">Inicio:</span>
                <span className="font-medium text-foreground">{formatDate(startDate)}</span>
              </div>
            )}
            
            {endDate && (
              <div className="flex items-center gap-2">
                <Icon name="CalendarCheck" size={16} />
                <span className="hidden sm:inline">Fin:</span>
                <span className="font-medium text-foreground">{formatDate(endDate)}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end min-w-[120px]">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm text-muted-foreground">Progreso</span>
              <span className="text-lg font-heading font-semibold text-foreground data-text">
                {progress}%
              </span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-250"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectContextHeader;