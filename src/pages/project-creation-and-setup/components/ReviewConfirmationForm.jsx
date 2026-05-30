import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';
import { projectService } from '../../../services/projectService';

const ReviewConfirmationForm = ({ formData }) => {
  const [projectTypes, setProjectTypes] = useState([]);
  const [projectSectors, setProjectSectors] = useState([]);
  const [userNames, setUserNames] = useState([]);
  
  useEffect(() => {
    const loadProjectTypes = async () => {
      try {
        const types = await projectService?.getProjectTypes();
        setProjectTypes(types || []);
      } catch (error) {
        console.error('Error loading project types:', error);
        setProjectTypes([]);
      }
    };

    loadProjectTypes();
  }, []);

  const getProjectTypeLabel = (value) => {
    const type = projectTypes?.find(t => t.id === value);
    return type?.nombreTipo || 'No especificado';
  };

  useEffect(() => {
    const loadProjectSectors = async () => {
      try {
        const sectors = await projectService?.getProjectSectors();
        setProjectSectors(sectors || []);
      } catch (error) {
        console.error('Error loading project sectors:', error);
        setProjectSectors([]);
      }
    };

    loadProjectSectors();
  }, []);

  const getProjectSectorLabel = (value) => {
    const sector = projectSectors?.find(t => t.id === value);
    return sector?.nombreGiro || 'No especificado';
  };


  const formatCurrency = (value) => {
    if (!value) return '0.00';
    return new Intl.NumberFormat('es-MX', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })?.format(value);
  };

  const getStageLabel = (value) => {
    const stages = {
      planning: 'Planificación',
      anteproyecto: 'Anteproyecto',
      executive: 'Proyecto Ejecutivo',
      construction: 'Construcción'
    };
    return stages?.[value] || value;
  };

  useEffect(() => {
    const loadUserNames = async () => {
      try {
        const types = await projectService?.getUsuarios();
        setUserNames(types || []);
      } catch (error) {
        console.error('Error loading user names: ', error);
        setUserNames([]);
      }
    };

    loadUserNames();
  }, []);

  const getResponsibleLabel = (value) => {
    const user = userNames?.find(t => t.id === value);
    return user?.rol?.nombre && user?.nombre ? `${user.rol.nombre} ${user.nombre}` : 'No especificado';
  };

  const getWorkflowLabel = (value) => {
    const workflows = {
      standard: 'Estándar',
      'fast-track': 'Vía Rápida',
      detailed: 'Detallado'
    };
    return workflows?.[value] || value;
  };

  const sections = [
    {
      title: 'Información del Cliente',
      icon: 'Building2',
      color: 'text-primary',
      items: [
        { label: 'Tipo de Cliente', value: formData?.clientType === 'new' ? 'Nuevo Cliente' : 'Cliente Existente' },
        { label: 'Empresa', value: formData?.companyName },
        { label: 'RFC', value: formData?.rfc },
        { label: 'Contacto', value: formData?.contactName },
        { label: 'Email', value: formData?.contactEmail },
        { label: 'Teléfono', value: formData?.contactPhone },
        { label: 'Dirección', value: formData?.address },
        { label: 'Contrato', value: formData?.contractNumber || 'No especificado' }
      ]
    },
    {
      title: 'Especificaciones del Proyecto',
      icon: 'FileText',
      color: 'text-accent',
      items: [
        { label: 'Nombre del Proyecto', value: formData?.projectName },
        { label: 'Sector', value: getProjectSectorLabel(formData?.projectSector) },
        { label: 'Tipo', value: getProjectTypeLabel(formData?.projectType) },
        { label: 'Dirección', value: formData?.direccion || 'No especificado' },
        { label: 'Ubicación', value: [formData?.city, formData?.state, formData?.postalCode]?.filter(Boolean)?.join(', ') || 'No especificado' },
        { label: 'Área del Terreno', value: formData?.areaTerreno ? `${formData?.areaTerreno} m²` : 'No especificado' },
        { label: 'Área de Construcción', value: formData?.areaConstruccion ? `${formData?.areaConstruccion} m²` : 'No especificado' },
        { label: 'Niveles', value: formData?.levels || 'No especificado' },
        { label: 'Alcance', value: formData?.scopeDescription, multiline: true }
      ]
    },
    {
      title: 'Equipo Asignado',
      icon: 'Users',
      color: 'text-secondary',
      items: [
        { label: 'Responsable Principal', value: getResponsibleLabel(formData?.responsiblePerson) },
        { 
          label: 'Notificaciones', 
          value: (formData?.notificationPreferences || [])?.length > 0 
            ? `${formData?.notificationPreferences?.length} eventos seleccionados` 
            : 'Ninguna configurada' 
        },
        { label: 'Notas del Equipo', value: formData?.teamNotes || 'Sin notas adicionales', multiline: true }
      ]
    },
    {
      title: 'Presupuesto',
      icon: 'DollarSign',
      color: 'text-success',
      items: [
        { 
          label: 'Presupuesto Estimado', 
          value: `${formData?.currency} $${formatCurrency(formData?.estimatedBudget)}`,
          highlight: true
        },
        { label: 'Materiales', value: `${formData?.materialsPercentage || 0}%` },
        { label: 'Mano de Obra', value: `${formData?.laborPercentage || 0}%` },
        { label: 'Equipamiento', value: `${formData?.equipmentPercentage || 0}%` },
        { label: 'Contingencia', value: `${formData?.contingencyPercentage || 0}%` },
        { 
          label: 'Período', 
          /* 🌟 SOLUCIÓN AQUÍ: Valida si ambas fechas existen para evitar el Invalid Date */
          value: formData?.estimatedStartDate && formData?.estimatedEndDate
            ? `${new Date(formData.estimatedStartDate)?.toLocaleDateString('es-MX')} - ${new Date(formData.estimatedEndDate)?.toLocaleDateString('es-MX')}` 
            : 'No especificado' 
        },
        { label: 'Notas Presupuestales', value: formData?.budgetNotes || 'Sin notas adicionales', multiline: true }
      ]
    }
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground mb-4">
          Revisión y Confirmación
        </h3>
        <p className="text-sm md:text-base text-muted-foreground mb-6">
          Revise cuidadosamente toda la información antes de crear el proyecto. Podrá editar estos datos posteriormente desde el panel de gestión.
        </p>
      </div>
      <div className="space-y-4">
        {sections?.map((section, sectionIndex) => (
          <div 
            key={sectionIndex}
            className="p-4 md:p-6 bg-card rounded-lg border border-border shadow-sm"
          >
            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-border">
              <Icon name={section?.icon} size={20} className={section?.color} />
              <h4 className="text-base md:text-lg font-heading font-semibold text-foreground">
                {section?.title}
              </h4>
            </div>

            <div className="space-y-3">
              {section?.items?.map((item, itemIndex) => (
                <div 
                  key={itemIndex}
                  className={`
                    ${item?.multiline ? 'flex flex-col gap-1' : 'grid grid-cols-1 md:grid-cols-3 gap-2'}
                    ${item?.highlight ? 'p-3 bg-success bg-opacity-10 rounded-lg' : ''}
                  `}
                >
                  <span className={`
                    text-sm font-medium
                    ${item?.highlight ? 'text-white' : 'text-black'}
                  `}>
                    {item?.label}:
                  </span>
                  
                  <span className={`
                    text-sm text-muted-foreground
                    ${item?.multiline ? '' : 'md:col-span-2'}
                    ${item?.highlight ? 'font-semibold text-white data-text text-base md:text-lg' : ''}
                    ${item?.multiline ? 'whitespace-pre-wrap' : ''}
                  `}>
                    {item?.value || 'No especificado'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="p-4 md:p-6 bg-warning bg-opacity-10 rounded-lg border border-warning border-opacity-30">
        <div className="flex items-start gap-3">
          <Icon name="AlertTriangle" size={20} className="text-primary-foreground flex-shrink-0 mt-0.5" />
          <div>
            <h5 className="text-sm md:text-base font-semibold text-primary-foreground mb-2">
              Importante
            </h5>
            <p className="text-xs md:text-sm text-white">
              Al confirmar la creación del proyecto, se enviarán notificaciones automáticas a todos los miembros del equipo asignado. 
              El proyecto quedará registrado en el sistema y se iniciará el flujo de aprobación presupuestal configurado.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReviewConfirmationForm;