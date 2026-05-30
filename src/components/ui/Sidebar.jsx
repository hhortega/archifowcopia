import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../AppIcon';

const Sidebar = ({ isCollapsed = false, onToggleCollapse }) => {
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const navigationItems = [
    {
      label: 'Dashboard',
      path: '/project-management-dashboard',
      icon: 'LayoutDashboard',
      tooltip: 'Vista general de proyectos'
    },
    /*
    {
      label: 'Nuevo Proyecto',
      path: '/project-creation-and-setup',
      icon: 'FolderPlus',
      tooltip: 'Crear nuevo proyecto'
    },
    */
    {
      label: 'Oportunidades',
      path: '/oportunidades',
      icon: 'Briefcase',
      tooltip: 'Gestionar oportunidades de negocio'
    },
    {
      label: 'Gestión de Proyectos',
      path: '/comprehensive-project-detail-management',
      icon: 'FolderKanban',
      tooltip: 'Administrar proyectos existentes'
    },

    {
      label: 'Reportes',
      path: '/reportes',
      icon: 'BarChart3',
      tooltip: 'Análisis y reportes'
    },
    {
      label: 'Gestión de Catálogos',
      path: '/gestion-catalogos',
      icon: 'BookOpen',
      tooltip: 'Administrar catálogos de proveedores y clientes'
    },
    /*
    {
      label: 'Administración',
      path: '/administracion',
      icon: 'Settings',
      tooltip: 'Configuración del sistema'
    }*/
  ];

  const isActive = (path) => location?.pathname === path;

  const handleMobileToggle = () => {
    setIsMobileOpen(!isMobileOpen);
  };

  const handleNavClick = () => {
    if (window.innerWidth < 1024) {
      setIsMobileOpen(false);
    }
  };

  return (
    <>
      <button
        onClick={handleMobileToggle}
        className="fixed top-4 left-4 z-[1500] lg:hidden flex items-center justify-center w-12 h-12 bg-card text-foreground rounded-lg shadow-md hover:shadow-lg transition-all duration-250"
        aria-label="Toggle navigation menu"
      >
        <Icon name={isMobileOpen ? 'X' : 'Menu'} size={24} />
      </button>
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-background z-[1400] lg:hidden"
          onClick={handleMobileToggle}
        />
      )}
      <aside
        className={`
          fixed lg:fixed top-0 left-0 h-full bg-card border-r border-border z-[1500] lg:z-[1000]
          transition-all duration-250 ease-out
          ${isCollapsed ? 'w-20' : 'w-60'}
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        
        <div className={`flex flex-col h-full p-4 ${isCollapsed ? 'sidebar-collapsed' : ''}`}>
          <div className={`flex items-center ${isCollapsed ? 'justify-center py-3 mb-4' : 'justify-start py-4 mb-4 px-1'} border-b border-border`}>
            {isCollapsed ? (
              <img
                src="/assets/images/LOGO_SOE_ARQUITECTURA_2026.jpg-1779820830706.jpeg"
                alt="SOE Arquitectura"
                className="w-9 h-9 object-contain rounded"
              />
            ) : (
              <img
                src="/assets/images/LOGO_SOE_ARQUITECTURA_2026.jpg-1779820830706.jpeg"
                alt="SOE Arquitectura"
                className="h-14 w-auto max-w-[160px] object-contain"
              />
            )}
          </div>

          


          <nav className="flex-1 space-y-2 overflow-y-auto">
            {navigationItems?.map((item) => (
              <Link
                key={item?.path}
                to={item?.path}
                onClick={handleNavClick}
                className={`nav-item ${isActive(item?.path) ? 'active' : ''}`}
                title={isCollapsed ? item?.tooltip : ''}
              >
                <Icon name={item?.icon} size={20} />
                {!isCollapsed && (
                  <span className="font-medium">{item?.label}</span>
                )}
              </Link>
            ))}
          </nav>

          {!isCollapsed && (
            <div className="pt-4 border-t border-border">
              <div className="text-xs caption text-muted-foreground px-4">
                <p>© 2026 InfoPortal</p>
                <p className="mt-1">Versión 2.1.0</p>
              </div>
            </div>
          )}
        </div>

        {!isMobileOpen && (
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex absolute -right-3 top-20 items-center justify-center w-6 h-6 bg-card border border-border rounded-full shadow-md hover:shadow-lg transition-all duration-250"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon 
              name={isCollapsed ? 'ChevronRight' : 'ChevronLeft'} 
              size={16} 
            />
          </button>
        )}
      </aside>
    </>
  );
};

export default Sidebar;