import React from 'react';
import Icon from '../../../components/AppIcon';

const SupervisionPersonalReport = ({ projectName, dateRange, stage, responsible }) => {
  const mockData = {
    totalPersonal: 24,
    supervisionRecords: 18,
    incidents: 3,
    staff: [
      { name: 'Juan Pérez', role: 'Maestro Albañil', daysWorked: 22, status: 'Activo' },
      { name: 'Pedro Sánchez', role: 'Electricista', daysWorked: 20, status: 'Activo' },
      { name: 'Luis Ramírez', role: 'Plomero', daysWorked: 18, status: 'Activo' },
      { name: 'Miguel Torres', role: 'Carpintero', daysWorked: 21, status: 'Activo' }
    ],
    observations: [
      { date: '2026-02-15', description: 'Personal cumple con medidas de seguridad', type: 'Positivo' },
      { date: '2026-02-12', description: 'Retraso en entrega de herramientas', type: 'Atención' },
      { date: '2026-02-10', description: 'Excelente coordinación en instalaciones', type: 'Positivo' }
    ]
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-2xl font-bold text-foreground mb-2">Reporte de Supervisión de Personal</h2>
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
            <Icon name="Users" size={18} className="text-primary" />
            Total Personal
          </h3>
          <p className="text-3xl font-bold text-[rgba(181,186,186,1)]">{mockData?.totalPersonal}</p>
        </div>

        <div className="bg-success bg-opacity-10 border border-success rounded-lg p-6">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2 text-white">
            <Icon name="ClipboardCheck" size={18} className="text-success" />
            Registros de Supervisión
          </h3>
          <p className="text-3xl font-bold text-[rgba(181,186,186,1)]">{mockData?.supervisionRecords}</p>
        </div>

        <div className="bg-warning bg-opacity-10 border border-warning rounded-lg p-6">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2 text-white">
            <Icon name="AlertTriangle" size={18} className="text-warning" />
            Incidencias
          </h3>
          <p className="text-3xl font-bold text-[rgba(181,186,186,1)]">{mockData?.incidents}</p>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="Users" size={20} className="text-primary" />
          Personal Asignado
        </h3>
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted bg-opacity-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Nombre</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Rol</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Días Trabajados</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody>
              {mockData?.staff?.map((person, index) => (
                <tr key={index} className="border-t border-border">
                  <td className="px-4 py-3 text-sm text-foreground">{person?.name}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{person?.role}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{person?.daysWorked}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-success bg-opacity-20 text-success">
                      {person?.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="MessageSquare" size={20} className="text-primary" />
          Observaciones
        </h3>
        <div className="space-y-3">
          {mockData?.observations?.map((obs, index) => (
            <div key={index} className="bg-card border border-border rounded-lg p-4 flex items-start gap-3">
              <Icon 
                name={obs?.type === 'Positivo' ? 'CheckCircle2' : 'AlertCircle'} 
                size={20} 
                className={obs?.type === 'Positivo' ? 'text-success' : 'text-warning'} 
              />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-muted-foreground">{obs?.date}</span>
                  <span className={`text-xs font-medium ${
                    obs?.type === 'Positivo' ? 'text-success' : 'text-warning'
                  }`}>
                    {obs?.type}
                  </span>
                </div>
                <p className="text-sm text-foreground">{obs?.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SupervisionPersonalReport;