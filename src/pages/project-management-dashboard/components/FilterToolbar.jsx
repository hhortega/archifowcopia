import React, { useState, useMemo } from 'react';

import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';

const FilterToolbar = ({ onFilterChange, onSaveFilter, savedFilters = [], projects = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStage, setSelectedStage] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedResponsible, setSelectedResponsible] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [showAdvanced, setShowAdvanced] = useState(false);

  const stageOptions = [
    { value: '', label: 'Todas las etapas' },
    { value: 'Anteproyecto', label: 'Anteproyecto' },
    { value: 'Proyecto Ejecutivo', label: 'Proyecto Ejecutivo' },
    { value: 'Ejecución', label: 'Ejecución' },
    { value: 'Supervisión', label: 'Supervisión' },
    { value: 'Cierre', label: 'Cierre' },
    { value: 'Planificación', label: 'Planificación' }
  ];

  const statusOptions = [
    { value: '', label: 'Todos los estatus' },
    { value: 'En Progreso', label: 'En Progreso' },
    { value: 'Pausado', label: 'Pausado' },
    { value: 'Completado', label: 'Completado' },
    { value: 'Cancelado', label: 'Cancelado' }
  ];

  // Build responsible options dynamically from real project data
  const responsibleOptions = React.useMemo(() => {
    const names = new Set();
    projects?.forEach(p => {
      if (p?.usuario?.nombre) names?.add(p?.usuario?.nombre);
    });
    return [
      { value: '', label: 'Todos los responsables' },
      ...[...names]?.sort()?.map(name => ({ value: name, label: name }))
    ];
  }, [projects]);

  const buildFilters = (search, stage, status, responsible, range) => ({
    search,
    stage,
    status,
    responsible,
    dateRange: range
  });

  const handleSearchChange = (e) => {
    const value = e?.target?.value;
    setSearchTerm(value);
    onFilterChange(buildFilters(value, selectedStage, selectedStatus, selectedResponsible, dateRange));
  };

  const handleStageChange = (value) => {
    setSelectedStage(value);
    onFilterChange(buildFilters(searchTerm, value, selectedStatus, selectedResponsible, dateRange));
  };

  const handleStatusChange = (value) => {
    setSelectedStatus(value);
    onFilterChange(buildFilters(searchTerm, selectedStage, value, selectedResponsible, dateRange));
  };

  const handleResponsibleChange = (value) => {
    setSelectedResponsible(value);
    onFilterChange(buildFilters(searchTerm, selectedStage, selectedStatus, value, dateRange));
  };

  const handleApplyFilters = () => {
    onFilterChange(buildFilters(searchTerm, selectedStage, selectedStatus, selectedResponsible, dateRange));
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedStage('');
    setSelectedStatus('');
    setSelectedResponsible('');
    setDateRange({ start: '', end: '' });
    onFilterChange({});
  };

  const handleSaveCurrentFilter = () => {
    const filterName = prompt('Nombre del filtro guardado:');
    if (filterName) {
      onSaveFilter({
        name: filterName,
        filters: buildFilters(searchTerm, selectedStage, selectedStatus, selectedResponsible, dateRange)
      });
    }
  };

  return (
    <div className="bg-card border border-border rounded-lg p-4 md:p-5 lg:p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <Input
            type="search"
            placeholder="Buscar proyectos por nombre o cliente..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full"
          />
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            variant="outline"
            iconName={showAdvanced ? 'ChevronUp' : 'ChevronDown'}
            iconPosition="right"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            Filtros Avanzados
          </Button>
          {/*
          <Button
            variant="default"
            iconName="Search"
            iconPosition="left"
            onClick={handleApplyFilters}
          >
            Buscar
          </Button>
          */}
        </div>
      </div>
      {showAdvanced && (
        <div className="pt-4 border-t border-border space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/*
            <Select
              label="Etapa del Proyecto"
              options={stageOptions}
              value={selectedStage}
              onChange={handleStageChange}
            />
            */}
            <Select
              label="Estatus"
              options={statusOptions}
              value={selectedStatus}
              onChange={handleStatusChange}
            />

            <Select
              label="Responsable"
              options={responsibleOptions}
              value={selectedResponsible}
              onChange={handleResponsibleChange}
              searchable
            />

          </div>
          
          {/*
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              type="date"
              label="Fecha de Inicio"
              value={dateRange?.start}
              onChange={(e) => {
                const newRange = { ...dateRange, start: e?.target?.value };
                setDateRange(newRange);
                onFilterChange(buildFilters(searchTerm, selectedStage, selectedStatus, selectedResponsible, newRange));
              }}
            />
            <Input
              type="date"
              label="Fecha de Fin"
              value={dateRange?.end}
              onChange={(e) => {
                const newRange = { ...dateRange, end: e?.target?.value };
                setDateRange(newRange);
                onFilterChange(buildFilters(searchTerm, selectedStage, selectedStatus, selectedResponsible, newRange));
              }}
            />
          </div>
          */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {/*
            <Button
              variant="outline"
              size="sm"
              iconName="Save"
              iconPosition="left"
              onClick={handleSaveCurrentFilter}
            >
              Guardar Filtro
            </Button>
            */}
            <Button
              variant="ghost"
              size="sm"
              iconName="X"
              iconPosition="left"
              onClick={handleClearFilters}
            >
              Limpiar Filtros
            </Button>
            {savedFilters?.length > 0 && (
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-xs md:text-sm text-muted-foreground">
                  Filtros guardados:
                </span>
                {savedFilters?.map((filter, index) => (
                  <Button
                    key={index}
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const f = filter?.filters;
                      setSearchTerm(f?.search || '');
                      setSelectedStage(f?.stage || '');
                      setSelectedStatus(f?.status || '');
                      setSelectedResponsible(f?.responsible || '');
                      setDateRange(f?.dateRange || { start: '', end: '' });
                      onFilterChange(f || {});
                    }}
                  >
                    {filter?.name}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FilterToolbar;