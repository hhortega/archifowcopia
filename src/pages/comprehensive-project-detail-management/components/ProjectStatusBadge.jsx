import React from 'react';

const ProjectStatusBadge = ({ status }) => {
  const getStatusConfig = (status) => {
    const statusMap = {
      'En Progreso': {
        bg: 'bg-warning',
        text: 'text-warning-foreground',
        label: 'En Progreso'
      },
      'Completado': {
        bg: 'bg-success',
        text: 'text-success-foreground',
        label: 'Completado'
      },
      'Pausado': {
        bg: 'bg-muted',
        text: 'text-muted-foreground',
        label: 'Pausado'
      },
      'Cancelado': {
        bg: 'bg-error',
        text: 'text-error-foreground',
        label: 'Cancelado'
      },
      'Planificación': {
        bg: 'bg-accent',
        text: 'text-accent-foreground',
        label: 'Planificación'
      }
    };
    return statusMap?.[status] || statusMap?.['En Progreso'];
  };

  const config = getStatusConfig(status);

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-md text-sm font-medium ${config?.bg} ${config?.text}`}>
      {config?.label}
    </span>
  );
};

export default ProjectStatusBadge;