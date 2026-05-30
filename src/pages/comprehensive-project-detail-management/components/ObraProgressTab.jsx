import React, { useState, useEffect, useCallback, useRef } from 'react';
import Icon from '../../../components/AppIcon';
import { avanceObraService } from '../../../services/avanceObraService';
import { useAuth } from '../../../contexts/AuthContext';

const ObraProgressTab = ({ projectId, onStatusChange }) => {
  const { user } = useAuth();

  const [conceptos, setConceptos] = useState([]);
  const [registros, setRegistros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [registrosLoading, setRegistrosLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [selectedConcepto, setSelectedConcepto] = useState(null);
  const [cantidadInput, setCantidadInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // Delete state
  const [deletingId, setDeletingId] = useState(null);

  const fetchConceptos = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const { data, error: err } = await avanceObraService?.getConceptosParaObra(projectId);
    setConceptos(data || []);
    setError(err ? 'Error al cargar conceptos' : null);
    setLoading(false);
  }, [projectId]);

  const fetchRegistros = useCallback(async () => {
    if (!projectId) return;
    setRegistrosLoading(true);
    const { data } = await avanceObraService?.getUltimosRegistros(projectId, 20);
    // Enrich with concepto name from local state (will be called after conceptos load)
    setRegistros(data || []);
    setRegistrosLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchConceptos();
    fetchRegistros();
  }, [fetchConceptos, fetchRegistros]);

  // Compute and report tab status whenever conceptos change
  const lastReportedStatus = useRef(null);
  useEffect(() => {
    if (!onStatusChange || conceptos?.length === 0) return;
    const allZero = conceptos?.every(c => !c?.cantidad_obra || parseFloat(c?.cantidad_obra) === 0);
    const allComplete = conceptos?.every(c => {
      const cantidadFinal = parseFloat(c?.cantidad) || 0;
      const cantidadObra = parseFloat(c?.cantidad_obra) || 0;
      return cantidadFinal > 0 && (cantidadObra / cantidadFinal) * 100 >= 100;
    });

    let status;
    if (allZero) {
      status = 'pendiente';
    } else if (allComplete) {
      status = 'completado';
    } else {
      status = 'en_progreso';
    }

    if (status !== lastReportedStatus?.current) {
      lastReportedStatus.current = status;
      onStatusChange(status);
    }
  }, [conceptos]);

  const openModal = (concepto) => {
    setSelectedConcepto(concepto);
    setCantidadInput('');
    setSaveError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedConcepto(null);
    setCantidadInput('');
    setSaveError(null);
  };

  const handleRegistrarAvance = async () => {
    if (!cantidadInput || parseFloat(cantidadInput) <= 0) {
      setSaveError('Ingresa una cantidad válida mayor a 0');
      return;
    }
    setSaving(true);
    setSaveError(null);

    const { error: err, newCantidadObra } = await avanceObraService?.registrarAvance({
      conceptoId: selectedConcepto?.id,
      source: selectedConcepto?.tipo === 'Catálogo' ? 'catalogo' : 'adicional',
      proyectoId: projectId,
      cantidad: parseFloat(cantidadInput),
      usuarioId: user?.id,
    });

    if (err) {
      setSaveError('Error al guardar el avance. Intenta de nuevo.');
      setSaving(false);
      return;
    }

    // Update local state for the concepto row
    setConceptos(prev =>
      prev?.map(c => {
        if (c?.id === selectedConcepto?.id) {
          const cantidadFinal = parseFloat(c?.cantidad) || 0;
          const newProgreso = cantidadFinal > 0 ? Math.min((newCantidadObra / cantidadFinal) * 100, 100) : 0;
          return { ...c, cantidad_obra: newCantidadObra, progreso: newProgreso };
        }
        return c;
      })
    );

    setSaving(false);
    closeModal();
    // Refresh registros
    fetchRegistros();
  };

  const handleDeleteRegistro = async (reg) => {
    if (!window.confirm('¿Eliminar este registro? Se descontará la cantidad del avance acumulado.')) return;
    setDeletingId(reg?.id);

    const { newCantidadObra, newProgreso, error: err } = await avanceObraService?.deleteRegistro({
      registroId: reg?.id,
      conceptoId: reg?.concepto_id,
      source: reg?.source,
      cantidad: reg?.cantidad,
    });

    if (!err) {
      // Update local conceptos state
      setConceptos(prev =>
        prev?.map(c => {
          if (c?.id === reg?.concepto_id) {
            return { ...c, cantidad_obra: newCantidadObra, progreso: newProgreso };
          }
          return c;
        })
      );
      // Remove from registros list
      setRegistros(prev => prev?.filter(r => r?.id !== reg?.id));
    }

    setDeletingId(null);
  };

  // Helper to find concepto name for a registro
  const getConceptoName = (registro) => {
    const found = conceptos?.find(c => c?.id === registro?.concepto_id);
    return found?.concepto || registro?.concepto_id?.slice(0, 8) + '...';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr)?.toLocaleString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Avance de Obra</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Registra el avance de cada concepto del proyecto
          </p>
        </div>
        <button
          onClick={() => { fetchConceptos(); fetchRegistros(); }}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground border border-border rounded-lg hover:bg-muted transition-colors"
        >
          <Icon name="RefreshCw" size={14} />
          Actualizar
        </button>
      </div>

      {/* Concepts Table */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <h3 className="text-sm font-semibold text-foreground">Conceptos del Proyecto</h3>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Icon name="Loader2" size={24} className="animate-spin text-primary mr-2" />
            <span className="text-muted-foreground text-sm">Cargando conceptos...</span>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-12 text-error">
            <Icon name="AlertCircle" size={20} className="mr-2" />
            <span className="text-sm">{error}</span>
          </div>
        ) : conceptos?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Icon name="FileX" size={32} className="mb-2 opacity-40" />
            <p className="text-sm">No hay conceptos registrados para este proyecto</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b border-border">
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Tipo</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Sección</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Concepto</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Unidad</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Cantidad Cotizada</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Cantidad Final</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Cantidad Obra</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Progreso</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {conceptos?.map((concepto) => {
                  const cantidadFinal = parseFloat(concepto?.cantidad) || 0;
                  const cantidadObra = parseFloat(concepto?.cantidad_obra) || 0;
                  const porcentaje = cantidadFinal > 0 ? Math.min((cantidadObra / cantidadFinal) * 100, 100) : 0;
                  return (
                    <tr key={`${concepto?.tipo}-${concepto?.id}`} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          concepto?.tipo === 'Catálogo' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {concepto?.tipo}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {concepto?.clave || '—'}
                      </td>
                      <td className="px-4 py-3 text-foreground max-w-xs">
                        <span className="line-clamp-2">{concepto?.concepto}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {concepto?.unidad}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-foreground whitespace-nowrap">
                        {parseFloat(concepto?.cantidad_inicial || 0)?.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-foreground whitespace-nowrap">
                        {cantidadFinal?.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                      </td>
                      <td className="px-4 py-3 text-right font-mono whitespace-nowrap">
                        <span className={`font-semibold ${cantidadObra > 0 ? 'text-green-600' : 'text-muted-foreground'}`}>
                          {cantidadObra?.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap min-w-[120px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-2 rounded-full transition-all ${porcentaje >= 100 ? 'bg-green-500' : porcentaje > 0 ? 'bg-primary' : 'bg-muted-foreground/20'}`}
                              style={{ width: `${porcentaje}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-muted-foreground w-10 text-right">
                            {porcentaje?.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <button
                          onClick={() => openModal(concepto)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-primary rounded-md hover:bg-primary/90 transition-colors"
                        >
                          <Icon name="PlusCircle" size={13} />
                          Registrar Avance
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Latest Records Section */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Últimos Registros de Avance</h3>
          {registros?.length > 0 && (
            <span className="text-xs text-muted-foreground">{registros?.length} registro(s)</span>
          )}
        </div>

        {registrosLoading ? (
          <div className="flex items-center justify-center py-8">
            <Icon name="Loader2" size={20} className="animate-spin text-primary mr-2" />
            <span className="text-muted-foreground text-sm">Cargando registros...</span>
          </div>
        ) : registros?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
            <Icon name="ClipboardList" size={28} className="mb-2 opacity-40" />
            <p className="text-sm">No hay registros de avance aún</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b border-border">
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Concepto</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Tipo</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Cantidad</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Fecha de Registro</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Usuario</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground whitespace-nowrap">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {registros?.map((reg) => (
                  <tr key={reg?.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 text-foreground max-w-xs">
                      <span className="line-clamp-1">{getConceptoName(reg)}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        reg?.source === 'catalogo' ?'bg-blue-100 text-blue-700' :'bg-amber-100 text-amber-700'
                      }`}>
                        {reg?.source === 'catalogo' ? 'Catálogo' : 'Adicional'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-green-600 whitespace-nowrap">
                      +{parseFloat(reg?.cantidad || 0)?.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {formatDate(reg?.fecha)}
                    </td>
                    <td className="px-4 py-3 text-foreground whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Icon name="User" size={12} className="text-primary" />
                        </div>
                        <span className="text-sm">
                          {reg?.usuarios?.nombre || 'Usuario desconocido'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <button
                        onClick={() => handleDeleteRegistro(reg)}
                        disabled={deletingId === reg?.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 border border-red-200 rounded-md hover:bg-red-50 transition-colors disabled:opacity-50"
                        title="Eliminar registro"
                      >
                        {deletingId === reg?.id ? (
                          <Icon name="Loader2" size={12} className="animate-spin" />
                        ) : (
                          <Icon name="Trash2" size={12} />
                        )}
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Registrar Avance Modal */}
      {showModal && selectedConcepto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl border border-border shadow-xl p-6 w-full max-w-md mx-4">
            {/* Modal Header */}
            <div className="flex items-start justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon name="PlusCircle" size={20} className="text-primary" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">Registrar Avance</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium mr-1 ${
                      selectedConcepto?.tipo === 'Catálogo' ?'bg-blue-100 text-blue-700' :'bg-amber-100 text-amber-700'
                    }`}>
                      {selectedConcepto?.tipo}
                    </span>
                    {selectedConcepto?.clave}
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="text-muted-foreground hover:text-foreground transition-colors p-1"
              >
                <Icon name="X" size={18} />
              </button>
            </div>

            {/* Concepto Info */}
            <div className="bg-muted/40 rounded-lg p-3 mb-5 space-y-1.5">
              <p className="text-sm font-medium text-foreground line-clamp-2">
                {selectedConcepto?.concepto}
              </p>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span>Unidad: <strong className="text-foreground">{selectedConcepto?.unidad}</strong></span>
                <span>Cant. Cotizada: <strong className="text-foreground">
                  {parseFloat(selectedConcepto?.cantidad_inicial || 0)?.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </strong></span>
                <span>Cant. Final: <strong className="text-foreground">
                  {parseFloat(selectedConcepto?.cantidad || 0)?.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </strong></span>
                <span>Cant. Obra: <strong className="text-green-600">
                  {parseFloat(selectedConcepto?.cantidad_obra || 0)?.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </strong></span>
              </div>
            </div>

            {/* Input */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-foreground mb-2">
                Cantidad Trabajada <span className="text-error">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={cantidadInput}
                  onChange={(e) => { setCantidadInput(e?.target?.value); setSaveError(null); }}
                  placeholder={`Ej: 10.5 ${selectedConcepto?.unidad}`}
                  className="w-full px-3 py-2.5 bg-background border border-input rounded-md text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm"
                  autoFocus
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium">
                  {selectedConcepto?.unidad}
                </span>
              </div>
              {saveError && (
                <p className="mt-1.5 text-xs text-error flex items-center gap-1">
                  <Icon name="AlertCircle" size={12} />
                  {saveError}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 justify-end">
              <button
                onClick={closeModal}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleRegistrarAvance}
                disabled={saving || !cantidadInput}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Icon name="Loader2" size={14} className="animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Icon name="Save" size={14} />
                    Guardar Avance
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ObraProgressTab;
