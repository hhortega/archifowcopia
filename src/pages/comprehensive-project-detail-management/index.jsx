import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Sidebar from '../../components/ui/Sidebar';
import MainHeader from '../../components/ui/MainHeader';
import ProjectContextHeader from '../../components/ui/ProjectContextHeader';
import NavigationBreadcrumb from '../../components/ui/NavigationBreadcrumb';
import QuickActionToolbar from '../../components/ui/QuickActionToolbar';
import Icon from '../../components/AppIcon';
import GeneralInfoTab from './components/GeneralInfoTab';
import AnteproyectoTab from './components/AnteproyectoTab';
import BudgetTab from './components/BudgetTab';
import ExecutiveProjectTab from './components/ExecutiveProjectTab';
import ConstructionExecutionTab from './components/ConstructionExecutionTab';
import SupervisionTab from './components/SupervisionTab';
import CoordinationTab from './components/CoordinationTab';
import ProjectClosureTab from './components/ProjectClosureTab';
import ObraProgressTab from './components/ObraProgressTab';
import ProjectSelectionList from './components/ProjectSelectionList';
import NewSubproyectoModal from './components/NewSubproyectoModal';
import { projectService } from '../../services/projectService';
import { draftProjectService } from '../../services/draftProjectService';
import { getTabStatuses, upsertTabStatus } from '../../services/tabStatusService';
import { subproyectoService } from '../../services/subproyectoService';
import { useAuth } from '../../contexts/AuthContext';

import DraftProjectsSection from '../project-management-dashboard/components/DraftProjectsSection';

const ComprehensiveProjectDetailManagement = () => {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const { user, userRoleName, userAreaName } = useAuth();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [projects, setProjects] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [draftsLoading, setDraftsLoading] = useState(false);
  const [subproyectoCounts, setSubproyectoCounts] = useState({});

  // Subproject state
  const [subproyectos, setSubproyectos] = useState([]);
  const [showNewSubproyectoModal, setShowNewSubproyectoModal] = useState(false);
  const [isSavingSubproyecto, setIsSavingSubproyecto] = useState(false);
  const [showContextDropdown, setShowContextDropdown] = useState(false);
  // parentProjectId is set when the current project is itself a subproject
  const [parentProjectId, setParentProjectId] = useState(null);
  const [parentProjectName, setParentProjectName] = useState(null);

  // Delete project state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);

  // Selector state - must be declared before any early returns
  const [selectorSubproyectos, setSelectorSubproyectos] = useState([]);
  const [selectorParentName, setSelectorParentName] = useState(null);

  // Tab status indicators
  const [tabStatuses, setTabStatuses] = useState({
    general: 'completado',
    anteproyecto: 'pendiente',
    executive: 'pendiente',
    budget: 'pendiente',
    construction: 'pendiente',
    supervision: 'pendiente',
    coordination: 'pendiente',
    obra_avance: 'pendiente',
    closure: 'pendiente',
  });

  const handleTabStatusChange = (tabId, status) => {
    setTabStatuses(prev => ({ ...prev, [tabId]: status }));
    if (projectId) {
      upsertTabStatus(projectId, tabId, status, user?.id);
    }
  };

  const [projectData, setProjectData] = useState({
    name: 'Complejo Residencial Torres del Valle',
    client: 'Desarrolladora Inmobiliaria del Norte SA de CV',
    location: 'Av. Constitución 2450, Monterrey, Nuevo León',
    responsible: 'Ricardo Alcivia',
    startDate: '2026-02-10',
    endDate: '2026-08-15',
    status: 'En Progreso',
    progress: 52,
    description: 'Proyecto de construcción de complejo residencial de 5 torres con 120 departamentos, áreas verdes, alberca, gimnasio y estacionamiento subterráneo. Incluye obra civil, instalaciones hidráulicas, sanitarias, eléctricas y acabados de primera calidad.',
    concepto: '',
    tipoProyectoId: null,
    presupuestoId: null
  });

  // Fetch subproyectos for current project (children where subproyecto = projectId)
  const fetchSubproyectos = async () => {
    if (!projectId) return;
    try {
      const data = await subproyectoService?.getByProyectoId(projectId);
      setSubproyectos(data || []);
    } catch (err) {
      console.error('Error fetching subproyectos:', err);
    }
  };

  // Handle creating a new subproyecto - creates a new row in proyectos table
  const handleCreateSubproyecto = async (formData, overrideProyectoId) => {
    setIsSavingSubproyecto(true);
    const targetProyectoId = overrideProyectoId || projectId;
    try {
      const created = await subproyectoService?.create({
        ...formData,
        proyectoId: targetProyectoId,
        creadoPor: user?.id || null,
      });
      setShowNewSubproyectoModal(false);
      // Navigate to the new subproject's own detail page so all tabs work with its projectId
      if (created?.id) {
        navigate(`/comprehensive-project-detail-management/${created?.id}`);
      }
    } catch (err) {
      console.error('Error creating subproyecto:', err);
    } finally {
      setIsSavingSubproyecto(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!projectId) return;
    setIsDeletingProject(true);
    try {
      await projectService?.deleteProject(projectId);
      setShowDeleteModal(false);
      navigate('/project-management-dashboard');
    } catch (err) {
      console.error('Error deleting project:', err);
    } finally {
      setIsDeletingProject(false);
    }
  };

  // Navigate to a subproject - each subproject has its own projectId in the URL
  const handleNavigateToSubproyecto = (subId) => {
    setShowContextDropdown(false);
    setActiveTab('general');
    navigate(`/comprehensive-project-detail-management/${subId}`);
  };

  // Function to fetch drafts
  const fetchDrafts = async () => {
    try {
      setDraftsLoading(true);
      const { data, error } = await draftProjectService?.getAllDrafts();
      if (error) throw error;
      setDrafts(data || []);
    } catch (err) {
      console.error('Error fetching drafts:', err);
    } finally {
      setDraftsLoading(false);
    }
  };

  // Function to handle draft deletion
  const handleDeleteDraft = async (draftId) => {
    try {
      await draftProjectService?.deleteDraft(draftId);
      fetchDrafts();
    } catch (err) {
      console.error('Error deleting draft:', err);
    }
  };

  // Function to refetch project data from database
  const refetchProject = async () => {
    if (!projectId) return;

    try {
      const project = await projectService?.getProjectById(projectId);
      
      if (!project) {
        console.error('Proyecto no encontrado al refrescar');
        return;
      }

      setProjectData({
        name: project?.nombreProyecto || 'Sin Nombre',
        client: project?.cliente?.companyName || 'Sin Cliente',
        clientPhone: project?.cliente?.contactPhone || null,
        clientAdrress: project?.cliente?.address || null,
        contactName: project?.cliente?.contactName || '',
        location: `${project?.direccion || ''}, ${project?.ciudad || ''}`?.replace(/^,\s*|,\s*$/g, '')?.trim(),
        estadoUbicacion: project?.estado || '',
        responsible: project?.usuario?.nombre || 'Sin Asignar',
        startDate: project?.fechaInicio || null,
        endDate: project?.fechaFinEstimado || null,
        status: project?.estadoAvance || 'En Progreso',
        estadoAvance: project?.estadoAvance || 'En Progreso',
        progress: project?.progreso || 0,
        description: project?.descripcion || '',
        concepto: project?.concepto || '',
        tipoProyectoId: project?.catTipoProyectoId || null,
        presupuestoEstimado: project?.presupuesto?.presupuestoEstimado || null,
        montoFinal: project?.presupuesto?.montoFinal || null,
        presupuestoId: project?.presupuesto?.id || null,
        areaTerrenoM2: project?.areaTerrenoM2 || null,
        areaConstruccionM2: project?.areaConstruccionM2 || null,
        porcentaje_anticipo: project?.porcentajeAnticipo || 0,
        // Raw location fields for subproject inheritance
        direccion: project?.direccion || null,
        ciudad: project?.ciudad || null,
        estado: project?.estado || null,
        codigoPostal: project?.codigoPostal || null,
        latitud: project?.latitud || null,
        longitud: project?.longitud || null,
        clienteId: project?.clienteId || project?.cliente?.id || null,
        usuarioId: project?.usuarioId || project?.usuario?.id || null,
      });
      
      console.log('Datos del proyecto actualizados desde la base de datos');
    } catch (err) {
      console.error('Error al refrescar proyecto:', err);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      // If no projectId, fetch all MAIN projects (subproyecto IS NULL)
      if (!projectId) {
        try {
          setLoading(true);
          setError(null);
          const allProjects = await projectService?.getAllProjects();
          // Filter to only show main projects (subproyecto column is null)
          const mainProjects = (allProjects || [])?.filter(p => !p?.subproyecto);
          setProjects(mainProjects);
          // Fetch subproject counts for all main projects
          if (mainProjects?.length > 0) {
            const ids = mainProjects?.map(p => p?.id);
            const counts = await subproyectoService?.getCountsByProyectoIds(ids);
            setSubproyectoCounts(counts || {});
          }
          setLoading(false);
        } catch (err) {
          console.error('Error fetching projects:', err);
          setError('Error al cargar proyectos');
          setLoading(false);
        }
        fetchDrafts();
        return;
      }

      // If projectId exists, fetch specific project
      try {
        setLoading(true);
        setError(null);
        const project = await projectService?.getProjectById(projectId);
        // console.log(project);
        if (!project) {
          setError('Proyecto no encontrado');
          setLoading(false);
          return;
        }

        // Detect if this project is itself a subproject
        if (project?.subproyecto) {
          setParentProjectId(project?.subproyecto);
          // Fetch parent project name for the back indicator
          try {
            const parent = await projectService?.getProjectById(project?.subproyecto);
            setParentProjectName(parent?.nombreProyecto || 'Proyecto Principal');
          } catch {
            setParentProjectName('Proyecto Principal');
          }
        } else {
          setParentProjectId(null);
          setParentProjectName(null);
        }

        setProjectData({
          name: project?.nombreProyecto || 'Sin Nombre',
          client: project?.cliente?.companyName || 'Sin Cliente',
          clientPhone: project?.cliente?.contactPhone || null,
          clientAdrress: project?.cliente?.address || null,
          contactName: project?.cliente?.contactName || '',
          location: `${project?.direccion || ''}, ${project?.ciudad || ''}`?.replace(/^,\s*|,\s*$/g, '')?.trim(),
          estadoUbicacion: project?.estado || '',
          responsible: project?.usuario?.nombre || 'Sin Asignar',
          startDate: project?.fechaInicio || null,
          endDate: project?.fechaFinEstimado || null,
          status: project?.estadoAvance || 'En Progreso',
          estadoAvance: project?.estadoAvance || 'En Progreso',
          progress: project?.progreso || 0,
          description: project?.descripcion || '',
          concepto: project?.concepto || '',
          tipoProyectoId: project?.catTipoProyectoId || null,
          presupuestoEstimado: project?.presupuesto?.presupuestoEstimado || null,
          montoFinal: project?.presupuesto?.montoFinal || null,
          presupuestoId: project?.presupuesto?.id || null,
          areaTerrenoM2: project?.areaTerrenoM2 || null,
          areaConstruccionM2: project?.areaConstruccionM2 || null,
          porcentaje_anticipo: project?.porcentajeAnticipo || 0,
          // Raw location fields for subproject inheritance
          direccion: project?.direccion || null,
          ciudad: project?.ciudad || null,
          estado: project?.estado || null,
          codigoPostal: project?.codigoPostal || null,
          latitud: project?.latitud || null,
          longitud: project?.longitud || null,
          clienteId: project?.clienteId || project?.cliente?.id || null,
          usuarioId: project?.usuarioId || project?.usuario?.id || null,
        });

        // Load persisted tab statuses from DB
        const savedStatuses = await getTabStatuses(projectId);
        const progreso = project?.progreso || 0;
        const constructionStatus = progreso === 0 ? 'pendiente' : progreso >= 100 ? 'completado' : 'en_progreso';
        setTabStatuses(prev => ({
          ...prev,
          ...savedStatuses,
          general: 'completado',
          construction: constructionStatus,
        }));

        setLoading(false);
      } catch (err) {
        console.error('Error fetching project:', err);
        setError('Error al cargar el proyecto');
        setLoading(false);
      }
    };

    fetchData();
  }, [projectId]);

  // Fetch subproyectos (children) when projectId is available
  useEffect(() => {
    if (projectId) {
      fetchSubproyectos();
    }
  }, [projectId]);

  // Reset state when projectId changes so tabs don't show stale data
  useEffect(() => {
    if (!projectId) return;
    setActiveTab('general');
    setParentProjectId(null);
    setParentProjectName(null);
    setSubproyectos([]);
    setTabStatuses({
      general: 'completado',
      anteproyecto: 'pendiente',
      executive: 'pendiente',
      budget: 'pendiente',
      construction: 'pendiente',
      supervision: 'pendiente',
      coordination: 'pendiente',
      obra_avance: 'pendiente',
      closure: 'pendiente',
    });
  }, [projectId]);

  // Sync construction tab status from projectData.progress
  useEffect(() => {
    if (!projectId) return;
    const p = projectData?.progress ?? 0;
    let newStatus;
    if (p === 0) {
      newStatus = 'pendiente';
    } else if (p >= 100) {
      newStatus = 'completado';
    } else {
      newStatus = 'en_progreso';
    }
    setTabStatuses(prev => ({ ...prev, construction: newStatus }));
    upsertTabStatus(projectId, 'construction', newStatus, user?.id);
  }, [projectData?.progress, projectId]);

  // Load selector data (siblings or children)
  useEffect(() => {
    const loadSelectorData = async () => {
      if (!projectId) return;
      if (parentProjectId) {
        try {
          const siblings = await subproyectoService?.getByProyectoId(parentProjectId);
          setSelectorSubproyectos(siblings || []);
          if (!parentProjectName) {
            const parent = await projectService?.getProjectById(parentProjectId);
            setSelectorParentName(parent?.nombreProyecto || 'Proyecto Principal');
          } else {
            setSelectorParentName(parentProjectName);
          }
        } catch (err) {
          console.error('Error loading selector siblings:', err);
        }
      } else {
        setSelectorSubproyectos(subproyectos);
        setSelectorParentName(projectData?.name);
      }
    };
    loadSelectorData();
  }, [projectId, parentProjectId, parentProjectName, subproyectos]);

  const tabs = [
    { id: 'general',     label: 'General',            icon: 'Info',          visibleTo: 'all' },
    { id: 'anteproyecto',label: 'Anteproyecto',        icon: 'FileText',      visibleTo: 'all' },
    { id: 'executive',   label: 'Proyecto Ejecutivo',  icon: 'Layers',        visibleTo: 'all' },
    { id: 'budget',      label: 'Presupuesto',          icon: 'DollarSign',    visibleTo: 'management' },
    { id: 'construction',label: 'Ejecución',            icon: 'HardHat',       visibleTo: 'management' },
    { id: 'supervision', label: 'Supervisión',          icon: 'ClipboardCheck',visibleTo: 'all' },
    { id: 'coordination',label: 'Obra',                 icon: 'BarChart3',     visibleTo: 'management' },
    { id: 'obra_avance', label: 'Obra',                 icon: 'HardHat',       visibleTo: 'obra' },
    { id: 'closure',     label: 'Cierre',               icon: 'Flag',          visibleTo: 'management' },
  ];

  // Areas that can see management tabs (Presupuesto, Ejecución, first Obra tab, Cierre)
  const managementAreas = ['Gerencia', 'Proyectos', 'Administración'];

  const visibleTabs = tabs?.filter(tab => {
    if (tab?.visibleTo === 'all') return true;
    if (tab?.visibleTo === 'management') return managementAreas?.includes(userAreaName);
    if (tab?.visibleTo === 'obra') return userAreaName === 'Obra';
    return true; // fallback: show if area not yet loaded
  });

  const handleLogout = () => {
    console.log('Cerrando sesión...');
    navigate('/project-management-dashboard');
  };

  const handleProjectUpdate = (updatedData) => {
    setProjectData(updatedData);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'general':
        return <GeneralInfoTab projectData={projectData} onUpdate={handleProjectUpdate} projectId={projectId} onRefetch={refetchProject} />;
      case 'anteproyecto':
        return <AnteproyectoTab concepto={projectData?.concepto} projectId={projectId} tipoProyectoId={projectData?.tipoProyectoId} onRefetch={refetchProject} onStatusChange={(status) => handleTabStatusChange('anteproyecto', status)} persistedStatus={tabStatuses?.anteproyecto} />;
      case 'executive':
        return <ExecutiveProjectTab projectId={projectId} onStatusChange={(status) => handleTabStatusChange('executive', status)} persistedStatus={tabStatuses?.executive} />;
      case 'budget':
        return <BudgetTab presupuestoEstimado={projectData?.presupuestoEstimado} montoFinal={projectData?.montoFinal} projectId={projectId} presupuestoId={projectData?.presupuestoId} onRefetch={refetchProject} onStatusChange={(status) => handleTabStatusChange('budget', status)} persistedStatus={tabStatuses?.budget} projectData={projectData} />;
      case 'construction':
        return <ConstructionExecutionTab projectProgress={projectData?.progress} projectId={projectId} onRefetch={refetchProject} />;
      case 'supervision':
        return <SupervisionTab projectId={projectId} onStatusChange={(status) => handleTabStatusChange('supervision', status)} />;
      case 'coordination':
        return <CoordinationTab projectId={projectId} montoFinal={projectData?.montoFinal} onRefetch={refetchProject} onStatusChange={(status) => handleTabStatusChange('coordination', status)} projectData={projectData} />;
      case 'obra_avance':
        return <ObraProgressTab projectId={projectId} onStatusChange={(status) => handleTabStatusChange('obra_avance', status)} />;
      case 'closure':
        return <ProjectClosureTab projectId={projectId} userId={user?.id} />;
      default:
        return <GeneralInfoTab projectData={projectData} onUpdate={handleProjectUpdate} projectId={projectId} onRefetch={refetchProject} />;
    }
  };

  // If no projectId, show project selection list
  if (!projectId) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar 
          isCollapsed={isSidebarCollapsed} 
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />
        
        <div 
          className={`flex-1 flex flex-col overflow-hidden transition-all duration-250 ${
            isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-60'
          }`}
        >
          <MainHeader 
            userName="Ricardo Alcivia" 
            userRole="Administrador" 
            onLogout={handleLogout}
          />
          
          <div className="flex-1 overflow-auto">
            <div className="max-w-7xl mx-auto p-6">
              <NavigationBreadcrumb 
                items={[
                  { label: 'Dashboard', path: '/project-management-dashboard' },
                  { label: 'Seleccionar Proyecto', path: '/comprehensive-project-detail-management' }
                ]}
              />
              
              <div className="mt-6">
                <ProjectSelectionList 
                  projects={projects}
                  loading={loading}
                  error={error}
                  onNewSubproyecto={() => setShowNewSubproyectoModal(true)}
                  subproyectoCounts={subproyectoCounts}
                />
                <DraftProjectsSection
                  drafts={drafts}
                  loading={draftsLoading}
                  onDelete={handleDeleteDraft}
                  onRefresh={fetchDrafts}
                />
              </div>
            </div>
          </div>
        </div>
        {/* New Subproyecto Modal (list view - requires project selection) */}
        <NewSubproyectoModal
          isOpen={showNewSubproyectoModal}
          onClose={() => setShowNewSubproyectoModal(false)}
          onSave={handleCreateSubproyecto}
          parentProject={null}
          isSaving={isSavingSubproyecto}
          projects={projects}
        />
      </div>
    );
  }

  // If loading project details
  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar 
          isCollapsed={isSidebarCollapsed} 
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />
        
        <div 
          className={`flex-1 flex flex-col overflow-hidden transition-all duration-250 ${
            isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-60'
          }`}
        >
          <MainHeader 
            userName="Ricardo Alcivia" 
            userRole="Administrador" 
            onLogout={handleLogout}
          />
          
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Icon name="Loader2" className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Cargando proyecto...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If error loading project
  if (error) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar 
          isCollapsed={isSidebarCollapsed} 
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />
        
        <div 
          className={`flex-1 flex flex-col overflow-hidden transition-all duration-250 ${
            isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-60'
          }`}
        >
          <MainHeader 
            userName="Ricardo Alcivia" 
            userRole="Administrador" 
            onLogout={handleLogout}
          />
          
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Icon name="AlertCircle" className="w-12 h-12 text-error mx-auto mb-4" />
              <p className="text-error font-semibold mb-2">{error}</p>
              <button
                onClick={() => navigate('/project-management-dashboard')}
                className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
              >
                Volver al Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render project details
  return (
    <div className="min-h-screen bg-background">
      <Sidebar 
        isCollapsed={isSidebarCollapsed} 
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
      />
      <div 
        className={`transition-all duration-250 ${
          isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-60'
        }`}
      >
        <MainHeader
          userName="Ricardo Alcivia"
          userRole={userAreaName || userRoleName || 'Usuario'}
          userAvatar="https://randomuser.me/api/portraits/men/45.jpg"
          onLogout={handleLogout}
        />

        <ProjectContextHeader
          projectName={projectData?.name}
          status={projectData?.status}
          progress={projectData?.progress}
          responsiblePerson={projectData?.responsible}
          startDate={projectData?.startDate}
          endDate={projectData?.endDate}
        />

        <main className="p-4 md:p-6 lg:p-8">
          <NavigationBreadcrumb />

          {/* Back to main project indicator - shown when viewing a subproject */}
          {parentProjectId && (
            <div className="flex items-center gap-2 mt-4 mb-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
              <Icon name="GitBranch" size={14} className="text-amber-600" />
              <span className="text-sm text-amber-700 font-medium">Viendo Subproyecto</span>
              <span className="text-sm text-amber-600">—</span>
              <span className="text-sm text-amber-700">{projectData?.name}</span>
              <button
                onClick={() => navigate(`/comprehensive-project-detail-management/${parentProjectId}`)}
                className="ml-auto flex items-center gap-1.5 text-xs font-medium text-amber-700 hover:text-amber-900 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-md transition-colors"
              >
                <Icon name="ArrowLeft" size={12} />
                Volver al Proyecto Principal: {parentProjectName}
              </button>
            </div>
          )}

          {/* Subproject Selector Bar */}
          <div className="flex items-center justify-between mt-4 mb-2 gap-3 flex-wrap">
            {/* Context Selector Dropdown - always shown when there are subprojects or when viewing a subproject */}
            {(selectorSubproyectos?.length > 0 || parentProjectId) && (
              <div className="relative">
                <button
                  onClick={() => setShowContextDropdown(prev => !prev)}
                  className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors shadow-sm"
                >
                  <Icon name="FolderOpen" size={16} className="text-primary" />
                  <span className="max-w-[200px] truncate">
                    {parentProjectId ? projectData?.name : 'Proyecto Principal'}
                  </span>
                  {selectorSubproyectos?.length > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 bg-primary/10 text-primary text-xs rounded-full">
                      {selectorSubproyectos?.length}
                    </span>
                  )}
                  <Icon name="ChevronDown" size={14} className="text-muted-foreground" />
                </button>

                {showContextDropdown && (
                  <div className="absolute top-full left-0 mt-1 w-72 bg-card border border-border rounded-lg shadow-lg z-30 overflow-hidden">
                    {/* Main Project Option */}
                    <button
                      onClick={() => {
                        setShowContextDropdown(false);
                        if (parentProjectId) {
                          navigate(`/comprehensive-project-detail-management/${parentProjectId}`);
                        }
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                        !parentProjectId
                          ? 'bg-primary/5 text-primary cursor-default' :'hover:bg-muted text-foreground'
                      }`}
                    >
                      <Icon name="FolderOpen" size={16} className={!parentProjectId ? 'text-primary' : 'text-muted-foreground'} />
                      <div className="flex-1 min-w-0">
                        <p className="truncate font-medium">Proyecto Principal</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {parentProjectId ? (selectorParentName || parentProjectName) : projectData?.name}
                        </p>
                      </div>
                      {!parentProjectId && <Icon name="Check" size={14} className="text-primary flex-shrink-0" />}
                    </button>

                    {/* Subproyectos */}
                    {selectorSubproyectos?.length > 0 && (
                      <>
                        <div className="px-4 py-2 bg-muted/50 border-t border-border">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Subproyectos</p>
                        </div>
                        {selectorSubproyectos?.map(sub => (
                          <button
                            key={sub?.id}
                            onClick={() => {
                              setShowContextDropdown(false);
                              if (sub?.id !== projectId) {
                                setActiveTab('general');
                                navigate(`/comprehensive-project-detail-management/${sub?.id}`);
                              }
                            }}
                            className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors text-left ${
                              sub?.id === projectId
                                ? 'bg-primary/5 text-primary cursor-default' :'hover:bg-muted text-foreground'
                            }`}
                          >
                            <Icon name="GitBranch" size={16} className={sub?.id === projectId ? 'text-primary' : 'text-muted-foreground'} />
                            <div className="flex-1 min-w-0">
                              <p className="truncate font-medium">{sub?.nombreProyecto}</p>
                              <p className="text-xs text-muted-foreground truncate">
                                {sub?.tipoProyecto?.nombreTipo || sub?.estadoAvance || 'Sin clasificar'}
                              </p>
                            </div>
                            {sub?.id === projectId && <Icon name="Check" size={14} className="text-primary flex-shrink-0" />}
                          </button>
                        ))}
                      </>
                    )}

                    {selectorSubproyectos?.length === 0 && (
                      <div className="px-4 py-3 text-xs text-muted-foreground border-t border-border">
                        No hay subproyectos creados
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Add subproject button - only on main project */}
            {!parentProjectId && (
              <button
                onClick={() => setShowNewSubproyectoModal(true)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-primary border border-primary/30 rounded-lg hover:bg-primary/5 transition-colors"
              >
                <Icon name="Plus" size={14} />
                Agregar Subproyecto
              </button>
            )}
            <button
              onClick={() => setShowDeleteModal(true)}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Icon name="Trash2" size={14} />
              {parentProjectId ? 'Eliminar Subproyecto' : 'Eliminar Proyecto'}
            </button>
          </div>

          <div className="bg-card rounded-lg border border-border overflow-hidden">
            <div className="border-b border-border overflow-x-auto">
              <div className="flex min-w-max">
                {visibleTabs?.map((tab) => {
                  const status = tabStatuses?.[tab?.id];
                  const isActive = activeTab === tab?.id;

                  let bgClass = '';
                  let textClass = '';
                  if (status === 'completado') {
                    bgClass = isActive ? 'bg-green-700' : 'bg-green-300';
                    textClass = isActive ? 'text-white' : 'text-white';
                  } else if (status === 'en_progreso') {
                    bgClass = isActive ? 'bg-blue-700' : 'bg-blue-300';
                    textClass = isActive ? 'text-white' : 'text-white';
                  } else {
                    bgClass = isActive ? 'bg-gray-700' : 'bg-gray-300';
                    textClass = isActive ? 'text-white' : 'text-white';
                  }

                  return (
                    <button
                      key={tab?.id}
                      onClick={() => setActiveTab(tab?.id)}
                      className={`flex items-center gap-2 px-4 md:px-6 py-3 md:py-4 text-sm font-medium transition-all duration-250 border-b-2 flex-shrink-0 rounded-t-md ${
                        isActive ? 'border-current' : 'border-transparent hover:opacity-80'
                      } ${bgClass} ${textClass}`}
                    >
                      {/*
                      <span className="whitespace-nowrap">{tab?.label}</span>
                      <Icon name={tab?.icon} size={18} />
                      */}
                      <div className="flex flex-col items-center gap-1 min-w-[80px]">
                      

                        <span className="whitespace-nowrap">{tab?.label}</span>
                        <Icon name={tab?.icon} size={40} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 md:p-6">
              {renderTabContent()}
            </div>
          </div>
        </main>
      </div>
      {/* New Subproyecto Modal */}
      <NewSubproyectoModal
        isOpen={showNewSubproyectoModal}
        onClose={() => setShowNewSubproyectoModal(false)}
        onSave={handleCreateSubproyecto}
        parentProject={projectData}
        isSaving={isSavingSubproyecto}
        projects={projects}
      />
      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl border border-border shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <Icon name="Trash2" size={20} className="text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  {parentProjectId ? 'Eliminar Subproyecto' : 'Eliminar Proyecto'}
                </h3>
                <p className="text-sm text-muted-foreground">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <p className="text-sm text-foreground mb-6">
              ¿Estás seguro de que deseas eliminar{' '}
              <span className="font-semibold">"{projectData?.name}"</span>?{' '}
              Se eliminarán todos los datos asociados permanentemente.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeletingProject}
                className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteProject}
                disabled={isDeletingProject}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {isDeletingProject ? (
                  <>
                    <Icon name="Loader2" size={14} className="animate-spin" />
                    Eliminando...
                  </>
                ) : (
                  <>
                    <Icon name="Trash2" size={14} />
                    {parentProjectId ? 'Eliminar Subproyecto' : 'Eliminar Proyecto'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Close dropdown on outside click */}
      {showContextDropdown && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => setShowContextDropdown(false)}
        />
      )}
      <QuickActionToolbar />
    </div>
  );
};

export default ComprehensiveProjectDetailManagement;