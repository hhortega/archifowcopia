import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/ui/Sidebar';
import MainHeader from '../../components/ui/MainHeader';
import NavigationBreadcrumb from '../../components/ui/NavigationBreadcrumb';
import QuickActionToolbar from '../../components/ui/QuickActionToolbar';
import KPICard from './components/KPICard';
import ProjectTable from './components/ProjectTable';
import FilterToolbar from './components/FilterToolbar';
import ActivityFeed from './components/ActivityFeed';
import UpcomingDeadlines from './components/UpcomingDeadlines';
import DraftProjectsSection from './components/DraftProjectsSection';
import SubproyectosTable from './components/SubproyectosTable';
import Button from '../../components/ui/Button';
import { projectService } from '../../services/projectService';
import { draftProjectService } from '../../services/draftProjectService';


const ProjectManagementDashboard = () => {
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [savedFilters, setSavedFilters] = useState([]);
  const [activeFilters, setActiveFilters] = useState({});
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [draftsLoading, setDraftsLoading] = useState(true);
  const [subproyectos, setSubproyectos] = useState([]);
  const [subproyectosLoading, setSubproyectosLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
    fetchDrafts();
  }, []);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await projectService?.getAllProjects();
      const allProjects = data || [];
      setProjects(allProjects);
      // Separate subprojects (rows where subproyecto field is not null)
      const subs = allProjects?.filter(p => p?.subproyecto !== null && p?.subproyecto !== undefined);
      setSubproyectos(subs);
    } catch (err) {
      console.error('Error fetching projects:', err);
      setError(err?.message || 'Error al cargar proyectos');
    } finally {
      setLoading(false);
      setSubproyectosLoading(false);
    }
  };

  const fetchDrafts = async () => {
    try {
      setDraftsLoading(true);
      const { data } = await draftProjectService?.getAllDrafts();
      setDrafts(data || []);
    } catch (err) {
      console.error('Error fetching drafts:', err);
    } finally {
      setDraftsLoading(false);
    }
  };

  const handleDeleteDraft = async (draftId) => {
    try {
      await draftProjectService?.deleteDraft(draftId);
      setDrafts(prev => prev?.filter(d => d?.id !== draftId));
    } catch (err) {
      console.error('Error deleting draft:', err);
    }
  };

  const mockActivities = [
    /*
    {
      id: 1,
      type: "milestone_completed",
      user: "María González",
      action: "completó el hito",
      target: "Entrega Fase 1",
      description: "Torre Residencial Vista Hermosa",
      timestamp: new Date(Date.now() - 300000)
    },
    

    {
      id: 2,
      type: "budget_updated",
      user: "Ricardo Alcivia",
      action: "actualizó el presupuesto de",
      target: "Hospital Regional del Valle",
      description: "Nuevo monto: $8,500,000",
      timestamp: new Date(Date.now() - 1800000)
    },
    {
      id: 3,
      type: "file_uploaded",
      user: "Carlos Rodríguez",
      action: "subió planos ejecutivos a",
      target: "Centro Comercial Plaza del Sol",
      description: "3 archivos PDF",
      timestamp: new Date(Date.now() - 3600000)
    },
    {
      id: 4,
      type: "status_changed",
      user: "Ana Martínez",
      action: "cambió el estado de",
      target: "Complejo Habitacional Los Pinos",
      description: "De Planificación a Anteproyecto",
      timestamp: new Date(Date.now() - 7200000)
    },
    {
      id: 5,
      type: "team_member_added",
      user: "Alberto Cantú",
      action: "agregó a Juan Pérez al equipo de",
      target: "Oficinas Corporativas Tech Hub",
      description: "Rol: Supervisor de Obra",
      timestamp: new Date(Date.now() - 10800000)
    },
    {
      id: 6,
      type: "deadline_approaching",
      user: "Sistema",
      action: "recordatorio de vencimiento para",
      target: "Escuela Primaria Benito Juárez",
      description: "Entrega final en 2 días",
      timestamp: new Date(Date.now() - 14400000)
    },
    {
      id: 7,
      type: "comment_added",
      user: "María González",
      action: "comentó en",
      target: "Torre Residencial Vista Hermosa",
      description: "Revisar especificaciones de acabados",
      timestamp: new Date(Date.now() - 18000000)
    },
    {
      id: 8,
      type: "project_created",
      user: "Carlos Rodríguez",
      action: "creó el proyecto",
      target: "Parque Industrial Norte",
      description: "Etapa inicial: Planificación",
      timestamp: new Date(Date.now() - 86400000)
    }*/
  ];

  const mockDeadlines = [
    /*
    {
      id: 1,
      title: "Entrega Final",
      project: "Escuela Primaria Benito Juárez",
      date: "2026-02-20",
      responsible: "María González"
    },
    {
      id: 2,
      title: "Inspección Final",
      project: "Oficinas Corporativas Tech Hub",
      date: "2026-02-25",
      responsible: "Alberto Cantú"
    },
    {
      id: 3,
      title: "Aprobación Planos",
      project: "Centro Comercial Plaza del Sol",
      date: "2026-02-28",
      responsible: "Carlos Rodríguez"
    },
    {
      id: 4,
      title: "Presentación Cliente",
      project: "Complejo Habitacional Los Pinos",
      date: "2026-03-05",
      responsible: "Ana Martínez"
    },
    {
      id: 5,
      title: "Entrega Fase 2",
      project: "Torre Residencial Vista Hermosa",
      date: "2026-03-15",
      responsible: "María González"
    },
    {
      id: 6,
      title: "Estudio de Factibilidad",
      project: "Parque Industrial Norte",
      date: "2026-03-20",
      responsible: "Carlos Rodríguez"
    },
    {
      id: 7,
      title: "Restauración Fachadas",
      project: "Renovación Centro Histórico",
      date: "2026-03-30",
      responsible: "Ana Martínez"
    },
    {
      id: 8,
      title: "Entrega Área Quirúrgica",
      project: "Hospital Regional del Valle",
      date: "2026-04-10",
      responsible: "Ricardo Alcivia"
    }*/
  ];

  const handleLogout = () => {
    console.log('Usuario cerró sesión');
    navigate('/');
  };

  const handleProjectClick = (projectId) => {
    navigate(`/comprehensive-project-detail-management?id=${projectId}`);
  };

  const handleQuickAction = (action, projectId) => {
    if (action === 'view' || action === 'edit') {
      navigate(`/comprehensive-project-detail-management?id=${projectId}`);
    }
  };

  const handleFilterChange = (filters) => {
    setActiveFilters(filters);
    console.log('Filtros aplicados:', filters);
  };

  const handleSaveFilter = (filter) => {
    setSavedFilters([...savedFilters, filter]);
    console.log('Filtro guardado:', filter);
  };

  const handleNewProject = () => {
    navigate('/project-creation-and-setup');
  };

  const filteredProjects = projects?.filter(project => {

    if (project?.subproyecto !== null) return false;

    if (activeFilters?.search) {
      const searchLower = activeFilters?.search?.toLowerCase();
      const projectName = project?.nombreProyecto?.toLowerCase() || '';
      const clientName = project?.cliente?.companyName?.toLowerCase() || '';
      if (!projectName?.includes(searchLower) && !clientName?.includes(searchLower)) {
        return false;
      }
    }
    if (activeFilters?.stage && project?.etapaInicial !== activeFilters?.stage) return false;
    if (activeFilters?.responsible && project?.usuario?.nombre !== activeFilters?.responsible) return false;
    if (activeFilters?.status) {
      const estatusValue = project?.estadoAvance || project?.estado_avance || '';
      if (estatusValue !== activeFilters?.status) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-background">
      <Sidebar 
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
      <div 
        className={`
          transition-all duration-250
          ${isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-60'}
        `}
      >
        <MainHeader />

        <main className="p-4 md:p-6 lg:p-8">
          <div className="mb-4 md:mb-6">
            <NavigationBreadcrumb />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6 md:mb-8">
            <div>
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-heading font-bold text-foreground mb-2">
                Dashboard de Proyectos
              </h1>
              <p className="text-sm md:text-base text-muted-foreground">
                Vista general de todos los proyectos activos y su estado actual
              </p>
            </div>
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 lg:gap-6 mb-6 md:mb-8">
            <KPICard
              title="En Progreso"
              value={projects?.filter(p => (p?.estadoAvance || p?.estado_avance) === 'En Progreso')?.length || 0}
              subtitle=""
              trend="up"
              trendValue={`${projects?.filter(p => (p?.estadoAvance || p?.estado_avance) === 'En Progreso')?.length || 0} proyectos`}
              icon="Play"
              status="success"
              onClick={() => {}}
            />
            <KPICard
              title="Pausado"
              value={projects?.filter(p => (p?.estadoAvance || p?.estado_avance) === 'Pausado')?.length || 0}
              subtitle=""
              trend="neutral"
              trendValue={`${projects?.filter(p => (p?.estadoAvance || p?.estado_avance) === 'Pausado')?.length || 0} proyectos`}
              icon="PauseCircle"
              status="warning"
              onClick={() => {}}
            />
            <KPICard
              title="Completado"
              value={projects?.filter(p => (p?.estadoAvance || p?.estado_avance) === 'Completado')?.length || 0}
              subtitle=""
              trend="up"
              trendValue={`${projects?.filter(p => (p?.estadoAvance || p?.estado_avance) === 'Completado')?.length || 0} proyectos`}
              icon="CheckCircle2"
              status="success"
              onClick={() => {}}
            />
            <KPICard
              title="Cancelado"
              value={projects?.filter(p => (p?.estadoAvance || p?.estado_avance) === 'Cancelado')?.length || 0}
              subtitle=""
              trend="down"
              trendValue={`${projects?.filter(p => (p?.estadoAvance || p?.estado_avance) === 'Cancelado')?.length || 0} proyectos`}
              icon="XCircle"
              status="error"
              onClick={() => {}}
            />
          </div>

          <div className="mb-6 md:mb-8">
            <FilterToolbar
              onFilterChange={handleFilterChange}
              onSaveFilter={handleSaveFilter}
              savedFilters={savedFilters}
              projects={projects}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg md:text-xl font-heading font-semibold text-foreground">
                  Proyectos ({filteredProjects?.length})
                </h2>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    iconName="Download"
                    iconPosition="left"
                  >
                    Exportar
                  </Button>
                </div>
              </div>
              <ProjectTable
                projects={filteredProjects}
                onProjectClick={handleProjectClick}
                onQuickAction={handleQuickAction}
              />

              {/* Subproyectos Section */}
              <div className="flex items-center justify-between mb-4 mt-8">
                <h2 className="text-lg md:text-xl font-heading font-semibold text-foreground">
                  Subproyectos ({subproyectos?.length})
                </h2>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    iconName="Download"
                    iconPosition="left"
                  >
                    Exportar
                  </Button>
                </div>
              </div>
              {subproyectosLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : (
                <SubproyectosTable
                  subproyectos={subproyectos}
                  proyectos={projects}
                />
              )}
            </div>

            <div className="space-y-6">
              <ActivityFeed activities={mockActivities} />
              {/*<UpcomingDeadlines deadlines={mockDeadlines} />*/}
            </div>
          </div>

          {/* Proyectos en Borrador section 
          <DraftProjectsSection
            drafts={drafts}
            loading={draftsLoading}
            onDelete={handleDeleteDraft}
            onRefresh={fetchDrafts}
          />
          */}
        </main>
      </div>
      <QuickActionToolbar />
    </div>
  );
};

export default ProjectManagementDashboard;