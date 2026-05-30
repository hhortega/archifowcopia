import React from 'react';
import Icon from '../../../components/AppIcon';

const AvanceObraReport = ({ projectName, dateRange, stage, responsible }) => {
  const mockData = {
    progress: 68,
    completedActivities: 42,
    pendingActivities: 18,
    bitacoraEntries: [
      { date: '2026-02-15', description: 'Instalación de estructura metálica completada', responsible: 'María González' },
      { date: '2026-02-14', description: 'Revisión de cimentación aprobada', responsible: 'Carlos Rodríguez' },
      { date: '2026-02-13', description: 'Entrega de materiales fase 2', responsible: 'Ana Martínez' }
    ],
    photos: [
      { id: 1, description: 'Vista frontal estructura', date: '2026-02-15' },
      { id: 2, description: 'Detalle cimentación', date: '2026-02-14' },
      { id: 3, description: 'Área de trabajo', date: '2026-02-13' }
    ]
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-2xl font-bold text-foreground mb-2">Reporte de Avance de Obra</h2>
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

      <div className="bg-muted bg-opacity-30 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="TrendingUp" size={20} className="text-primary" />
          Porcentaje de Avance
        </h3>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="w-full bg-muted rounded-full h-6">
              <div 
                className="bg-primary h-6 rounded-full flex items-center justify-center text-xs font-semibold text-primary-foreground"
                style={{ width: `${mockData?.progress}%` }}
              >
                {mockData?.progress}%
              </div>
            </div>
          </div>
          <span className="text-2xl font-bold text-primary">{mockData?.progress}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-success bg-opacity-10 border border-success rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-2 flex items-center gap-2 text-white">
            <Icon name="CheckCircle2" size={20} className="text-success" />
            Actividades Completadas
          </h3>
          <p className="text-4xl font-bold text-[rgba(181,186,186,1)]">{mockData?.completedActivities}</p>
        </div>

        <div className="bg-warning bg-opacity-10 border border-warning rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-2 flex items-center gap-2 text-white">
            <Icon name="Clock" size={20} className="text-warning" />
            Actividades Pendientes
          </h3>
          <p className="text-4xl font-bold text-[rgba(181,186,186,1)]">{mockData?.pendingActivities}</p>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="BookOpen" size={20} className="text-primary" />
          Últimos Registros de Bitácora
        </h3>
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted bg-opacity-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Fecha</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Descripción</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Responsable</th>
              </tr>
            </thead>
            <tbody>
              {mockData?.bitacoraEntries?.map((entry, index) => (
                <tr key={index} className="border-t border-border">
                  <td className="px-4 py-3 text-sm text-foreground">{entry?.date}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{entry?.description}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{entry?.responsible}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="Camera" size={20} className="text-primary" />
          Evidencia Fotográfica
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {mockData?.photos?.map((photo) => (
            <div key={photo?.id} className="bg-muted rounded-lg p-4 space-y-2">
              <div className="bg-background rounded-lg h-40 flex items-center justify-center">
                <Icon name="Image" size={48} className="text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">{photo?.description}</p>
              <p className="text-xs text-muted-foreground">{photo?.date}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AvanceObraReport;