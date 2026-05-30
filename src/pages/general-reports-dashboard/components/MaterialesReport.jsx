import React from 'react';
import Icon from '../../../components/AppIcon';

const MaterialesReport = ({ projectName, dateRange, stage, responsible }) => {
  const mockData = {
    totalMaterials: 45,
    delivered: 32,
    pending: 13,
    materials: [
      { name: 'Cemento Portland', quantity: 500, unit: 'Bultos', status: 'Entregado', supplier: 'Cementos del Norte' },
      { name: 'Varilla 3/8"', quantity: 2000, unit: 'Kg', status: 'Entregado', supplier: 'Aceros Monterrey' },
      { name: 'Block 15x20x40', quantity: 8000, unit: 'Piezas', status: 'Solicitado', supplier: 'Blocks del Bajío' },
      { name: 'Arena', quantity: 50, unit: 'M³', status: 'Entregado', supplier: 'Materiales Pérez' },
      { name: 'Grava', quantity: 40, unit: 'M³', status: 'Solicitado', supplier: 'Materiales Pérez' }
    ],
    quotations: [
      { material: 'Pintura vinílica', supplier: 'Pinturas Premium', amount: 45000, status: 'Aprobada' },
      { material: 'Tubería PVC', supplier: 'Plomería Industrial', amount: 28000, status: 'Pendiente' },
      { material: 'Cable eléctrico', supplier: 'Eléctricos del Norte', amount: 62000, status: 'Aprobada' }
    ]
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-2xl font-bold text-foreground mb-2">Reporte de Materiales</h2>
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
            <Icon name="Package" size={18} className="text-primary" />
            Total Materiales
          </h3>
          <p className="text-3xl font-bold text-[rgba(181,186,186,1)]">{mockData?.totalMaterials}</p>
        </div>

        <div className="bg-success bg-opacity-10 border border-success rounded-lg p-6">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2 text-white">
            <Icon name="CheckCircle2" size={18} className="text-success" />
            Entregados
          </h3>
          <p className="text-3xl font-bold text-[rgba(181,186,186,1)]">{mockData?.delivered}</p>
        </div>

        <div className="bg-warning bg-opacity-10 border border-warning rounded-lg p-6">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2 text-white">
            <Icon name="Clock" size={18} className="text-warning" />
            Pendientes
          </h3>
          <p className="text-3xl font-bold text-[rgba(181,186,186,1)]">{mockData?.pending}</p>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="Package" size={20} className="text-primary" />
          Materiales Solicitados
        </h3>
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted bg-opacity-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Material</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Cantidad</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Estatus</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Proveedor</th>
              </tr>
            </thead>
            <tbody>
              {mockData?.materials?.map((material, index) => (
                <tr key={index} className="border-t border-border">
                  <td className="px-4 py-3 text-sm text-foreground">{material?.name}</td>
                  <td className="px-4 py-3 text-sm text-foreground">
                    {material?.quantity} {material?.unit}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      material?.status === 'Entregado' 
                        ? 'bg-success bg-opacity-20 text-success' :'bg-warning bg-opacity-20 text-warning'
                    }`}>
                      {material?.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground">{material?.supplier}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="FileText" size={20} className="text-primary" />
          Cotizaciones Registradas
        </h3>
        <div className="space-y-3">
          {mockData?.quotations?.map((quote, index) => (
            <div key={index} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="font-semibold text-foreground">{quote?.material}</p>
                  <p className="text-sm text-muted-foreground mt-1">{quote?.supplier}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-primary">
                    ${quote?.amount?.toLocaleString()}
                  </p>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mt-1 ${
                    quote?.status === 'Aprobada' ?'bg-success bg-opacity-20 text-success' :'bg-warning bg-opacity-20 text-warning'
                  }`}>
                    {quote?.status}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MaterialesReport;