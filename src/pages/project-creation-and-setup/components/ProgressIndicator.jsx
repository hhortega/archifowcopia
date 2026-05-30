import React from 'react';
import Icon from '../../../components/AppIcon';

const ProgressIndicator = ({ currentStep, steps, onStepClick }) => {
  const getStepStatus = (stepIndex) => {
    if (stepIndex < currentStep) return 'completed';
    if (stepIndex === currentStep) return 'active';
    return 'pending';
  };

  const getStepIcon = (stepIndex, status) => {
    if (status === 'completed') return 'CheckCircle2';
    if (status === 'active') return 'Circle';
    return 'Circle';
  };

  return (
    <div className="space-y-2">
      <div className="mb-6">
        <h3 className="text-base md:text-lg font-heading font-semibold text-foreground mb-2">
          Progreso de Creación
        </h3>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-250"
              style={{ width: `${((currentStep + 1) / steps?.length) * 100}%` }}
            />
          </div>
          <span className="text-sm font-medium text-foreground data-text whitespace-nowrap">
            {currentStep + 1}/{steps?.length}
          </span>
        </div>
      </div>
      <div className="space-y-1">
        {steps?.map((step, index) => {
          const status = getStepStatus(index);
          const isClickable = index <= currentStep;

          return (
            <button
              key={index}
              onClick={() => isClickable && onStepClick(index)}
              disabled={!isClickable}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-250
                ${status === 'active' ? 'bg-primary text-primary-foreground shadow-md' : ''}
                ${status === 'completed' ? 'bg-success bg-opacity-10 text-primary-foreground hover:bg-opacity-20' : ''}
                ${status === 'pending' ? 'bg-muted bg-opacity-50 text-muted-foreground cursor-not-allowed' : ''}
                ${isClickable && status !== 'active' ? 'hover:bg-opacity-80 cursor-pointer' : ''}
              `}
            >
              <Icon
                name={getStepIcon(index, status)}
                size={18}
                className={status === 'completed' ? 'text-white' : ''}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{step?.title}</p>
                {step?.subtitle && (
                  <p className="text-xs opacity-80 truncate">{step?.subtitle}</p>
                )}
              </div>
              {status === 'completed' && (
                <Icon name="Check" size={16} className="text-primary-foreground flex-shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ProgressIndicator;