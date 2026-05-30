import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const SubproyectosTable = ({ subproyectos, proyectos }) => {
  const navigate = useNavigate();
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const getAvanceColor = (avance) => {
    const avanceMap = {
      'En Progreso': 'bg-blue-500 text-white',
      'Pausado': 'bg-yellow-500 text-white',
      'Completado': 'bg-green-600 text-white',
      'Cancelado': 'bg-red-500 text-white',
    };
    return avanceMap?.[avance] || 'bg-muted text-muted-foreground';
  };

  const getStageColor = (stage) => {
    const stageMap = {
      'Anteproyecto': 'bg-accent bg-opacity-20 text-white',
      'Proyecto Ejecutivo': 'bg-primary bg-opacity-20 text-white',
      'Ejecución': 'bg-warning bg-opacity-20 text-white',
      'Supervisión': 'bg-secondary bg-opacity-20 text-white',
      'Cierre': 'bg-success bg-opacity-20 text-white',
    };
    return stageMap?.[stage] || 'bg-muted text-muted-foreground';
  };

  const getBudgetStatusIcon = (budgetEstimated) => {
    if (!budgetEstimated || budgetEstimated === 0) return { icon: 'AlertCircle', color: 'text-muted-foreground' };
    return { icon: 'CheckCircle2', color: 'text-success' };
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig?.key === key && sortConfig?.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const handleRowClick = (projectId) => {
    navigate(`/comprehensive-project-detail-management?id=${projectId}`);
  };

  const getProyectoPrincipalNombre = (subproyecto) => {
    const parentId = subproyecto?.subproyecto;
    if (!parentId) return '—';
    const parent = proyectos?.find(p => p?.id === parentId);
    return parent?.nombreProyecto || '—';
  };

  const sortedSubproyectos = React.useMemo(() => {
    if (!sortConfig?.key) return subproyectos || [];
    return [...(subproyectos || [])]?.sort((a, b) => {
      if (a?.[sortConfig?.key] < b?.[sortConfig?.key]) return sortConfig?.direction === 'asc' ? -1 : 1;
      if (a?.[sortConfig?.key] > b?.[sortConfig?.key]) return sortConfig?.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [subproyectos, sortConfig]);

  const SortIcon = ({ columnKey }) => {
    if (sortConfig?.key !== columnKey) {
      return <Icon name="ChevronsUpDown" size={14} className="text-muted-foreground" />;
    }
    return (
      <Icon
        name={sortConfig?.direction === 'asc' ? 'ChevronUp' : 'ChevronDown'}
        size={14}
        className="text-primary"
      />
    );
  };

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="bg-muted bg-opacity-50">
            <tr>
              <th
                className="text-left px-4 py-3 text-xs md:text-sm font-medium text-muted-foreground cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('nombreProyecto')}
              >
                <div className="flex items-center gap-2">
                  Subproyecto
                  <SortIcon columnKey="nombreProyecto" />
                </div>
              </th>
              <th
                className="text-left px-4 py-3 text-xs md:text-sm font-medium text-muted-foreground cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('subproyecto')}
              >
                <div className="flex items-center gap-2">
                  Proyecto Principal
                  <SortIcon columnKey="subproyecto" />
                </div>
              </th>
              <th
                className="text-left px-4 py-3 text-xs md:text-sm font-medium text-muted-foreground cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('etapaInicial')}
              >
                <div className="flex items-center gap-2">
                  Etapa
                  <SortIcon columnKey="etapaInicial" />
                </div>
              </th>
              <th
                className="text-left px-4 py-3 text-xs md:text-sm font-medium text-muted-foreground cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('usuario')}
              >
                <div className="flex items-center gap-2">
                  Responsable
                  <SortIcon columnKey="usuario" />
                </div>
              </th>
              <th
                className="text-left px-4 py-3 text-xs md:text-sm font-medium text-muted-foreground cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('progreso')}
              >
                <div className="flex items-center gap-2">
                  Progreso
                  <SortIcon columnKey="progreso" />
                </div>
              </th>
              <th className="text-left px-4 py-3 text-xs md:text-sm font-medium text-muted-foreground">
                Presupuesto
              </th>
              <th
                className="text-left px-4 py-3 text-xs md:text-sm font-medium text-muted-foreground cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('fechaFinEstimado')}
              >
                <div className="flex items-center gap-2">
                  Fecha Fin
                  <SortIcon columnKey="fechaFinEstimado" />
                </div>
              </th>
              <th className="text-left px-4 py-3 text-xs md:text-sm font-medium text-muted-foreground">
                Estatus
              </th>
              <th className="text-center px-4 py-3 text-xs md:text-sm font-medium text-muted-foreground">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedSubproyectos?.map((sub) => {
              const budgetStatus = getBudgetStatusIcon(sub?.presupuesto?.presupuestoEstimado || 0);
              const progress = sub?.progreso ? parseFloat(sub?.progreso) : 0;
              const proyectoPrincipal = getProyectoPrincipalNombre(sub);

              return (
                <tr
                  key={sub?.id}
                  className="hover:bg-muted hover:bg-opacity-30 transition-colors cursor-pointer"
                  onClick={() => handleRowClick(sub?.id)}
                >
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span className="text-sm md:text-base font-medium text-foreground">
                        {sub?.nombreProyecto || 'Sin nombre'}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {sub?.cliente?.companyName || 'Sin cliente'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-foreground font-medium">
                      {proyectoPrincipal}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${getStageColor(sub?.etapaInicial)}`}>
                      {sub?.etapaInicial || 'Sin etapa'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center w-8 h-8 bg-primary bg-opacity-10 rounded-full text-xs font-medium text-primary">
                        {sub?.usuario?.nombre?.split(' ')?.map(n => n?.[0])?.join('')?.toUpperCase() || 'NA'}
                      </div>
                      <span className="text-sm text-foreground hidden lg:inline">
                        {sub?.usuario?.nombre || 'Sin responsable'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs md:text-sm font-medium text-foreground">
                        {progress?.toFixed(0)}%
                      </span>
                      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-250"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Icon name={budgetStatus?.icon} size={16} className={budgetStatus?.color} />
                      <span className="text-xs md:text-sm text-foreground">
                        ${(sub?.presupuesto?.presupuestoEstimado || 0)?.toLocaleString('es-ES')}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs md:text-sm text-foreground">
                      {sub?.fechaFinEstimado
                        ? new Date(sub?.fechaFinEstimado)?.toLocaleDateString('es-ES', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Sin fecha'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${getAvanceColor(sub?.estadoAvance)}`}>
                      {sub?.estadoAvance || 'En Progreso'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        iconName="Eye"
                        iconSize={16}
                        onClick={(e) => {
                          e?.stopPropagation();
                          handleRowClick(sub?.id);
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        iconName="Edit"
                        iconSize={16}
                        onClick={(e) => {
                          e?.stopPropagation();
                          handleRowClick(sub?.id);
                        }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {(!subproyectos || subproyectos?.length === 0) && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Icon name="FolderOpen" size={48} className="text-muted-foreground mb-4" />
          <p className="text-lg font-medium text-foreground mb-2">No hay subproyectos registrados</p>
          <p className="text-sm text-muted-foreground">Los subproyectos aparecerán aquí una vez creados</p>
        </div>
      )}
    </div>
  );
};

export default SubproyectosTable;
