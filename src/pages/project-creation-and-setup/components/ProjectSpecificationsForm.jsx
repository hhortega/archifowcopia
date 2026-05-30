import React, { useState, useEffect } from 'react';
import Input from '../../../components/ui/Input';
import Icon from '../../../components/AppIcon';
import Select from '../../../components/ui/Select';
import { projectService } from '../../../services/projectService';
import MapPickerModal from './MapPickerModal';

const ProjectSpecificationsForm = ({ formData, errors, onChange }) => {
  const [isLoadingTypes, setIsLoadingTypes] = useState(false);
  const [isLoadingSectors, setIsLoadingSectors] = useState(false);
  const [projectTypes, setProjectTypes] = useState([]);
  const [projectSectors, setProjectSectors] = useState([]);
  const [isMapOpen, setIsMapOpen] = useState(false);

  

  useEffect(() => {
    const loadProjectTypes = async () => {
      setIsLoadingTypes(true);
      try {
        const types = await projectService?.getProjectTypes();
        setProjectTypes(types || []);
      } catch (error) {
        console.error('Error loading project sectors:', error);
        setProjectTypes([]);
      } finally {
        setIsLoadingTypes(false);
      }
    };

    loadProjectTypes();
    
  }, []);

  const projectTypeOptions = [
    { value: '', label: isLoadingTypes ? 'Cargando tipos...' : 'Seleccionar tipo...' },
    ...projectTypes?.map(type => ({
      value: type?.id,
      label: type?.nombreTipo
    }))
  ];

  useEffect(() => {
    const loadProjectSectors = async () => {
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
    loadProjectSectors();
  }, []);

  const projectSectorsOptions = [
    { value: '', label: isLoadingSectors ? 'Cargando giro...' : 'Seleccionar giro...' },
    ...projectSectors?.map(type => ({
      value: type?.id,
      label: type?.nombreGiro
    }))
  ];


  const estadoAvanceOptions = [
    { value: '', label: 'Seleccionar estado de avance...' },
    { value: 'En Progreso', label: 'En Progreso' },
    { value: 'Pausado', label: 'Pausado' },
    { value: 'Completado', label: 'Completado' },
    { value: 'Cancelado', label: 'Cancelado' }
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground mb-4">
          Especificaciones del Proyecto
        </h3>
        <p className="text-sm md:text-base text-muted-foreground mb-6">
          Defina las características principales y ubicación del proyecto arquitectónico.
        </p>
      </div>
      <Input
        label="Nombre del Proyecto"
        type="text"
        placeholder="Ej: Torre Residencial Valle Oriente"
        required
        value={formData?.projectName}
        onChange={(e) => onChange('projectName', e?.target?.value)}
        error={errors?.projectName}
        description="Nombre descriptivo que identifique el proyecto"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Select
          label="Sector de Proyecto"
          required
          options={projectSectorsOptions}
          value={formData?.projectSector}
          onChange={(value) => onChange('projectSector', value)}
          error={errors?.projectSectors}
          disabled={isLoadingSectors}
        />
        <Select
          label="Tipo de Proyecto"
          required
          options={projectTypeOptions}
          value={formData?.projectType}
          onChange={(value) => onChange('projectType', value)}
          error={errors?.projectType}
          disabled={isLoadingTypes}
        />
      </div>
      <Input
        label="Número de Contrato"
        type="text"
        placeholder="Ej: CONT-2024-001"
        value={formData?.contractNumber}
        onChange={(e) => onChange('contractNumber', e?.target?.value)}
        error={errors?.contractNumber}
        description="Número de contrato del proyecto (opcional)"
      />
      {/* Ubicación del Proyecto - shown second */}
      <div className="space-y-4 p-4 md:p-6 bg-muted bg-opacity-50 rounded-lg border border-border">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Icon name="MapPin" size={20} className="text-primary" />
            <h4 className="text-base md:text-lg font-heading font-semibold text-foreground">
              Ubicación del Proyecto
            </h4>
          </div>
          <button
            type="button"
            onClick={() => setIsMapOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Icon name="Map" size={15} />
            Seleccionar en Mapa
          </button>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Indique la ubicación geográfica del proyecto.
        </p>
        <Input
          label="Dirección"
          type="text"
          placeholder="Ej: Av. Constitución 100, Col. Centro"
          value={formData?.direccion}
          onChange={(e) => {
            console.log("Nuevo valor direccion:", e.target.value);
            onChange('direccion', e.target.value);
          }}
          error={errors?.direccion}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Ciudad"
            type="text"
            placeholder="Ej: Monterrey"
            value={formData?.city}
            onChange={(e) => onChange('city', e?.target?.value)}
            error={errors?.city}
          />
          <Input
            label="Estado"
            type="text"
            placeholder="Ej: Nuevo León"
            value={formData?.state}
            onChange={(e) => onChange('state', e?.target?.value)}
            error={errors?.state}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Código Postal"
            type="text"
            placeholder="64000"
            value={formData?.postalCode}
            onChange={(e) => onChange('postalCode', e?.target?.value)}
            error={errors?.postalCode}
          />
          <Input
            label="Latitud"
            type="number"
            placeholder="25.6866"
            value={formData?.latitude}
            onChange={(e) => onChange('latitude', e?.target?.value)}
            error={errors?.latitude}
            description="Coordenada geográfica"
          />
          <Input
            label="Longitud"
            type="number"
            placeholder="-100.3161"
            value={formData?.longitude}
            onChange={(e) => onChange('longitude', e?.target?.value)}
            error={errors?.longitude}
            description="Coordenada geográfica"
          />
        </div>
      </div>
      {/* Áreas del Proyecto - shown first */}
      <div className="space-y-4 p-4 md:p-6 bg-muted bg-opacity-50 rounded-lg border border-border">
        <div className="flex items-center gap-2 mb-2">
          <Icon name="Maximize2" size={20} className="text-primary" />
          <h4 className="text-base md:text-lg font-heading font-semibold text-foreground">
            Áreas del Proyecto
          </h4>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Especifique las áreas del terreno y de construcción por separado.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Área del Terreno (m²)"
            type="number"
            placeholder="2000"
            value={formData?.areaTerreno}
            onChange={(e) => onChange('areaTerreno', e?.target?.value)}
            error={errors?.areaTerreno}
            description="Superficie total del terreno"
          />
          <Input
            label="Área de Construcción (m²)"
            type="number"
            placeholder="1500"
            value={formData?.areaConstruccion}
            onChange={(e) => onChange('areaConstruccion', e?.target?.value)}
            error={errors?.areaConstruccion}
            description="Superficie total construida"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Número de Niveles"
            type="number"
            placeholder="3"
            value={formData?.levels}
            onChange={(e) => onChange('levels', e?.target?.value)}
            error={errors?.levels}
            description="Número de niveles o pisos del proyecto"
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Descripción del Alcance <span className="text-error">*</span>
        </label>
        <textarea
          placeholder="Describa el alcance general del proyecto, objetivos principales y características especiales..."
          required
          rows={6}
          value={formData?.scopeDescription}
          onChange={(e) => onChange('scopeDescription', e?.target?.value)}
          className={`
            w-full px-4 py-3 rounded-lg border transition-all duration-250
            bg-background text-foreground
            ${errors?.scopeDescription ? 'border-error' : 'border-input'}
            focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent
            placeholder:text-muted-foreground
            disabled:opacity-50 disabled:cursor-not-allowed
            text-sm md:text-base
          `}
        />
        {errors?.scopeDescription && (
          <p className="mt-1 text-xs md:text-sm text-error">{errors?.scopeDescription}</p>
        )}
      </div>
      <MapPickerModal
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        onConfirm={(locationData) => {
          console.log(locationData?.direccion || '');
          onChange('city', locationData?.city);
          onChange('state', locationData?.state);
          onChange('postalCode', locationData?.postalCode);
          onChange('latitude', locationData?.latitude);
          onChange('longitude', locationData?.longitude);
          onChange('direccion', locationData?.direccion || '');
        }}
        initialLat={formData?.latitude}
        initialLng={formData?.longitude}
      />
    </div>
  );
};

export default ProjectSpecificationsForm;