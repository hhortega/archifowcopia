import React, { useState } from 'react';
import Sidebar from '../../components/ui/Sidebar';
import MainHeader from '../../components/ui/MainHeader';
import NavigationBreadcrumb from '../../components/ui/NavigationBreadcrumb';
import Select from '../../components/ui/Select';

import Button from '../../components/ui/Button';
import Icon from '../../components/AppIcon';
import AvanceObraReport from './components/AvanceObraReport';
import SupervisionPersonalReport from './components/SupervisionPersonalReport';
import MaterialesReport from './components/MaterialesReport';
import CostosReport from './components/CostosReport';
import ProgramaObraReport from './components/ProgramaObraReport';

const GeneralReportsDashboard = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedReportType, setSelectedReportType] = useState('avance');
  const [reportGenerated, setReportGenerated] = useState(false);
  
  // Store the generated report parameters separately
  const [generatedProject, setGeneratedProject] = useState('');
  const [generatedReportType, setGeneratedReportType] = useState('');

  // Use same project data structure as comprehensive project management
  const projectsData = [
    {
      value: 'torre-vista',
      label: 'Torre Residencial Vista Hermosa',
      name: 'Torre Residencial Vista Hermosa',
      client: 'Inmobiliaria Vista SA de CV',
      location: 'Av. Revolución 1500, Guadalajara, Jalisco',
      responsible: 'Arq. María González',
      startDate: '2026-01-15',
      endDate: '2026-12-20',
      status: 'En Progreso',
      progress: 45,
      description: 'Torre residencial de 20 pisos con 80 departamentos de lujo, amenidades completas y estacionamiento subterráneo.'
    },
    {
      value: 'plaza-sol',
      label: 'Centro Comercial Plaza del Sol',
      name: 'Centro Comercial Plaza del Sol',
      client: 'Grupo Comercial del Pacífico SA de CV',
      location: 'Blvd. Puerta de Hierro 5000, Zapopan, Jalisco',
      responsible: 'Ing. Carlos Ramírez',
      startDate: '2025-11-01',
      endDate: '2026-10-30',
      status: 'En Progreso',
      progress: 68,
      description: 'Centro comercial de 3 niveles con 150 locales comerciales, cines, área de comidas y estacionamiento para 800 vehículos.'
    },
    {
      value: 'los-pinos',
      label: 'Complejo Habitacional Los Pinos',
      name: 'Complejo Habitacional Los Pinos',
      client: 'Desarrolladora Habitacional del Norte SA de CV',
      location: 'Carretera Nacional Km 15, Monterrey, Nuevo León',
      responsible: 'Arq. Roberto Sánchez',
      startDate: '2026-02-01',
      endDate: '2027-01-15',
      status: 'En Progreso',
      progress: 32,
      description: 'Complejo de 200 viviendas de interés social con áreas verdes, casa club y seguridad privada.'
    },
    {
      value: 'tech-hub',
      label: 'Oficinas Corporativas Tech Hub',
      name: 'Oficinas Corporativas Tech Hub',
      client: 'Tech Innovations México SA de CV',
      location: 'Av. Santa Fe 495, Ciudad de México',
      responsible: 'Ing. Laura Martínez',
      startDate: '2025-10-15',
      endDate: '2026-08-30',
      status: 'En Progreso',
      progress: 75,
      description: 'Edificio corporativo de 15 pisos con tecnología de punta, espacios colaborativos y certificación LEED.'
    },
    {
      value: 'hospital',
      label: 'Hospital Regional del Valle',
      name: 'Hospital Regional del Valle',
      client: 'Servicios de Salud del Estado',
      location: 'Av. Lázaro Cárdenas 3000, Querétaro, Querétaro',
      responsible: 'Ing. Fernando López',
      startDate: '2025-08-01',
      endDate: '2027-07-31',
      status: 'En Progreso',
      progress: 55,
      description: 'Hospital de especialidades con 200 camas, quirófanos, área de urgencias, laboratorios y helipuerto.'
    }
  ];

  const projectOptions = [
    { value: '', label: 'Seleccionar proyecto' },
    ...projectsData?.map(p => ({ value: p?.value, label: p?.label }))
  ];

  const reportTypeOptions = [
    { value: 'avance', label: 'Reporte de Avance de Obra' },
    { value: 'supervision', label: 'Reporte de Supervisión de Personal' },
    { value: 'materiales', label: 'Reporte de Materiales' },
    { value: 'costos', label: 'Reporte de Costos' },
    { value: 'programa', label: 'Reporte de Programa de Obra' }
  ];

  const handleGenerateReport = () => {
    if (!selectedProject) {
      alert('Por favor seleccione un proyecto');
      return;
    }
    // Store the current selections as the generated report parameters
    setGeneratedProject(selectedProject);
    setGeneratedReportType(selectedReportType);
    setReportGenerated(true);
  };

  const handleExportPDF = () => {
    alert('Exportando reporte a PDF...');
    console.log('Export PDF clicked');
  };

  const handleExportExcel = () => {
    alert('Exportando reporte a Excel...');
    console.log('Export Excel clicked');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    alert('Descargando reporte...');
    console.log('Download clicked');
  };

  const renderReport = () => {
    if (!reportGenerated) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Icon name="FileText" size={64} className="text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Seleccione los filtros y genere un reporte
          </h3>
          <p className="text-sm text-muted-foreground max-w-md">
            Configure los parámetros de búsqueda en la sección superior y haga clic en "Generar Reporte" para visualizar la información.
          </p>
        </div>
      );
    }

    // Use the generated parameters, not the current filter selections
    const projectData = projectsData?.find(p => p?.value === generatedProject);
    const reportProps = {
      projectName: projectData?.name || 'Proyecto',
      projectData: projectData
    };

    switch (generatedReportType) {
      case 'avance':
        return <AvanceObraReport {...reportProps} />;
      case 'supervision':
        return <SupervisionPersonalReport {...reportProps} />;
      case 'materiales':
        return <MaterialesReport {...reportProps} />;
      case 'costos':
        return <CostosReport {...reportProps} />;
      case 'programa':
        return <ProgramaObraReport {...reportProps} />;
      default:
        return <AvanceObraReport {...reportProps} />;
    }
  };

  const breadcrumbItems = [
    { label: 'Dashboard', path: '/project-management-dashboard' },
    { label: 'Generación de Reportes', path: '/general-reports-dashboard' }
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar 
        isCollapsed={isSidebarCollapsed} 
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
      />
      
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-250 ${
        isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-60'
      }`}>
        <MainHeader 
          userName="Usuario Admin"
          userRole="Administrador"
          onLogout={() => console.log('Logout')}
        />
        
        <div className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6 lg:p-8 space-y-6">
            <NavigationBreadcrumb items={breadcrumbItems} />
            
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">
                  Generación de Reportes
                </h1>
                <p className="text-sm md:text-base text-muted-foreground mt-1">
                  Configure los filtros y genere reportes estructurados de sus proyectos
                </p>
              </div>
            </div>

            <div className="bg-card border border-border rounded-lg p-6 space-y-6">
              <div className="flex items-center gap-2 pb-4 border-b border-border">
                <Icon name="Filter" size={20} className="text-primary" />
                <h2 className="text-lg font-semibold text-foreground">Filtros Globales</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Proyecto"
                  options={projectOptions}
                  value={selectedProject}
                  onChange={setSelectedProject}
                  searchable
                  required
                />

                <Select
                  label="Tipo de Reporte"
                  options={reportTypeOptions}
                  value={selectedReportType}
                  onChange={setSelectedReportType}
                  required
                />
              </div>

              <div className="flex justify-center pt-4">
                <Button
                  variant="default"
                  size="lg"
                  iconName="FileText"
                  iconPosition="left"
                  onClick={handleGenerateReport}
                  className="min-w-[200px]"
                >
                  Generar Reporte
                </Button>
              </div>
            </div>

            <div className="bg-card border border-border rounded-lg p-6 min-h-[500px]">
              <div className="flex items-center gap-2 pb-4 border-b border-border mb-6">
                <Icon name="FileText" size={20} className="text-primary" />
                <h2 className="text-lg font-semibold text-foreground">Vista Previa del Reporte</h2>
              </div>

              {renderReport()}
            </div>

            {reportGenerated && (
              <div className="bg-card border border-border rounded-lg p-6">
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button
                    variant="default"
                    iconName="FileDown"
                    iconPosition="left"
                    onClick={handleExportPDF}
                  >
                    Exportar a PDF
                  </Button>
                  <Button
                    variant="success"
                    iconName="FileSpreadsheet"
                    iconPosition="left"
                    onClick={handleExportExcel}
                  >
                    Exportar a Excel
                  </Button>
                  <Button
                    variant="outline"
                    iconName="Printer"
                    iconPosition="left"
                    onClick={handlePrint}
                  >
                    Imprimir
                  </Button>
                  <Button
                    variant="secondary"
                    iconName="Download"
                    iconPosition="left"
                    onClick={handleDownload}
                  >
                    Descargar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneralReportsDashboard;