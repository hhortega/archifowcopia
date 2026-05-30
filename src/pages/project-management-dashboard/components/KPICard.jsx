import React from 'react';
import Icon from '../../../components/AppIcon';

const KPICard = ({ 
  title, 
  value, 
  subtitle, 
  icon, 
  trend, 
  trendValue, 
  status = 'default',
  onClick 
}) => {
  const getStatusColor = () => {
    const statusMap = {
      success: 'border-success bg-success bg-opacity-10',
      warning: 'border-warning bg-warning bg-opacity-10',
      error: 'border-error bg-error bg-opacity-10',
      default: 'border-border bg-background'
    };
    return statusMap?.[status] || statusMap?.default;
  };

  const getTrendColor = () => {
    if (trend === 'up') return 'text-success';
    if (trend === 'down') return 'text-error';
    return 'text-muted-foreground';
  };

  const getTrendIcon = () => {
    if (trend === 'up') return 'TrendingUp';
    if (trend === 'down') return 'TrendingDown';
    return 'Minus';
  };

  const getTitleBorderColor = (title) => {
  switch (title) {
    case "En Progreso":
      return "border-b-8 border-blue-500";
      //return "border-b-8 border-green-500";
    case "Pausado":
      return "border-b-8 border-yellow-500";
    case "Completado":
      //return "border-b-8 border-blue-500";
      return "border-b-8 border-green-500";
    case "Cancelado":
      return "border-b-8 border-red-500";
    default:
      return "border-b-8 border-black";
  }
};


  return (
    <div 
      className={`
        bg-[rgba(255, 255, 255, 1)] 
        border-[rgba(198,205,198,1)] border-2 
        rounded-lg p-4 md:p-5 lg:p-6 
        transition-all duration-250
        ${getTitleBorderColor(title)}
        ${onClick ? 'cursor-pointer hover:shadow-lg hover:scale-[1.02]' : ''}
      `}

    >
      <div className="flex items-start justify-between mb-3 md:mb-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs md:text-sm text-muted-foreground mb-1 md:mb-2">
            {title}
          </p>
          <h3 className="text-2xl md:text-3xl lg:text-4xl font-heading font-bold text-foreground data-text">
            {value}
          </h3>
        </div>
        <div className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 rounded-lg flex-shrink-0 ml-3 bg-[rgba(251, 251, 251, 1)]">
          <Icon name={icon} size={20} className="md:w-6 md:h-6 lg:w-7 lg:h-7" color="var(--color-primary)" />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs md:text-sm text-muted-foreground">
          {subtitle}
        </p>
        {trend && (
          <div className={`flex items-center gap-1 ${getTrendColor()}`}>
            <Icon name={getTrendIcon()} size={14} className="md:w-4 md:h-4" />
            <span className="text-xs md:text-sm font-medium data-text">
              {trendValue}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default KPICard;