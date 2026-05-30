import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Sidebar from '../../components/ui/Sidebar';
import MainHeader from '../../components/ui/MainHeader';
import NavigationBreadcrumb from '../../components/ui/NavigationBreadcrumb';
import QuickActionToolbar from '../../components/ui/QuickActionToolbar';
import Button from '../../components/ui/Button';
import Icon from '../../components/AppIcon';
import ProgressIndicator from './components/ProgressIndicator';
import ClientInformationForm from './components/ClientInformationForm';
import ProjectSpecificationsForm from './components/ProjectSpecificationsForm';
import TeamAssignmentForm from './components/TeamAssignmentForm';
import BudgetInitializationForm from './components/BudgetInitializationForm';
import ReviewConfirmationForm from './components/ReviewConfirmationForm';
import { clientService } from '../../services/clientService';
import { projectService } from '../../services/projectService';
import { draftProjectService, mapBorradorToFormData } from '../../services/draftProjectService';
import { useAuth } from '../../contexts/AuthContext';

const ProjectCreationAndSetup = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [draftId, setDraftId] = useState(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const autoSaveTimerRef = useRef(null);

  const [formData, setFormData] = useState({
    clientType: 'new',
    existingClientId: '',
    companyName: '',
    rfc: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    contractNumber: '',
    projectName: '',
    projectType: '',
    projectSector: '',
    projectAddress: '',
    city: '',
    state: '',
    postalCode: '',
    latitude: '',
    longitude: '',
    direccion: '',
    scopeDescription: '',
    totalArea: '',
    levels: '',
    responsiblePerson: '',
    architect: '',
    engineer: '',
    notificationPreferences: ['creation', 'stage-change'],
    teamNotes: '',
    currency: 'MXN',
    estimatedBudget: '',
    materialsPercentage: '40',
    laborPercentage: '35',
    equipmentPercentage: '15',
    contingencyPercentage: '10',
    anticipoPercentage: 0,
    estimatedStartDate: '',
    estimatedEndDate: '',
    budgetNotes: ''
  });

  const [errors, setErrors] = useState({});

  const steps = [
    {
      title: 'Información del Cliente',
      subtitle: 'Datos del cliente y contacto',
      component: ClientInformationForm
    },
    {
      title: 'Especificaciones',
      subtitle: 'Detalles del proyecto',
      component: ProjectSpecificationsForm
    },
    {
      title: 'Asignación de Equipo',
      subtitle: 'Responsables y roles',
      component: TeamAssignmentForm
    },
    {
      title: 'Presupuesto',
      subtitle: 'Configuración financiera',
      component: BudgetInitializationForm
    },
    {
      title: 'Revisión',
      subtitle: 'Confirmar y crear',
      component: ReviewConfirmationForm
    }
  ];

  // Load draft if draftId is in URL params
  useEffect(() => {
    const draftIdParam = searchParams?.get('draftId');
    const fromOportunidad = searchParams?.get('fromOportunidad');

    if (draftIdParam) {
      loadDraft(draftIdParam);
    } else if (fromOportunidad) {
      // Pre-fill form from oportunidad data passed via URL params
      const clientType = searchParams?.get('clientType') || 'new';
      const clienteId = searchParams?.get('clienteId') || '';
      const projectName = searchParams?.get('projectName') || '';
      const companyName = searchParams?.get('companyName') || '';
      const contactName = searchParams?.get('contactName') || '';

      setFormData(prev => ({
        ...prev,
        projectName,
        clientType,
        ...(clientType === 'existing' && clienteId
          ? {
              existingClientId: clienteId,
              companyName,
              contactName,
            }
          : {
              companyName,
            }),
      }));

      // If existing client, also load full client details
      if (clientType === 'existing' && clienteId) {
        clientService?.getClientById(clienteId)?.then((client) => {
          if (client) {
            setFormData(prev => ({
              ...prev,
              companyName: client?.companyName || companyName,
              rfc: client?.rfc || '',
              contactName: client?.contactName || contactName,
              contactEmail: client?.contactEmail || '',
              contactPhone: client?.contactPhone || '',
              address: client?.address || '',
            }));
          }
        })?.catch(err => console.error('Error loading client from oportunidad:', err));
      }
    }
  }, []);

  const loadDraft = async (id) => {
    try {
      const { data, error } = await draftProjectService?.getDraftById(id);
      if (!error && data) {
        setDraftId(id);
        setFormData(mapBorradorToFormData(data));
        setCurrentStep(data?.paso_actual || 0);
        setLastSaved(new Date(data?.updated_at));
      }
    } catch (err) {
      console.error('Error loading draft:', err);
    }
  };

  // Save draft (create or update)
  const saveDraft = useCallback(async (data, step) => {
    if (!user) return;
    setIsSavingDraft(true);
    try {
      if (draftId) {
        await draftProjectService?.updateDraft(draftId, data, user, step);
      } else {
        const { data: newDraft, error } = await draftProjectService?.createDraft(data, user, step);
        if (!error && newDraft?.id) {
          setDraftId(newDraft?.id);
        }
      }
      setLastSaved(new Date());
    } catch (err) {
      console.error('Error saving draft:', err);
    } finally {
      setIsSavingDraft(false);
    }
  }, [draftId, user]);

  // Auto-save every 60 seconds
  useEffect(() => {
    autoSaveTimerRef.current = setInterval(() => {
      saveDraft(formData, currentStep);
    }, 60000);
    return () => clearInterval(autoSaveTimerRef?.current);
  }, [formData, currentStep, saveDraft]);

  const handleFieldChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    if (errors?.[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const validateStep = (stepIndex) => {
    const newErrors = {};

    if (stepIndex === 0) {
      if (!formData?.clientType) newErrors.clientType = 'Seleccione el tipo de cliente';
      if (formData?.clientType === 'existing' && !formData?.existingClientId) {
        newErrors.existingClientId = 'Seleccione un cliente existente';
      }
      if (!formData?.companyName) newErrors.companyName = 'El nombre de la empresa es requerido';
      if (!formData?.contactName) newErrors.contactName = 'El nombre del contacto es requerido';
      if (!formData?.contactEmail) newErrors.contactEmail = 'El correo electrónico es requerido';
      if (!formData?.contactPhone) newErrors.contactPhone = 'El teléfono es requerido';
    }

    if (stepIndex === 1) {
      if (!formData?.projectName) newErrors.projectName = 'El nombre del proyecto es requerido';
      if (!formData?.projectType) newErrors.projectType = 'Seleccione el tipo de proyecto';
      if (!formData?.city) newErrors.city = 'La ciudad es requerida';
      if (!formData?.state) newErrors.state = 'El estado es requerido';
      if (!formData?.postalCode) newErrors.postalCode = 'El código postal es requerido';
      if (!formData?.scopeDescription) newErrors.scopeDescription = 'La descripción del alcance es requerida';
    }

    if (stepIndex === 2) {
      if (!formData?.responsiblePerson) newErrors.responsiblePerson = 'Seleccione el responsable principal';
    }

    if (stepIndex === 3) {
      // Moneda sigue siendo obligatoria
      if (!formData?.currency) newErrors.currency = 'Seleccione la moneda';
      
      // SE ELIMINARON LAS REGLAS OBLIGATORIAS DE:
      // estimatedBudget, estimatedStartDate y estimatedEndDate

      const totalPercentage = 
        (parseFloat(formData?.materialsPercentage) || 0) +
        (parseFloat(formData?.laborPercentage) || 0) +
        (parseFloat(formData?.equipmentPercentage) || 0) +
        (parseFloat(formData?.contingencyPercentage) || 0);

      if (totalPercentage !== 100) {
        newErrors.materialsPercentage = 'La suma de porcentajes debe ser 100%';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors)?.length === 0;
  };

  const handleNext = async () => {
    if (validateStep(currentStep)) {
      const nextStep = currentStep + 1;
      await saveDraft(formData, nextStep);
      if (currentStep < steps?.length - 1) {
        setCurrentStep(nextStep);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handlePrevious = async () => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1;
      await saveDraft(formData, prevStep);
      setCurrentStep(prevStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStepClick = (stepIndex) => {
    if (stepIndex <= currentStep) {
      setCurrentStep(stepIndex);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setIsSubmitting(true);

    try {
      let clientId = formData?.existingClientId;

      if (formData?.clientType === 'new') {
        const existingClient = await clientService?.checkClientByRfc(formData?.rfc);
        
        if (existingClient) {
          clientId = existingClient?.id;
        } else {
          const { data: newClient, error } = await clientService?.createClient({
            companyName: formData?.companyName,
            rfc: formData?.rfc,
            contactName: formData?.contactName,
            contactEmail: formData?.contactEmail,
            contactPhone: formData?.contactPhone,
            address: formData?.address
          });

          if (error) {
            setErrors({ submit: 'Error al crear el cliente. Por favor, intente nuevamente.' });
            setIsSubmitting(false);
            return;
          }
          clientId = newClient?.id;
        }
      } else if (formData?.clientType === 'existing' && formData?.existingClientId) {
        const { error: updateError } = await clientService?.updateClient(formData?.existingClientId, {
          companyName: formData?.companyName,
          rfc: formData?.rfc,
          contactName: formData?.contactName,
          contactEmail: formData?.contactEmail,
          contactPhone: formData?.contactPhone,
          address: formData?.address
        });

        if (updateError) {
          setErrors({ submit: 'Error al actualizar el cliente. Por favor, intente nuevamente.' });
          setIsSubmitting(false);
          return;
        }
      }

// =====================================================================
      // Si el presupuesto está vacío o es nulo, le enviamos un 0 numérico limpio
      const cleanBudget = formData?.estimatedBudget === '' || formData?.estimatedBudget === null 
        ? 0 
        : formData?.estimatedBudget;

      // Si las fechas están vacías, les enviamos null en lugar de un string vacío ''
      const cleanStartDate = formData?.estimatedStartDate === '' ? null : formData?.estimatedStartDate;
      const cleanEndDate = formData?.estimatedEndDate === '' ? null : formData?.estimatedEndDate;
      // =====================================================================
      // const { data: newProject, error: projectError } = await projectService?.createProject({
      //   ...formData,
      //   clientId
      // });

      const { data: newProject, error: projectError } = await projectService?.createProject({
        ...formData,
        estimatedBudget: cleanBudget,       // Sobrescribimos con el valor limpio
        estimatedStartDate: cleanStartDate, // Sobrescribimos con el valor limpio
        estimatedEndDate: cleanEndDate,     // Sobrescribimos con el valor limpio
        clientId
      });
      if (projectError) {
        setErrors({ submit: 'Error al crear el proyecto. Por favor, intente nuevamente.' });
        setIsSubmitting(false);
        return;
      }

      if (draftId) {
        await draftProjectService?.deleteDraft(draftId);
      }

      setIsSubmitting(false);
      navigate('/project-management-dashboard');
    } catch (error) {
      console.error('Error submitting project:', error);
      setErrors({ submit: 'Error al crear el proyecto. Por favor, intente nuevamente.' });
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (window.confirm('¿Está seguro de que desea cancelar? El borrador se guardará automáticamente.')) {
      await saveDraft(formData, currentStep);
      navigate('/project-management-dashboard');
    }
  };

  const handleLogout = () => {
    navigate('/');
  };

  const CurrentStepComponent = steps?.[currentStep]?.component;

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
        <MainHeader
          userName="Arq. María González"
          userRole="Gerente de Proyecto"
          userAvatar="https://randomuser.me/api/portraits/women/44.jpg"
          onLogout={handleLogout}
        />

        <main className="p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <NavigationBreadcrumb
              customItems={[
                { label: 'Inicio', path: '/' },
                { label: 'Dashboard', path: '/project-management-dashboard' },
                { label: 'Nuevo Proyecto', path: '/project-creation-and-setup' }
              ]}
            />

            <div className="mt-6 mb-8">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-2xl md:text-3xl lg:text-4xl font-heading font-bold text-foreground mb-2">
                    Crear Nuevo Proyecto
                  </h1>
                  <p className="text-sm md:text-base text-muted-foreground">
                    Complete el formulario para inicializar un nuevo proyecto arquitectónico
                  </p>
                </div>
                {lastSaved && (
                  <div className="flex items-center gap-2 px-3 py-2 bg-success/10 rounded-lg border border-success/20">
                    {isSavingDraft ? (
                      <Icon name="Loader2" size={16} className="text-success animate-spin" />
                    ) : (
                      <Icon name="Check" size={16} className="text-success" />
                    )}
                    <span className="text-xs md:text-sm text-success">
                      {isSavingDraft ? 'Guardando borrador...' : `Borrador guardado: ${lastSaved?.toLocaleTimeString('es-MX')}`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {errors?.submit && (
              <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                <p className="text-sm text-destructive">{errors?.submit}</p>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-1">
                <div className="sticky top-24 p-4 md:p-6 bg-card rounded-lg border border-border shadow-sm">
                  <ProgressIndicator
                    currentStep={currentStep}
                    steps={steps}
                    onStepClick={handleStepClick}
                  />
                </div>
              </div>

              <div className="lg:col-span-3">
                <div className="p-4 md:p-6 lg:p-8 bg-card rounded-lg border border-border shadow-sm">
                  <CurrentStepComponent
                    formData={formData}
                    errors={errors}
                    onChange={handleFieldChange}
                  />

                  <div className="mt-8 pt-6 border-t border-border">
                    <div className="flex flex-col sm:flex-row gap-3 justify-between">
                      <div className="flex gap-3">
                        <Button
                          variant="outline"
                          onClick={handleCancel}
                          iconName="X"
                          iconPosition="left"
                        >
                          Cancelar
                        </Button>

                        {currentStep > 0 && (
                          <Button
                            variant="secondary"
                            onClick={handlePrevious}
                            iconName="ChevronLeft"
                            iconPosition="left"
                          >
                            Anterior
                          </Button>
                        )}
                      </div>

                      <div>
                        {currentStep < steps?.length - 1 ? (
                          <Button
                            variant="default"
                            onClick={handleNext}
                            iconName="ChevronRight"
                            iconPosition="right"
                          >
                            Siguiente
                          </Button>
                        ) : (
                          <Button
                            variant="success"
                            onClick={handleSubmit}
                            loading={isSubmitting}
                            iconName="Check"
                            iconPosition="left"
                          >
                            {isSubmitting ? 'Creando Proyecto...' : 'Crear Proyecto'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
      <QuickActionToolbar />
    </div>
  );
};

export default ProjectCreationAndSetup;