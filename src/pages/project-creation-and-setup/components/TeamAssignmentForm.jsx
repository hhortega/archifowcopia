import React, { useState, useEffect } from 'react';

import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';
import { projectService } from '../../../services/projectService';

const TeamAssignmentForm = ({ formData, errors, onChange }) => {
  const [isLoadingUsuarios, setIsLoadingUsuarios] = useState(false);
  const [usuarios, setUsuarios] = useState([]);

  // Load usuarios from database
  useEffect(() => {
    const loadUsuarios = async () => {
      setIsLoadingUsuarios(true);
      try {
        const users = await projectService?.getUsuarios();
        setUsuarios(users || []);
      } catch (error) {
        console.error('Error loading usuarios:', error);
        setUsuarios([]);
      } finally {
        setIsLoadingUsuarios(false);
      }
    };

    loadUsuarios();
  }, []);

  const usuarioOptions = [
    { value: '', label: isLoadingUsuarios ? 'Cargando usuarios...' : 'Seleccionar responsable...' },
    ...usuarios?.map(user => ({
      value: user?.id,
      label: `${user?.nombre} - ${user?.rol?.nombre || 'Sin rol'}`
    }))
  ];

  const notificationOptions = [
    { id: 'creation', label: 'Creación de proyecto', value: 'creation' },
    { id: 'stage-change', label: 'Cambio de etapa', value: 'stage-change' },
    { id: 'budget-update', label: 'Actualización de presupuesto', value: 'budget-update' },
    { id: 'deadline', label: 'Fechas límite', value: 'deadline' }
  ];

  const handleNotificationChange = (value) => {
    const currentPreferences = formData?.notificationPreferences || [];
    const newPreferences = currentPreferences?.includes(value)
      ? currentPreferences?.filter(pref => pref !== value)
      : [...currentPreferences, value];
    onChange('notificationPreferences', newPreferences);
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground mb-4">
          Asignación de Equipo
        </h3>
        <p className="text-sm md:text-base text-muted-foreground mb-6">
          Asigne los responsables y defina los roles del equipo de trabajo para este proyecto.
        </p>
      </div>
      <Select
        label="Responsable Principal"
        description="Persona encargada de la gestión general del proyecto"
        required
        options={usuarioOptions}
        value={formData?.responsiblePerson}
        onChange={(value) => onChange('responsiblePerson', value)}
        error={errors?.responsiblePerson}
        disabled={isLoadingUsuarios}
      />
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          Notificaciones del Equipo
        </label>
        <p className="text-xs md:text-sm text-muted-foreground mb-3">
          Seleccione los eventos sobre los cuales el equipo recibirá notificaciones
        </p>
        <div className="space-y-2">
          {notificationOptions?.map((option) => (
            <Checkbox
              key={option?.id}
              id={option?.id}
              label={option?.label}
              checked={formData?.notificationPreferences?.includes(option?.value)}
              onChange={() => handleNotificationChange(option?.value)}
            />
          ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Notas del Equipo
        </label>
        <textarea
          placeholder="Agregue notas adicionales sobre la asignación del equipo, roles especiales, o consideraciones importantes..."
          rows={4}
          value={formData?.teamNotes}
          onChange={(e) => onChange('teamNotes', e?.target?.value)}
          className="
            w-full px-4 py-3 rounded-lg border border-input transition-all duration-250
            bg-background text-foreground
            focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent
            placeholder:text-muted-foreground
            disabled:opacity-50 disabled:cursor-not-allowed
            text-sm md:text-base
          "
        />
      </div>
    </div>
  );
};

export default TeamAssignmentForm;