import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Icon from '../AppIcon';

const QuickActionToolbar = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const toolbarRef = useRef(null);

  const getContextualActions = () => {
    const pathname = location?.pathname;

    if (pathname === '/project-management-dashboard') {
      return [
        {
          label: 'Nuevo Proyecto',
          icon: 'FolderPlus',
          action: () => navigate('/project-creation-and-setup'),
          color: 'bg-accent text-accent-foreground'
        },
        {
          label: 'Ver Reportes',
          icon: 'BarChart3',
          action: () => navigate('/reportes'),
          color: 'bg-primary text-primary-foreground'
        },
        {
          label: 'Exportar Datos',
          icon: 'Download',
          action: () => console.log('Exportar datos'),
          color: 'bg-secondary text-secondary-foreground'
        }
      ];
    }

    if (pathname === '/comprehensive-project-detail-management') {
      return [
        {
          label: 'Agregar Tarea',
          icon: 'Plus',
          action: () => console.log('Agregar tarea'),
          color: 'bg-success text-success-foreground'
        },
        {
          label: 'Subir Archivo',
          icon: 'Upload',
          action: () => console.log('Subir archivo'),
          color: 'bg-accent text-accent-foreground'
        },
        {
          label: 'Compartir Proyecto',
          icon: 'Share2',
          action: () => console.log('Compartir proyecto'),
          color: 'bg-primary text-primary-foreground'
        },
        {
          label: 'Generar Reporte',
          icon: 'FileText',
          action: () => console.log('Generar reporte'),
          color: 'bg-secondary text-secondary-foreground'
        }
      ];
    }

    if (pathname === '/project-creation-and-setup') {
      return [
        {
          label: 'Guardar Borrador',
          icon: 'Save',
          action: () => console.log('Guardar borrador'),
          color: 'bg-warning text-warning-foreground'
        },
        {
          label: 'Plantillas',
          icon: 'FileStack',
          action: () => console.log('Ver plantillas'),
          color: 'bg-primary text-primary-foreground'
        }
      ];
    }

    return [
      {
        label: 'Nuevo Proyecto',
        icon: 'FolderPlus',
        action: () => navigate('/project-creation-and-setup'),
        color: 'bg-accent text-accent-foreground'
      }
    ];
  };

  const actions = getContextualActions();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (toolbarRef?.current && !toolbarRef?.current?.contains(event?.target)) {
        setIsExpanded(false);
      }
    };

    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isExpanded]);

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  const handleActionClick = (action) => {
    action();
    setIsExpanded(false);
  };

  return (
    <div ref={toolbarRef} className="fixed bottom-6 right-6 z-[1100]">
      {isExpanded && (
        <div className="absolute bottom-20 right-0 flex flex-col gap-3 mb-2">
          {actions?.map((action, index) => (
            <button
              key={index}
              onClick={() => handleActionClick(action?.action)}
              className={`
                flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl
                ${action?.color}
                hover:shadow-2xl hover:scale-105 transition-all duration-250
                whitespace-nowrap
              `}
              title={action?.label}
            >
              <Icon name={action?.icon} size={20} />
              <span className="font-medium text-sm">{action?.label}</span>
            </button>
          ))}
        </div>
      )}
      {/*
      <button
        onClick={handleToggle}
        className="quick-action-fab"
        aria-label={isExpanded ? 'Cerrar acciones rápidas' : 'Abrir acciones rápidas'}
      >
        <Icon 
          name={isExpanded ? 'X' : 'Zap'} 
          size={24} 
          className="transition-transform duration-250"
        />
      </button>
      */}
    </div>
  );
};

export default QuickActionToolbar;