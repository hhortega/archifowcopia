import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const ProjectSelectionList = ({ projects, loading, error, onNewSubproyecto, subproyectoCounts }) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'nombreProyecto', direction: 'asc' });

  const handleNewProject = () => {
    navigate('/project-creation-and-setup');
  };


  const getStatusColor = (status) => {
    const statusMap = {
      'En Progreso': 'bg-warning text-white',
      'Completado': 'bg-success text-white',
      'Pausado': 'bg-muted text-white',
      'Cancelado': 'bg-error text-white',
      'Planificación': 'bg-accent text-white'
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

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig?.key === key && sortConfig?.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredAndSortedProjects = useMemo(() => {
    let filtered = projects || [];

    // Filter by search term
    if (searchTerm) {
      filtered = filtered?.filter(project => 
        project?.nombreProyecto?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
        project?.cliente?.companyName?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
        project?.estado?.toLowerCase()?.includes(searchTerm?.toLowerCase())
      );
    }

    // Sort
    if (sortConfig?.key) {
      filtered = [...filtered]?.sort((a, b) => {
        let aValue = a?.[sortConfig?.key];
        let bValue = b?.[sortConfig?.key];

        // Handle nested properties
        if (sortConfig?.key === 'cliente') {
          aValue = a?.cliente?.companyName || '';
          bValue = b?.cliente?.companyName || '';
        }

        if (aValue < bValue) return sortConfig?.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig?.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  }, [projects, searchTerm, sortConfig]);

  const handleProjectClick = (projectId) => {
    navigate(`/comprehensive-project-detail-management/${projectId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Icon name="Loader2" className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Cargando proyectos...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Icon name="AlertCircle" className="w-12 h-12 text-error mx-auto mb-4" />
          <p className="text-error font-semibold mb-2">Error al cargar proyectos</p>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!projects || projects?.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Icon name="FolderOpen" className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground font-semibold mb-2">No hay proyectos disponibles</p>
          <p className="text-muted-foreground text-sm">Crea un nuevo proyecto para comenzar</p>
        </div>
      </div>
    );
  }

  return (
    <div className=" bg-background space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Seleccionar Proyecto</h2>
          <p className="text-muted-foreground mt-1">Selecciona un proyecto para ver sus detalles</p>
        </div>
        <div className="text-sm text-muted-foreground">
          {filteredAndSortedProjects?.length} {filteredAndSortedProjects?.length === 1 ? 'proyecto' : 'proyectos'}
        </div>
        <div className="flex items-center gap-3">
          {onNewSubproyecto && (
            <Button
              variant="outline"
              size="lg"
              iconName="GitBranch"
              iconPosition="left"
              onClick={onNewSubproyecto}
            >
              Nuevo Subproyecto
            </Button>
          )}
          <Button
            variant="default"
            size="lg"
            iconName="Plus"
            iconPosition="left"
            onClick={handleNewProject}
          >
            Nuevo Proyecto
          </Button>
        </div>
      </div>
      {/* Search Bar */}
      <div className="relative">
        <Icon name="Search" className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Buscar por nombre, cliente o estado..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e?.target?.value)}
          className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
        />
      </div>
      {/* Projects Table */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto overflow-y-auto max-h-[360px]">
          <table className="w-full">
            <thead className="bg-muted sticky top-0 z-10">
              <tr>
                <th 
                  className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80"
                  onClick={() => handleSort('nombreProyecto')}
                >
                  <div className="flex items-center gap-2">
                    Proyecto
                    {sortConfig?.key === 'nombreProyecto' && (
                      <Icon name={sortConfig?.direction === 'asc' ? 'ChevronUp' : 'ChevronDown'} className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th 
                  className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80"
                  onClick={() => handleSort('cliente')}
                >
                  <div className="flex items-center gap-2">
                    Cliente
                    {sortConfig?.key === 'cliente' && (
                      <Icon name={sortConfig?.direction === 'asc' ? 'ChevronUp' : 'ChevronDown'} className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                  Ubicación
                </th>
                <th 
                  className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80"
                  onClick={() => handleSort('estado')}
                >
                  <div className="flex items-center gap-2">
                    Estatus
                    {sortConfig?.key === 'estado' && (
                      <Icon name={sortConfig?.direction === 'asc' ? 'ChevronUp' : 'ChevronDown'} className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                  Progreso
                </th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-foreground">
                  Subproyectos
                </th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-foreground">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredAndSortedProjects?.map((project) => (
                <tr 
                  key={project?.id} 
                  className="hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => handleProjectClick(project?.id)}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Icon name="Building2" className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{project?.nombreProyecto}</p>
                        <p className="text-sm text-muted-foreground">{project?.tipoProyecto?.nombreTipo || 'Sin tipo'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-foreground">{project?.cliente?.companyName || 'Sin cliente'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-foreground text-sm">
                      {project?.ciudad && project?.estado ? `${project?.ciudad}, ${project?.estado}` : 'Sin ubicación'}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getAvanceColor(project?.estadoAvance)}`}>
                      {project?.estadoAvance || 'Sin estado'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                        <div 
                          className="h-full bg-primary transition-all duration-300"
                          style={{ width: `${project?.progreso || 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-foreground min-w-[3rem] text-right">
                        {project?.progreso || 0}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary min-w-[2rem]">
                      <Icon name="GitBranch" className="w-3 h-3" />
                      {subproyectoCounts?.[project?.id] ?? 0}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e?.stopPropagation();
                        handleProjectClick(project?.id);
                      }}
                      className="text-primary hover:text-white"
                    >
                      <Icon name="Eye" className="w-4 h-4 mr-2" />
                      Ver Detalles
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ProjectSelectionList;