import React from 'react';
import Icon from '../../../components/AppIcon';

const ProgramaObraReport = ({ projectName, dateRange, stage, responsible }) => {
  const mockData = {
    totalActivities: 60,
    completed: 42,
    inProgress: 12,
    delayed: 6,
    activities: [
      { name: 'Excavación y cimentación', startDate: '2026-01-05', endDate: '2026-01-25', responsible: 'María González', progress: 100, status: 'Completada' },
      { name: 'Estructura metálica', startDate: '2026-01-26', endDate: '2026-02-15', responsible: 'Carlos Rodríguez', progress: 100, status: 'Completada' },
      { name: 'Instalaciones eléctricas', startDate: '2026-02-01', endDate: '2026-02-28', responsible: 'Ana Martínez', progress: 65, status: 'En Progreso' },
      { name: 'Instalaciones hidráulicas', startDate: '2026-02-05', endDate: '2026-03-05', responsible: 'Alberto Cantú', progress: 45, status: 'En Progreso' },
      { name: 'Acabados interiores', startDate: '2026-02-20', endDate: '2026-03-20', responsible: 'Ricardo Alcivia', progress: 20, status: 'En Progreso' },
      { name: 'Pintura y detalles', startDate: '2026-03-01', endDate: '2026-03-15', responsible: 'María González', progress: 0, status: 'Retrasada' }
    ]
  };

  const getStatusColor = (status) => {
    const statusMap = {
      'Completada': 'bg-success text-success-foreground',
      'En Progreso': 'bg-warning text-warning-foreground',
      'Retrasada': 'bg-error text-error-foreground',
      'Pendiente': 'bg-muted text-muted-foreground'
    };
    return statusMap?.[status] || 'bg-muted text-muted-foreground';
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-2xl font-bold text-foreground mb-2">Reporte de Programa de Obra</h2>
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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-primary bg-opacity-10 border border-primary rounded-lg p-4">
          <h3 className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-2">
            <Icon name="List" size={16} className="text-primary" />
            Total Actividades
          </h3>
          <p className="text-2xl font-bold text-primary">{mockData?.totalActivities}</p>
        </div>

        <div className="bg-success bg-opacity-10 border border-success rounded-lg p-4">
          <h3 className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-2">
            <Icon name="CheckCircle2" size={16} className="text-success" />
            Completadas
          </h3>
          <p className="text-2xl font-bold text-success">{mockData?.completed}</p>
        </div>

        <div className="bg-warning bg-opacity-10 border border-warning rounded-lg p-4">
          <h3 className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-2">
            <Icon name="Clock" size={16} className="text-warning" />
            En Progreso
          </h3>
          <p className="text-2xl font-bold text-warning">{mockData?.inProgress}</p>
        </div>

        <div className="bg-error bg-opacity-10 border border-error rounded-lg p-4">
          <h3 className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-2">
            <Icon name="AlertTriangle" size={16} className="text-error" />
            Retrasadas
          </h3>
          <p className="text-2xl font-bold text-error">{mockData?.delayed}</p>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="Calendar" size={20} className="text-primary" />
          Lista de Actividades
        </h3>
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted bg-opacity-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Actividad</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Fecha Inicio</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Fecha Fin</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Responsable</th>
                <th className="text-center px-4 py-3 text-sm font-medium text-muted-foreground">Avance</th>
                <th className="text-center px-4 py-3 text-sm font-medium text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody>
              {mockData?.activities?.map((activity, index) => (
                <tr key={index} className="border-t border-border">
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{activity?.name}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{activity?.startDate}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{activity?.endDate}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{activity?.responsible}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-16 bg-muted rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full"
                          style={{ width: `${activity?.progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-foreground">{activity?.progress}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      getStatusColor(activity?.status)
                    }`}>
                      {activity?.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-error bg-opacity-10 border border-error rounded-lg p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="AlertTriangle" size={20} className="text-error" />
          Actividades Retrasadas
        </h3>
        <div className="space-y-3">
          {mockData?.activities?.filter(a => a?.status === 'Retrasada')?.map((activity, index) => (
            <div key={index} className="bg-card rounded-lg p-4 flex items-start gap-3">
              <Icon name="AlertCircle" size={20} className="text-error flex-shrink-0 mt-1" />
              <div className="flex-1">
                <p className="font-semibold text-foreground">{activity?.name}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Responsable: {activity?.responsible}
                </p>
                <p className="text-sm text-muted-foreground">
                  Fecha límite: {activity?.endDate}
                </p>
              </div>
              <span className="text-lg font-bold text-error">{activity?.progress}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProgramaObraReport;