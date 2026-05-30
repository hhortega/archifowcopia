import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../AppIcon';
import Button from './Button';


const NavigationBreadcrumb = ({ customItems = null }) => {
  const location = useLocation();

  const routeLabels = {
    '/project-management-dashboard': 'Dashboard',
    '/project-creation-and-setup': 'Nuevo Proyecto',
    '/comprehensive-project-detail-management': 'Gestión de Proyectos',
    '/reportes': 'Reportes',
    '/administracion': 'Administración'
  };

  const generateBreadcrumbs = () => {
    if (customItems) {
      return customItems;
    }

    const pathSegments = location?.pathname?.split('/')?.filter(Boolean);
    const breadcrumbs = [{ label: 'Inicio', path: '/' }];

    let currentPath = '';
    pathSegments?.forEach((segment) => {
      currentPath += `/${segment}`;
      const label = routeLabels?.[currentPath] || segment?.split('-')?.map(word => word?.charAt(0)?.toUpperCase() + word?.slice(1))?.join(' ');
      
      breadcrumbs?.push({
        label,
        path: currentPath
      });
    });

    return breadcrumbs;
  };

  const breadcrumbs = generateBreadcrumbs();

  if (breadcrumbs?.length <= 1) {
    return null;
  }

  return (
    <nav className="breadcrumb py-3" aria-label="Breadcrumb">
      <ol className="flex items-center flex-wrap gap-2">
        {breadcrumbs?.map((crumb, index) => {
          const isLast = index === breadcrumbs?.length - 1;
          const isFirst = index === 0;

          return (
            <li key={crumb?.path} className="flex items-center gap-2">
              {!isFirst && (
                <Icon 
                  name="ChevronRight" 
                  size={14} 
                  className="breadcrumb-separator" 
                />
              )}
              {isLast ? (
                <span className="text-foreground font-medium">
                  {crumb?.label}
                </span>
              ) : (
                <Link
                  to={crumb?.path}
                  className="breadcrumb-item"
                >
                  {crumb?.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      {/*
      <Button
        variant="default"
        size="lg"
        iconName="Plus"
        iconPosition="left"
        onClick={handleNewProject}
      >
        Nuevo Proyecto
      </Button>
      */}
    </nav>
  );
};

export default NavigationBreadcrumb;