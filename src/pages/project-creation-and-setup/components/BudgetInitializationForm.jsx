import React, { useState, useEffect } from 'react';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

const BudgetInitializationForm = ({ formData, errors, onChange }) => {
  const currencyOptions = [
    { value: 'MXN', label: 'MXN - Peso Mexicano' },
    { value: 'USD', label: 'USD - Dólar Estadounidense' }
  ];

  const [budgetInput, setBudgetInput] = useState('');

  // Formatea el número a moneda (es-MX) de forma segura
  const formatCurrency = (value) => {
    if (value === undefined || value === null || value === '') return '';
    return new Intl.NumberFormat('es-MX', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })?.format(value);
  };

  // Convierte el string formateado de vuelta a un flotante limpio o null si se vacía
  const parseCurrency = (value) => {
    if (!value) return null;
    const parsed = parseFloat(value?.replace(/,/g, ''));
    return isNaN(parsed) ? null : parsed;
  };

  // Sincroniza el estado local cuando cambia el valor del presupuesto externamente o al inicio
  useEffect(() => {
    if (formData?.estimatedBudget !== undefined && formData?.estimatedBudget !== null) {
      setBudgetInput(formatCurrency(formData?.estimatedBudget));
    } else {
      setBudgetInput('');
    }
  }, [formData?.estimatedBudget]);

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground mb-4">
          Inicialización de Presupuesto
        </h3>
        <p className="text-sm md:text-base text-muted-foreground mb-6">
          Configure el presupuesto inicial y los términos financieros del proyecto.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Moneda: Campo Requerido */}
        <Select
          label="Moneda"
          required={true}
          options={currencyOptions}
          value={formData?.currency}
          onChange={(value) => onChange('currency', value)}
          error={errors?.currency} 
        />

        <div>
          {/* Presupuesto Inicial: CAMPO OPCIONAL */}
          <Input
            label="Presupuesto Inicial"
            type="text"
            placeholder="0.00"
            required={false}
            value={budgetInput}
            onChange={(e) => {
              const rawValue = e?.target?.value?.replace(/[^0-9.]/g, '');
              setBudgetInput(rawValue);
            }}
            onBlur={() => {
              const numericValue = parseCurrency(budgetInput);
              onChange('estimatedBudget', numericValue);
              setBudgetInput(formatCurrency(numericValue));
            }}
            onFocus={() => {
              if (formData?.estimatedBudget) {
                setBudgetInput(String(formData?.estimatedBudget));
              }
            }}
            /* MODIFICADO: Solo muestra el error si el input tiene texto */
            error={budgetInput ? errors?.estimatedBudget : null}
          />

          {formData?.estimatedBudget && (
            <p className="mt-1 text-xs text-muted-foreground">
              {formData?.currency} ${formatCurrency(formData?.estimatedBudget)}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Porcentaje de Anticipo (%)
          </label>
          <div className="relative">
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              placeholder="0"
              value={formData?.anticipoPercentage ?? ''}
              onChange={(e) => {
                const val = e?.target?.value;
                if (val === '') {
                  onChange('anticipoPercentage', null);
                  return;
                }
                const num = parseFloat(val);
                if (!isNaN(num) && num >= 0 && num <= 100) {
                  onChange('anticipoPercentage', num);
                }
              }}
              className={`
                w-full px-4 py-3 pr-10 rounded-lg border transition-all duration-250
                bg-background text-foreground border-input
                focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent
                placeholder:text-muted-foreground
                text-sm md:text-base
                ${errors?.anticipoPercentage ? 'border-destructive' : ''}
              `}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">%</span>
          </div>
          {errors?.anticipoPercentage && (
            <p className="mt-1 text-xs text-destructive">{errors?.anticipoPercentage}</p>
          )}
          
          {formData?.estimatedBudget > 0 && formData?.anticipoPercentage > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              Anticipo: {formData?.currency} ${formatCurrency((formData?.estimatedBudget * formData?.anticipoPercentage) / 100)}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Fecha de Inicio Estimada: CAMPO OPCIONAL */}
        <Input
          label="Fecha de Inicio Estimada"
          type="date"
          required={false}
          value={formData?.estimatedStartDate ?? ''}
          onChange={(e) => onChange('estimatedStartDate', e?.target?.value || null)}
          /* MODIFICADO: Solo muestra el error si el campo tiene una fecha seleccionada */
          error={formData?.estimatedStartDate ? errors?.estimatedStartDate : null} 
        />

        {/* Fecha de Finalización Estimada: CAMPO OPCIONAL */}
        <Input
          label="Fecha de Finalización Estimada"
          type="date"
          required={false}
          value={formData?.estimatedEndDate ?? ''}
          onChange={(e) => onChange('estimatedEndDate', e?.target?.value || null)}
          /* MODIFICADO: Solo muestra el error si el campo tiene una fecha seleccionada */
          error={formData?.estimatedEndDate ? errors?.estimatedEndDate : null} 
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Notas Presupuestales
        </label>
        <textarea
          placeholder="Consideraciones especiales, restricciones presupuestales, fuentes de financiamiento..."
          rows={4}
          value={formData?.budgetNotes ?? ''}
          onChange={(e) => {
            const val = e?.target?.value;
            onChange('budgetNotes', val === '' ? null : val);
          }}
          className={`
            w-full px-4 py-3 rounded-lg border transition-all duration-250
            bg-background text-foreground border-input
            focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent
            placeholder:text-muted-foreground
            text-sm md:text-base
          `} 
        />
      </div>
    </div>
  );
};

export default BudgetInitializationForm;