import React from 'react';
import Icon from '../../../components/AppIcon';

const UpcomingDeadlines = ({ deadlines }) => {
  const getUrgencyColor = (daysUntil) => {
    if (daysUntil <= 2) return 'border-error bg-error bg-opacity-5';
    if (daysUntil <= 7) return 'border-warning bg-warning bg-opacity-5';
    return 'border-border bg-card';
  };

  const getUrgencyIcon = (daysUntil) => {
    if (daysUntil <= 2) return { icon: 'AlertTriangle', color: 'text-error' };
    if (daysUntil <= 7) return { icon: 'Clock', color: 'text-warning' };
    return { icon: 'Calendar', color: 'text-primary' };
  };

  const formatDate = (date) => {
    return new Date(date)?.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const calculateDaysUntil = (date) => {
    const now = new Date();
    const deadline = new Date(date);
    const diffTime = deadline - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <div className="px-4 md:px-5 lg:px-6 py-3 md:py-4 border-b border-border">
        <h3 className="text-base md:text-lg font-heading font-semibold text-foreground">
          Próximos Vencimientos
        </h3>
      </div>
      <div className="divide-y divide-border max-h-[400px] md:max-h-[500px] lg:max-h-[600px] overflow-y-auto">
        {deadlines?.map((deadline) => {
          const daysUntil = calculateDaysUntil(deadline?.date);
          const urgency = getUrgencyIcon(daysUntil);
          
          return (
            <div 
              key={deadline?.id}
              className={`bg-white px-4 md:px-5 lg:px-6 py-3 md:py-4 border-l-4 ${getUrgencyColor(daysUntil)} hover:bg-opacity-10 transition-colors cursor-pointer`}
            >
              <div className="flex items-start gap-3">
                <div className={`flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full bg-muted flex-shrink-0 ${urgency?.color}`}>
                  <Icon name={urgency?.icon} size={16} className="md:w-5 md:h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="text-xs md:text-sm font-medium text-foreground">
                      {deadline?.title}
                    </h4>
                    <span className={`text-xs font-medium whitespace-nowrap ${urgency?.color}`}>
                      {daysUntil === 0 ? 'Hoy' : daysUntil === 1 ? 'Mañana' : `${daysUntil} días`}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">
                    {deadline?.project}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Icon name="Calendar" size={12} />
                      <span>{formatDate(deadline?.date)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Icon name="User" size={12} />
                      <span>{deadline?.responsible}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default UpcomingDeadlines;