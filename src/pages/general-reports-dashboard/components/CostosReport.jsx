import React from 'react';
import Icon from '../../../components/AppIcon';

const CostosReport = ({ projectName, dateRange, stage, responsible }) => {
  const mockData = {
    estimatedBudget: 5000000,
    actualCost: 4250000,
    difference: 750000,
    percentageSpent: 85,
    concepts: [
      { name: 'Materiales', estimated: 2000000, actual: 1850000, variance: 150000 },
      { name: 'Mano de Obra', estimated: 1500000, actual: 1400000, variance: 100000 },
      { name: 'Equipo y Maquinaria', estimated: 800000, actual: 700000, variance: 100000 },
      { name: 'Subcontratos', estimated: 500000, actual: 200000, variance: 300000 },
      { name: 'Gastos Indirectos', estimated: 200000, actual: 100000, variance: 100000 }
    ]
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-2xl font-bold text-foreground mb-2">Reporte de Costos</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
          <div>
            <span className="text-muted-foreground">Proyecto:</span>
            <p className="font-semibold text-foreground">{projectName}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Responsable:</span>
            <p className="font-semibold text-foreground">{responsible}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Etapa:</span>
            <p className="font-semibold text-foreground">{stage}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Periodo:</span>
            <p className="font-semibold text-foreground">
              {dateRange?.start && dateRange?.end ? `${dateRange?.start} - ${dateRange?.end}` : 'Todo el periodo'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-primary bg-opacity-10 border border-primary rounded-lg p-6">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2 text-white">
            <Icon name="DollarSign" size={18} className="text-primary" />
            Presupuesto Estimado
          </h3>
          <p className="text-2xl font-bold text-[rgba(181,186,186,1)]">
            ${mockData?.estimatedBudget?.toLocaleString()}
          </p>
        </div>

        <div className="bg-warning bg-opacity-10 border border-warning rounded-lg p-6">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2 text-white">
            <Icon name="TrendingUp" size={18} className="text-warning" />
            Costo Real Acumulado
          </h3>
          <p className="text-2xl font-bold text-[rgba(181,186,186,1)]">
            ${mockData?.actualCost?.toLocaleString()}
          </p>
        </div>

        <div className="bg-success bg-opacity-10 border border-success rounded-lg p-6">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2 text-white">
            <Icon name="CheckCircle2" size={18} className="text-success" />
            Diferencia
          </h3>
          <p className="text-2xl font-bold text-[rgba(181,186,186,1)]">
            ${mockData?.difference?.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="bg-muted bg-opacity-30 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="PieChart" size={20} className="text-primary" />
          Porcentaje Ejecutado del Presupuesto
        </h3>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="w-full bg-muted rounded-full h-6">
              <div 
                className="bg-warning h-6 rounded-full flex items-center justify-center text-xs font-semibold text-warning-foreground"
                style={{ width: `${mockData?.percentageSpent}%` }}
              >
                {mockData?.percentageSpent}%
              </div>
            </div>
          </div>
          <span className="text-2xl font-bold text-warning">{mockData?.percentageSpent}%</span>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="FileText" size={20} className="text-primary" />
          Conceptos Registrados en Catálogo
        </h3>
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted bg-opacity-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Concepto</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-muted-foreground">Estimado</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-muted-foreground">Real</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-muted-foreground">Variación</th>
                <th className="text-center px-4 py-3 text-sm font-medium text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody>
              {mockData?.concepts?.map((concept, index) => (
                <tr key={index} className="border-t border-border">
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{concept?.name}</td>
                  <td className="px-4 py-3 text-sm text-right text-foreground">
                    ${concept?.estimated?.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-foreground">
                    ${concept?.actual?.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-success font-semibold">
                    ${concept?.variance?.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Icon name="TrendingDown" size={18} className="text-success inline" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="BarChart3" size={20} className="text-primary" />
          Resumen Comparativo
        </h3>
        <div className="space-y-4">
          {mockData?.concepts?.map((concept, index) => (
            <div key={index}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">{concept?.name}</span>
                <span className="text-sm text-muted-foreground">
                  {((concept?.actual / concept?.estimated) * 100)?.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-3">
                <div 
                  className="bg-primary h-3 rounded-full"
                  style={{ width: `${(concept?.actual / concept?.estimated) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CostosReport;