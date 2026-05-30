import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { projectService } from '../../../services/projectService';

const NewSubproyectoModal = ({ isOpen, onClose, onSave, parentProject, isSaving, projects }) => {
  const [form, setForm] = useState({
    nombreSubproyecto: '',
    sector: '',
    tipo: '',
    descripcion: '',
    presupuestoInicial: '',
    fechaInicioEstimada: '',
    fechaFinalizacionEstimada: '',
    selectedProyectoId: '',
  });
  const [errors, setErrors] = useState({});

  const [isLoadingTypes, setIsLoadingTypes] = useState(false);
  const [isLoadingSectors, setIsLoadingSectors] = useState(false);
  const [projectTypes, setProjectTypes] = useState([]);
  const [projectSectors, setProjectSectors] = useState([]);

  useEffect(() => {
    if (!isOpen) return;
    const loadTypes = async () => {
      setIsLoadingTypes(true);
      try {
        const types = await projectService?.getProjectTypes();
        setProjectTypes(types || []);
      } catch (error) {
        console.error('Error loading project types:', error);
        setProjectTypes([]);
      } finally {
        setIsLoadingTypes(false);
      }
    };
    const loadSectors = async () => {
      setIsLoadingSectors(true);
      try {
        const sectors = await projectService?.getProjectSectors();
        setProjectSectors(sectors || []);
      } catch (error) {
        console.error('Error loading project sectors:', error);
        setProjectSectors([]);
      } finally {
        setIsLoadingSectors(false);
      }
    };
    loadTypes();
    loadSectors();
  }, [isOpen]);

  const projectTypeOptions = [
    { value: '', label: isLoadingTypes ? 'Cargando tipos...' : 'Seleccionar tipo...' },
    ...projectTypes?.map(type => ({
      value: type?.id,
      label: type?.nombreTipo
    }))
  ];

  const projectSectorOptions = [
    { value: '', label: isLoadingSectors ? 'Cargando giro...' : 'Seleccionar giro...' },
    ...projectSectors?.map(sector => ({
      value: sector?.id,
      label: sector?.nombreGiro
    }))
  ];

  if (!isOpen) return null;

  // When opened from list view (no parentProject), user must pick a project
  const isListMode = !parentProject && Array.isArray(projects);

  // Resolve the display project (either passed in or selected from dropdown)
  const resolvedProject = parentProject || (isListMode ? projects?.find(p => p?.id === form?.selectedProyectoId) : null);

  console.log("resolvedProject:", resolvedProject);
  console.log("presupuestoEstimado:", resolvedProject?.presupuesto?.presupuestoEstimado);

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors?.[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form?.nombreSubproyecto?.trim()) newErrors.nombreSubproyecto = 'El nombre del subproyecto es requerido';
    if (isListMode && !form?.selectedProyectoId) newErrors.selectedProyectoId = 'Debes seleccionar un proyecto';
    return newErrors;
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors)?.length > 0) {
      setErrors(validationErrors);
      return;
    }
    const { selectedProyectoId, ...rest } = form;
    const targetProjectId = isListMode ? selectedProyectoId : null;
    const targetProject = resolvedProject;

    // Build payload with inherited fields from parent project
    const payload = {
      ...rest,
      // Inherited from parent
      clienteId: targetProject?.clienteId || targetProject?.cliente?.id || null,
      usuarioId: targetProject?.usuarioId || targetProject?.usuario?.id || null,
      direccion: targetProject?.direccion || null,
      ciudad: targetProject?.ciudad || null,
      estado: targetProject?.estadoUbicacion || targetProject?.estado || null,
      areaTerrenoM2: targetProject?.areaTerrenoM2 || null,
      areaConstruccionM2: targetProject?.areaConstruccionM2 || null,
      latitud: targetProject?.latitud || null,
      longitud: targetProject?.longitud || null,
      codigoPostal: targetProject?.codigoPostal || null,
    };

    onSave(payload, targetProjectId);
  };

  const handleClose = () => {
    setForm({ nombreSubproyecto: '', sector: '', tipo: '', descripcion: '', presupuestoInicial: '', fechaInicioEstimada: '', fechaFinalizacionEstimada: '', selectedProyectoId: '' });
    setErrors({});
    onClose();
  };

  const formatCurrency = (val) => {
    if (!val) return '—';
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })?.format(val);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
      <div className="relative bg-card border border-border rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Icon name="GitBranch" size={20} className="text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Nuevo Subproyecto</h2>
              <p className="text-sm text-muted-foreground">
                {resolvedProject ? `Vinculado a: ${resolvedProject?.name || resolvedProject?.nombreProyecto}` : 'Selecciona un proyecto para vincular'}
              </p>
            </div>
          </div>
          <button onClick={handleClose} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <Icon name="X" size={20} className="text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Project selector (list mode only) */}
          {isListMode && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Proyecto Principal <span className="text-error">*</span>
              </label>
              <select
                value={form?.selectedProyectoId}
                onChange={(e) => handleChange('selectedProyectoId', e?.target?.value)}
                className={`w-full px-3 py-2 text-sm bg-background border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors?.selectedProyectoId ? 'border-error' : 'border-border'
                }`}
              >
                <option value="">Selecciona un proyecto...</option>
                {projects?.map(p => (
                  <option key={p?.id} value={p?.id}>{p?.nombreProyecto}</option>
                ))}
              </select>
              {errors?.selectedProyectoId && (
                <p className="text-xs text-error mt-1">{errors?.selectedProyectoId}</p>
              )}
            </div>
          )}

          {/* Inherited Info - Read Only */}
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Icon name="Lock" size={14} />
              Información Heredada del Proyecto Principal
            </h3>
            <div className="bg-muted/40 rounded-lg p-4 space-y-3 border border-border/50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Cliente</p>
                  <p className="text-sm font-medium text-foreground">{resolvedProject?.client || resolvedProject?.cliente?.companyName || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Responsable</p>
                  <p className="text-sm font-medium text-foreground">{resolvedProject?.responsible || resolvedProject?.usuario?.nombre || '—'}</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Ubicación del Proyecto</p>
                <p className="text-sm font-medium text-foreground">{resolvedProject?.location || (resolvedProject?.ciudad ? `${resolvedProject?.ciudad}, ${resolvedProject?.estado}` : '—')}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Área de Terreno (m²)</p>
                  <p className="text-sm font-medium text-foreground">
                    {resolvedProject?.areaTerrenoM2 ? `${resolvedProject?.areaTerrenoM2} m²` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Área de Construcción (m²)</p>
                  <p className="text-sm font-medium text-foreground">
                    {resolvedProject?.areaConstruccionM2 ? `${resolvedProject?.areaConstruccionM2} m²` : '—'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Presupuesto Inicial (Proyecto)</p>
                  <p className="text-sm font-medium text-foreground">
                    {formatCurrency(
                      resolvedProject?.presupuesto?.presupuestoEstimado ||
                      resolvedProject?.presupuestoEstimado
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Subproject Specific Fields */}
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Icon name="Edit3" size={14} />
              Información del Subproyecto
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Nombre del Subproyecto <span className="text-error">*</span>
                </label>
                <Input
                  type="text"
                  value={form?.nombreSubproyecto}
                  onChange={(e) => handleChange('nombreSubproyecto', e?.target?.value)}
                  placeholder="Ej. Torre A - Fase 1"
                  className={errors?.nombreSubproyecto ? 'border-error' : ''}
                />
                {errors?.nombreSubproyecto && (
                  <p className="text-xs text-error mt-1">{errors?.nombreSubproyecto}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Sector de Proyecto"
                  options={projectSectorOptions}
                  value={form?.sector}
                  onChange={(value) => handleChange('sector', value)}
                  disabled={isLoadingSectors}
                />
                <Select
                  label="Tipo de Proyecto"
                  options={projectTypeOptions}
                  value={form?.tipo}
                  onChange={(value) => handleChange('tipo', value)}
                  disabled={isLoadingTypes}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Descripción</label>
                <textarea
                  value={form?.descripcion}
                  onChange={(e) => handleChange('descripcion', e?.target?.value)}
                  placeholder="Descripción del subproyecto..."
                  rows={3}
                  className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Presupuesto Inicial (MXN)</label>
                  <Input
                    type="number"
                    value={form?.presupuestoInicial}
                    onChange={(e) => handleChange('presupuestoInicial', e?.target?.value)}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Fecha de Inicio Estimada</label>
                  <Input
                    type="date"
                    value={form?.fechaInicioEstimada}
                    onChange={(e) => handleChange('fechaInicioEstimada', e?.target?.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Fecha de Finalización Estimada</label>
                  <Input
                    type="date"
                    value={form?.fechaFinalizacionEstimada}
                    onChange={(e) => handleChange('fechaFinalizacionEstimada', e?.target?.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
            >
              {isSaving ? (
                <span className="flex items-center gap-2">
                  <Icon name="Loader2" size={16} className="animate-spin" />
                  Guardando...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Icon name="GitBranch" size={16} />
                  Crear Subproyecto
                </span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewSubproyectoModal;
