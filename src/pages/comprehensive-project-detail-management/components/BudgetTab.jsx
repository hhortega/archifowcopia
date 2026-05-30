import React, { useState, useEffect,useRef } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import { budgetRequestService } from '../../../services/budgetRequestService';
import { conceptoService } from '../../../services/conceptoService';
import { useAuth } from '../../../contexts/AuthContext';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const emptyConcepto = { clave: '', concepto: '', unidad: 'M2', cantidad: '', precioUnitario: '', progreso: 0 };

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  })?.format(amount);
};

const ConceptFormFields = ({ values, onChange }) => (
  <div className="space-y-4">
    <Input
      label="Sección"
      type="text"
      value={values?.clave}
      onChange={(e) => onChange({ ...values, clave: e?.target?.value })}
      placeholder="Ej: ARQ-001"
      required />
    <Input
      label="Concepto"
      type="text"
      value={values?.concepto}
      onChange={(e) => onChange({ ...values, concepto: e?.target?.value })}
      placeholder="Ej: Excavación y nivelación"
      required />
    <div>
      <label className="block text-sm font-medium text-foreground mb-2">Unidad</label>
      <select
        className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        value={values?.unidad}
        onChange={(e) => onChange({ ...values, unidad: e?.target?.value })}>
        <option value="PZAS">PZAS</option>
        <option value="LOTE">LOTE</option>
        <option value="M2">M2</option>
        <option value="JORNALES">JORNALES</option>
        <option value="VIAJES">VIAJES</option>
      </select>
    </div>
    <Input
      label="Cantidad"
      type="number"
      step="0.01"
      value={values?.cantidad}
      onChange={(e) => onChange({ ...values, cantidad: e?.target?.value })}
      required />
    <Input
      label="Precio Unitario"
      type="number"
      step="0.01"
      value={values?.precioUnitario}
      onChange={(e) => onChange({ ...values, precioUnitario: e?.target?.value })}
      required />
    {values?.cantidad && values?.precioUnitario && (
      <div className="bg-muted rounded-md px-3 py-2">
        <p className="text-sm text-muted-foreground">Importe calculado:</p>
        <p className="text-base font-semibold text-foreground">
          {formatCurrency((parseFloat(values?.cantidad) || 0) * (parseFloat(values?.precioUnitario) || 0))}
        </p>
      </div>
    )}
  </div>
);

const BudgetTab = ({ presupuestoEstimado, montoFinal, projectId, presupuestoId, onRefetch, onStatusChange, persistedStatus, projectData }) => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [montoFinalCalculado, setMontoFinalCalculado] = useState(null);
  const [loadingMonto, setLoadingMonto] = useState(false);

  // History state
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyRequest, setHistoryRequest] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Modal: Actualizar Presupuesto
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [montoNuevo, setMontoNuevo] = useState('');
  const [motivo, setMotivo] = useState('');
  const [savingRequest, setSavingRequest] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Modal: Acción (aprobar/rechazar)
  const [showActionModal, setShowActionModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  // Confirmation dialog state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // 'approve' | 'reject'

  // Add Concept

  const [loadingConceptos, setLoadingConceptos] = useState(false);
  const [savingConcepto, setSavingConcepto] = useState(false);
  const [conceptCatalog, setConceptCatalog] = useState([]);
  const [isConceptModalOpen, setIsConceptModalOpen] = useState(false);
  const [newConcept, setNewConcept] = useState(emptyConcepto);
  const [editingConcepto, setEditingConcepto] = useState(null);
  const [editConcept, setEditConcept] = useState(emptyConcepto);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState([]);
  const [importSaving, setImportSaving] = useState(false);
  const [importError, setImportError] = useState(null);
  const [importLoading, setImportLoading] = useState(false);
  const fileInputRef = useRef(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [conceptosError, setConceptosError] = useState(null);
  const [budgetManualCompleted, setBudgetManualCompleted] = useState(persistedStatus === 'completado');

  // Calculate derived values
  const finalAmountFormatted = formatCurrency(montoFinal || 0);
  const estimatedAmountFormatted = formatCurrency(presupuestoEstimado || 0);
  const variance = (montoFinal || 0) - (presupuestoEstimado || 0);
  const percentage = presupuestoEstimado > 0 ? ((variance / presupuestoEstimado) * 100)?.toFixed(2) : '0.00';

  const fetchRequests = async () => {
    if (!projectId) return;
    setLoadingRequests(true);
    const result = await budgetRequestService?.getByProjectId(projectId);
    if (Array.isArray(result)) {
      setRequests(result);
    }
    setLoadingRequests(false);
  };

  const fetchConceptos = async () => {
    setLoadingConceptos(true);
    setConceptosError(null);
    const { data, error } = await conceptoService?.getConceptosByProyecto(projectId);
    if (error) {
      setConceptosError('Error al cargar el catálogo de conceptos');
    } else {
      setConceptCatalog(data || []);
    }
    setLoadingConceptos(false);
  };

  React.useEffect(() => {
    if (projectId) {
      fetchRequests();
      fetchConceptos();
    }
  }, [projectId]);

  const formatDate = (dateString) => {
    if (!dateString) return 'Sin fecha';
    const date = new Date(dateString);
    return date?.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const handleOpenUpdateModal = () => {
    setMontoNuevo('');
    setMotivo('');
    setSaveError('');
    setShowUpdateModal(true);
  };

  const handleCloseUpdateModal = () => {
    setShowUpdateModal(false);
    setSaveError('');
  };

  const handleSaveRequest = async () => {
    if (!montoNuevo || isNaN(parseFloat(montoNuevo))) {
      setSaveError('Ingresa un monto nuevo válido.');
      return;
    }
    if (!motivo?.trim()) {
      setSaveError('El motivo es requerido.');
      return;
    }
    if (!presupuestoId) {
      setSaveError('No se encontró el presupuesto del proyecto.');
      return;
    }
    setSavingRequest(true);
    setSaveError('');
    const { error } = await budgetRequestService?.createRequest({
      proyectoId: projectId,
      presupuestoId: presupuestoId,
      montoActual: parseFloat(presupuestoEstimado) || 0,
      montoNuevo: parseFloat(montoNuevo),
      motivo: motivo?.trim(),
      usuarioId: user?.id || null,
      usuarioEmail: user?.email || null
    });
    setSavingRequest(false);
    if (error) {
      setSaveError('Error al guardar la solicitud: ' + error);
      return;
    }
    setShowUpdateModal(false);
    fetchRequests();
  };

  const handleOpenActionModal = (request) => {
    setSelectedRequest(request);
    setActionError('');
    setShowActionModal(true);
  };

  const handleCloseActionModal = () => {
    setShowActionModal(false);
    setSelectedRequest(null);
    setActionError('');
  };

  const handleApprove = async () => {
    if (!selectedRequest) return;
    setActionLoading(true);
    setActionError('');
    const { error } = await budgetRequestService?.approveRequest(
      selectedRequest?.id,
      selectedRequest?.presupuestoId,
      selectedRequest?.montoNuevo,
      user?.id || null,
      user?.email || null
    );
    setActionLoading(false);
    if (error) {
      setActionError('Error al aprobar: ' + error);
      return;
    }
    setShowActionModal(false);
    setSelectedRequest(null);
    fetchRequests();
    if (onRefetch) onRefetch();
  };

  const handleReject = async () => {
    if (!selectedRequest) return;
    setActionLoading(true);
    setActionError('');
    const { error } = await budgetRequestService?.rejectRequest(
      selectedRequest?.id,
      user?.id || null,
      user?.email || null
    );
    setActionLoading(false);
    if (error) {
      setActionError('Error al rechazar: ' + error);
      return;
    }
    setShowActionModal(false);
    setSelectedRequest(null);
    fetchRequests();
  };

  const handleRequestAction = (action) => {
    setPendingAction(action);
    setShowConfirmModal(true);
  };

  const handleConfirmAction = async () => {
    setShowConfirmModal(false);
    if (pendingAction === 'approve') {
      await handleApprove();
    } else if (pendingAction === 'reject') {
      await handleReject();
    }
    setPendingAction(null);
  };

  const handleCancelConfirm = () => {
    setShowConfirmModal(false);
    setPendingAction(null);
  };

  const handleOpenHistory = async (request) => {
    setHistoryRequest(request);
    setLoadingHistory(true);
    setShowHistoryModal(true);
    const data = await budgetRequestService?.getHistoryBySolicitudId(request?.id);
    setHistory(data);
    setLoadingHistory(false);
  };

  const handleCloseHistory = () => {
    setShowHistoryModal(false);
    setHistoryRequest(null);
    setHistory([]);
  };

  const getEstadoBadge = (estado) => {
    const map = {
      'En revision': 'bg-yellow-100 text-yellow-800 border border-yellow-300',
      'Aprobado': 'bg-green-100 text-green-800 border border-green-300',
      'Rechazado': 'bg-red-100 text-red-800 border border-red-300'
    };
    return map?.[estado] || 'bg-gray-100 text-gray-700 border border-gray-300';
  };

  const getAccionIcon = (accion) => {
    if (accion === 'Solicitud Creada') return { icon: 'FilePlus', color: 'text-white', bg: 'bg-primary bg-opacity-10' };
    if (accion === 'Aprobado') return { icon: 'CheckCircle', color: 'text-white', bg: 'bg-success bg-opacity-10' };
    if (accion === 'Rechazado') return { icon: 'XCircle', color: 'text-white', bg: 'bg-error bg-opacity-10' };
    return { icon: 'Clock', color: 'text-primary', bg: 'bg-muted' };
  };

  const handleConceptSubmit = async (e) => {
    e?.preventDefault();
    if (!projectId) {
      alert('No se encontró el ID del proyecto');
      return;
    }
    setSavingConcepto(true);
    const { data, error } = await conceptoService?.addConcepto({
      proyectoId: projectId,
      clave: newConcept?.clave,
      concepto: newConcept?.concepto,
      unidad: newConcept?.unidad,
      cantidad: newConcept?.cantidad,
      precioUnitario: newConcept?.precioUnitario,
      progreso: 0,
    });
    setSavingConcepto(false);
    if (error) {
      alert('Error al agregar el concepto: ' + (error?.message || 'Error desconocido'));
      return;
    }
    setConceptCatalog((prev) => [...prev, data]);
    setIsConceptModalOpen(false);
    setNewConcept(emptyConcepto);
    onRefetch?.();
  };

  const handleEditConceptSubmit = async (e) => {
    e?.preventDefault();
    if (!editingConcepto?.id) return;
    setSavingConcepto(true);
    const { data, error } = await conceptoService?.updateConcepto(editingConcepto?.id, {
      clave: editConcept?.clave,
      concepto: editConcept?.concepto,
      unidad: editConcept?.unidad,
      cantidad: editConcept?.cantidad,
      precioUnitario: editConcept?.precioUnitario,
      progreso: editConcept?.progreso,
      proyectoId: projectId,
    });
    setSavingConcepto(false);
    if (error) {
      alert('Error al actualizar el concepto: ' + (error?.message || 'Error desconocido'));
      return;
    }
    setConceptCatalog((prev) => prev?.map((c) => c?.id === editingConcepto?.id ? data : c));
    setIsEditModalOpen(false);
    setEditingConcepto(null);
    onRefetch?.();
  };

  const handleDeleteConcept = async (conceptId) => {
    if (!window.confirm('¿Está seguro de que desea eliminar este concepto?')) return;
    const { error } = await conceptoService?.deleteConcepto(conceptId, projectId);
    if (error) {
      alert('Error al eliminar el concepto: ' + (error?.message || 'Error desconocido'));
      return;
    }
    setConceptCatalog((prev) => prev?.filter((c) => c?.id !== conceptId));
    onRefetch?.();
  };

  const handleAddConcept = () => {
    setNewConcept(emptyConcepto);
    setIsConceptModalOpen(true);
  };

  const handleImportExcel = () => {
    setImportFile(null);
    setImportPreview([]);
    setImportError(null);
    setIsImportModalOpen(true);
  };

  const handleFileChange = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    setImportFile(file);
    setImportError(null);
    setImportLoading(true);
    try {
      const XLSX = await import('xlsx');
      const arrayBuffer = await file?.arrayBuffer();
      const workbook = XLSX?.read(arrayBuffer, { type: 'array', cellStyles: true });
      const sheetName = workbook?.SheetNames?.[0];
      const sheet = workbook?.Sheets?.[sheetName];

      // Get sheet range
      const range = XLSX?.utils?.decode_range(sheet?.['!ref'] || 'A1');

      // Find header row by looking for CONCEPTO or SECCION keyword
      let headerRow = -1;
      let colMap = { seccion: -1, concepto: -1, unidad: -1, cantidad: -1, pu: -1, importe: -1 };

      for (let r = range?.s?.r; r <= Math.min(range?.e?.r, 20); r++) {
        for (let c = range?.s?.c; c <= range?.e?.c; c++) {
          const cell = sheet?.[XLSX?.utils?.encode_cell({ r, c })];
          if (!cell) continue;
          const val = String(cell?.v || '')?.trim()?.toUpperCase();
          if (val === 'CONCEPTO') { headerRow = r; colMap.concepto = c; }
          if (val === 'SECCION' || val === 'SECCIÓN') colMap.seccion = c;
          if (val === 'UNID' || val === 'UNID.' || val === 'UNIDAD') colMap.unidad = c;
          if (val === 'CANT' || val === 'CANT.' || val === 'CANTIDAD') colMap.cantidad = c;
          if (val === 'PU' || val === 'P.U.' || val === 'PRECIO UNITARIO') colMap.pu = c;
          if (val === 'IMPORTE') colMap.importe = c;
        }
        if (headerRow !== -1) break;
      }

      if (headerRow === -1) {
        // Try to auto-detect columns by position if no header found
        // Scan first few rows for data pattern
        setImportError('No se encontró la fila de encabezados. Asegúrate de que el Excel tenga columnas: SECCION, CONCEPTO, UNID, CANT, PU, IMPORTE');
        setImportLoading(false);
        return;
      }

      // Parse merged cells for SECCION column
      const merges = sheet?.['!merges'] || [];
      const mergedSeccionValues = {};
      for (const merge of merges) {
        if (merge?.s?.c === colMap?.seccion || colMap?.seccion === -1) {
          const topCell = sheet?.[XLSX?.utils?.encode_cell({ r: merge?.s?.r, c: merge?.s?.c })];
          const val = topCell ? String(topCell?.v || '')?.trim() : '';
          for (let mr = merge?.s?.r; mr <= merge?.e?.r; mr++) {
            mergedSeccionValues[mr] = val;
          }
        }
      }

      // Parse data rows
      const parsed = [];
      let currentSeccion = '';

      for (let r = headerRow + 1; r <= range?.e?.r; r++) {
        const getCell = (col) => {
          if (col === -1) return null;
          const cell = sheet?.[XLSX?.utils?.encode_cell({ r, c: col })];
          return cell ? cell?.v : null;
        };

        // Handle SECCION - check merged cell map first, then direct cell value
        if (colMap?.seccion !== -1) {
          const mergedVal = mergedSeccionValues?.[r];
          if (mergedVal !== undefined && mergedVal !== '') {
            currentSeccion = mergedVal;
          } else {
            const directVal = getCell(colMap?.seccion);
            if (directVal !== null && directVal !== undefined && String(directVal)?.trim() !== '') {
              currentSeccion = String(directVal)?.trim();
            }
          }
        }

        const concepto = getCell(colMap?.concepto);
        const unidad = getCell(colMap?.unidad);
        const cantidad = getCell(colMap?.cantidad);
        const pu = getCell(colMap?.pu);
        const importe = getCell(colMap?.importe);

        // Count populated columns (excluding seccion)
        const populated = [concepto, unidad, cantidad, pu, importe]?.filter(
          (v) => v !== null && v !== undefined && String(v)?.trim() !== ''
        );

        // Only include rows with 3 or more populated columns
        if (populated?.length < 3) continue;

        // Skip rows that only have importe value (less than 3 cols)
        parsed?.push({
          seccion: currentSeccion,
          concepto: concepto !== null ? String(concepto)?.trim() : '',
          unidad: unidad !== null ? String(unidad)?.trim() : '',
          cantidad: cantidad !== null ? parseFloat(cantidad) || 0 : 0,
          precioUnitario: pu !== null ? parseFloat(pu) || 0 : 0,
          importe: importe !== null ? parseFloat(importe) || 0 : 0,
        });
      }

      if (parsed?.length === 0) {
        setImportError('No se encontraron filas válidas en el archivo. Verifica que el Excel tenga el formato correcto.');
        setImportLoading(false);
        return;
      }

      setImportPreview(parsed);
    } catch (err) {
      console.error('Error parsing Excel:', err);
      setImportError('Error al leer el archivo Excel: ' + (err?.message || 'Error desconocido'));
    }
    setImportLoading(false);
  };

  const handleImportSubmit = async () => {
    if (!importPreview?.length || !projectId) return;
    setImportSaving(true);
    let successCount = 0;
    let errorCount = 0;
    for (const row of importPreview) {
      const { error } = await conceptoService?.addConcepto({
        proyectoId: projectId,
        clave: row?.seccion || '',
        concepto: row?.concepto,
        unidad: row?.unidad || 'm²',
        cantidad: row?.cantidad,
        precioUnitario: row?.precioUnitario,
      });
      if (error) errorCount++;
      else successCount++;
    }
    setImportSaving(false);
    if (errorCount > 0) {
      alert(`Importación completada: ${successCount} conceptos importados, ${errorCount} errores.`);
    } else {
      alert(`Se importaron ${successCount} conceptos exitosamente.`);
    }
    setIsImportModalOpen(false);
    setImportFile(null);
    setImportPreview([]);
    fetchConceptos();
    onRefetch?.();
  };

  const handleExportPDF2 = async () => {
    const doc = new jsPDF('p', 'mm', 'a4');

    const margin = 20;
    const pageWidth = doc?.internal?.pageSize?.getWidth();
    const pageHeight = doc?.internal?.pageSize?.getHeight();
    const contentWidth = pageWidth - margin * 2;

    // ── Dynamic data ──────────────────────────────────────────────────────────
    const today = new Date()?.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const quoteNum = String(projectData?.presupuestoId || '')?.slice(-6)?.padStart(6, '0') || '000001';
    console.log(projectData);
    const projectName = projectData?.name || 'Sin Nombre';
    const clientName = projectData?.client || 'Sin Cliente';
    const contactName = projectData?.contactName || '';
    const location = projectData?.location || '';
    const responsible = projectData?.responsible || 'Sin Asignar';
    const address =  projectData?.clientAddress || '';
    const clientPhone =  projectData?.clientPhone || '';

    const clientFields = [
      { label: 'Nombre', value: contactName },
      { label: 'Cliente', value: clientName },
      { label: 'Ubicación', value: address },
      { label: 'Telefono', value: clientPhone},
    ];

    

    // =========================================================
    // ENCABEZADO
    // =========================================================

    const headerLogoWidth = 50;
    const headerLogoHeight = 20;
    const logoX = margin;
    const logoY = 18;

    // Carga del logo
    let logoLoaded = false;
    try {
      const logoUrl = '/assets/images/Logo_SOE-1773943037676.png';
      const response = await fetch(logoUrl);
      const blob = await response?.blob();
      const reader = new FileReader();
      await new Promise((resolve) => {
        reader.onload = () => {
          try {
            doc.addImage(reader.result, 'PNG', logoX, logoY, headerLogoWidth, headerLogoHeight);
            logoLoaded = true;
          } catch (e) {
            console.warn('No se pudo insertar el logo:', e);
          }
          resolve();
        };
        reader.readAsDataURL(blob);
      });
    } catch (e) {
      console.warn('Error cargando logo:', e);
    }

    // ------------------ TEXTO ARRIBA DEL LOGO ------------------
    doc?.setFont('helvetica', 'bold');
    doc?.setFontSize(8);
    doc?.setTextColor(128, 128, 128);

    const headerText = 'Soluciones Ecológicas de Monterrey';

    // Calculamos posición X para que el área del texto coincida con el logo
    const textAreaX = logoX;
    const textAreaWidth = headerLogoWidth;
    const textY = logoY - 2; // un poco arriba del logo

    // Usamos splitTextToSize para ajustar el texto al ancho del logo
    const wrappedText = doc?.splitTextToSize(headerText, textAreaWidth);

    // Dibujamos cada línea centrada dentro del área del logo
    wrappedText?.forEach((line, i) => {
      const lineWidth = doc?.getTextWidth(line);
      const lineX = textAreaX + (textAreaWidth / 2) - (lineWidth / 2);
      doc?.text(line, lineX, textY + i * 4.5); // 4.5mm entre líneas
    });
    /*
    doc?.setFont('helvetica', 'normal');
    doc?.setFontSize(8);
    doc?.setTextColor(80, 80, 80);
    doc?.text('Arquitectura  |  Diseño  |  Construcción', textStartX, 22);
    */
    doc?.setFont('helvetica', 'bold');
    doc?.setFontSize(18);
    doc?.setTextColor(30, 30, 30);
    doc?.text('Cotización', pageWidth - margin, 16, { align: 'right' });

    doc?.setFont('helvetica', 'normal');
    doc?.setFontSize(9);
    doc?.setTextColor(80, 80, 80);
    doc?.text(`Fecha: ${today}`, pageWidth - margin, 24, { align: 'right' });
    //doc?.text(`N.º de cotización: ${quoteNum}`, pageWidth - margin, 30, { align: 'right' });

    // Divider below header
    let y = 42;
    doc?.setDrawColor(30, 64, 175);
    doc?.setLineWidth(0.5);
    doc?.line(margin, y, pageWidth - margin, y);

    // =========================================================
    // BLOQUE CLIENTE
    // =========================================================

    y += 8;
    doc?.setFontSize(9);
    doc?.setFont('helvetica', 'bold');
    doc?.setTextColor(30, 64, 175);
    doc?.text('Atención:', margin, y);

    y += 6;
    doc?.setFont('helvetica', 'normal');
    doc?.setFontSize(8.5);
    doc?.setTextColor(50, 50, 50);
    /*
    const clientLines = [contactName, clientName, location]?.filter(Boolean);
    clientLines?.forEach((line) => {
      const wrapped = doc?.splitTextToSize(line, contentWidth * 0.55);
      doc?.text(wrapped, margin, y);
      y += wrapped?.length * 5;
    });
    */
    const clientLines = clientFields?.filter(f => f?.value);

    clientLines?.forEach(({ label, value }) => {
      const lineText = `${label}: ${value}`;
      const wrapped = doc?.splitTextToSize(lineText, contentWidth * 0.55);
      doc?.text(wrapped, margin, y);
      y += wrapped?.length * 5; // subimos la posición vertical para la siguiente línea
    });

    // =========================================================
    // PROYECTO
    // =========================================================

    y += 6;
    doc?.setFont('helvetica', 'bold');
    doc?.setFontSize(9);
    doc?.setTextColor(30, 64, 175);
    doc?.text('Nombre del proyecto:', margin, y);

    y += 6;
    doc?.setFont('helvetica', 'bold');
    doc?.setFontSize(9);
    doc?.setTextColor(30, 30, 30);
    const projWrapped = doc?.splitTextToSize(projectName, contentWidth);
    doc?.text(projWrapped, margin, y);
    y += projWrapped?.length * 5 + 3;

    doc?.setFont('helvetica', 'normal');
    doc?.setFontSize(8.5);
    doc?.setTextColor(80, 80, 80);
    //doc?.text(`Responsable: ${responsible}`, margin, y);
    y += 5;

    // =========================================================
    // TABLA DE CONCEPTOS
    // =========================================================

    //const colorPrimary = [30, 64, 175];
    const colorPrimary = [240, 240, 240];
    const colorWhite = [255, 255, 255];
    const colorDark = [30, 30, 30];

    const tableBody = [];

    conceptCatalog?.forEach((item) => {
      const qty = item?.cantidad_inicial != null ? String(item?.cantidad_inicial) : '';
      const pu = item?.precio_unitario_inicial != null ? formatCurrency(item?.precio_unitario_inicial) : '';
      const importe = item?.importe_inicial != null ? formatCurrency(item?.importe_inicial) : '';
      tableBody?.push([
        qty,
        item?.concepto || '',
        pu,
        item?.unidad || '',
        importe,
      ]);
    });

    // If no concepts, add placeholder row
    if (tableBody?.length === 0) {
      tableBody?.push([{ content: 'Sin conceptos registrados', colSpan: 5, styles: { halign: 'center', textColor: [120, 120, 120] } }]);
    }

    const totalImporte = conceptCatalog?.reduce((sum, c) => sum + (parseFloat(c?.importe_inicial) || 0), 0);
    const iva = totalImporte * 0.16;
    const total = totalImporte + iva;

    autoTable(doc, {
      startY: y,
      head: [[
        { content: 'CANTIDAD', styles: { halign: 'center' } },
        { content: 'DESCRIPCIÓN', styles: { halign: 'center' } },
        { content: 'PRECIO POR UNIDAD', styles: { halign: 'center' } },
        { content: 'UNIDAD', styles: { halign: 'center' } },
        { content: 'IMPORTE', styles: { halign: 'center' } },
      ]],
      body: tableBody,
      margin: { left: margin, right: margin },
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
        textColor: colorDark,
        lineColor: [210, 218, 240],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: colorPrimary,
        textColor: colorDark,
        fontStyle: 'bold',
        fontSize: 8.5,
        cellPadding: 3,
      },
      alternateRowStyles: { fillColor: [248, 250, 255] },
      columnStyles: {
        0: { cellWidth: 22, halign: 'center' },
        1: { cellWidth: 'auto', halign: 'left' },
        2: { cellWidth: 35, halign: 'right' },
        3: { cellWidth: 18, halign: 'center' },
        4: { cellWidth: 30, halign: 'right' },
      },
      didParseCell: (data) => {
        if (data?.row?.raw?.[0]?.colSpan === 5) {
          data.cell.styles.fillColor = colorPrimary;
          data.cell.styles.textColor = colorDark;
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });

    // =========================================================
    // TOTALES
    // =========================================================

    const finalY = doc?.lastAutoTable?.finalY + 8;
    //const summaryX = pageWidth - margin - 72;
    //const summaryW = 50;

    const summaryRows = [
      ['SUBTOTAL:', formatCurrency(totalImporte)],
      ['I.V.A. (16%):', formatCurrency(iva)],
      ['TOTAL:', formatCurrency(total)],
    ];
    /*
    summaryRows?.forEach(([label, value], idx) => {
      const rowY = finalY + idx * 8;
      const isTotal = idx === 2;

      if (isTotal) {
        doc?.setFillColor(...colorPrimary);
        doc?.rect(summaryX, rowY - 5, summaryW, 8, 'F');
        doc?.setTextColor(...colorDark);
      } else {
        doc?.setFillColor(240, 245, 255);
        doc?.rect(summaryX, rowY - 5, summaryW, 8, 'F');
        doc?.setTextColor(80, 80, 80);
      }

      doc?.setFontSize(8.5);
      doc?.setFont('helvetica', isTotal ? 'bold' : 'normal');
      doc?.text(label, summaryX + 3, rowY);
      const rightX = pageWidth - margin - 3; // siempre pegado al borde derecho
      doc?.text(value, rightX, rowY, { align: 'right' });
      //doc?.text(value, summaryX + summaryW - 3, rowY, { align: 'right' });
    });
    */
    const summaryW = 72; // ancho del recuadro
    const summaryX = pageWidth - margin - summaryW; // alineado a la derecha
    const rowHeight = 6; // altura de la fila

    summaryRows?.forEach(([label, value], idx) => {
      const rowY = finalY + idx * rowHeight;
      const isTotal = idx === 2;

      // Dibujamos el rectángulo
      if (isTotal) {
        doc?.setFillColor(...colorPrimary);
      } else {
        doc?.setFillColor(240, 245, 255);
      }
      doc?.rect(summaryX, rowY - 4, summaryW, rowHeight, 'F');

      doc?.setFont('helvetica', isTotal ? 'bold' : 'normal');
      if (isTotal) { doc?.setTextColor(30,30,30); } else { doc?.setTextColor(30, 30, 30); }
      doc?.setFontSize(8.5);

      // Label left-aligned inside box
      const labelX = summaryX + 3;
      doc?.text(label, labelX, rowY);

      // Value right-aligned to right edge of box
      const valueX = summaryX + summaryW - 3;
      doc?.text(value, valueX, rowY, { align: 'right' });
    });

    // =========================================================
    // TEXTO FINAL / FOOTER
    // =========================================================

    const footerY = pageHeight - 22;
    doc?.setDrawColor(...colorPrimary);
    doc?.setLineWidth(0.4);
    doc?.line(margin, footerY, pageWidth - margin, footerY);

    doc?.setTextColor(80, 80, 80);
    doc?.setFontSize(7.5);
    doc?.setFont('helvetica', 'normal');
    const contactLine = `Si tiene cualquier tipo de pregunta acerca de esta oferta, póngase en contacto con ${responsible}.`;
    const contactWrapped = doc?.splitTextToSize(contactLine, contentWidth);
    doc?.text(contactWrapped, margin, footerY + 5);

    doc?.setTextColor(...colorDark);
    doc?.setFontSize(9);
    doc?.setFont('helvetica', 'bold');
    doc?.text('GRACIAS POR SU CONFIANZA.', pageWidth / 2, footerY + 14, { align: 'center' });

    // =========================================================
    // GUARDAR
    // =========================================================

    const safeName = (projectData?.name || 'cotizacion')?.replace(/\s+/g, '_')?.toLowerCase();
    doc?.save(`${safeName}_cotizacion.pdf`);
  };

  // Compute and report budget status
  React.useEffect(() => {
    if (budgetManualCompleted) {
      onStatusChange?.('completado');
      return;
    }
    if (conceptCatalog?.length > 0) {
      onStatusChange?.('en_progreso');
    } else {
      onStatusChange?.('pendiente');
    }
  }, [conceptCatalog, budgetManualCompleted]);

  return (
    <div className="space-y-6">
      {/* Budget status banner */}
      {!budgetManualCompleted && conceptCatalog?.length > 0 && (
        <div className="flex items-center justify-between bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block" />
            <span className="text-sm font-medium text-yellow-800">Presupuesto en progreso — tiene conceptos registrados</span>
          </div>
          <button
            onClick={() => setBudgetManualCompleted(true)}
            className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-md hover:bg-green-700 transition-colors"
          >
            Marcar Completo
          </button>
        </div>
      )}
      {budgetManualCompleted && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
          <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" />
          <span className="text-sm font-medium text-green-800">Presupuesto completado</span>
          <button
            onClick={() => setBudgetManualCompleted(false)}
            className="ml-auto px-3 py-1 text-xs text-green-700 underline hover:no-underline"
          >
            Desmarcar
          </button>
        </div>
      )}
      {/* Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-card rounded-lg border border-border p-4 md:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 bg-primary bg-opacity-10 rounded-lg">
              <Icon name="DollarSign" size={24} className="text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">Monto Inicial</p>
              <p className="text-xl md:text-2xl font-heading font-semibold text-foreground data-text truncate">
                {estimatedAmountFormatted}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border p-4 md:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 bg-accent bg-opacity-10 rounded-lg">
              <Icon name="TrendingUp" size={24} className="text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">Monto Final</p>
              {loadingMonto ? (
                <div className="flex items-center gap-2 mt-1">
                  <Icon name="Loader2" size={16} className="animate-spin text-accent" />
                  <span className="text-sm text-muted-foreground">Calculando...</span>
                </div>
              ) : (
                <p className="text-xl md:text-2xl font-heading font-semibold text-foreground data-text truncate">
                  {finalAmountFormatted}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-1">Σ Catálogo de conceptos</p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border p-4 md:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className={`flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-lg ${
              variance >= 0 ? 'bg-error bg-opacity-10' : 'bg-success bg-opacity-10'
            }`}>
              <Icon
                name={variance >= 0 ? 'AlertTriangle' : 'CheckCircle'}
                size={24}
                className={variance >= 0 ? 'text-error' : 'text-success'}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">Variación</p>
              <p className={`text-xl md:text-2xl font-heading font-semibold data-text truncate ${
                variance >= 0 ? 'text-error' : 'text-success'
              }`}>
                {variance >= 0 ? '+' : ''}{percentage}%
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* Catálogo de Conceptos - Obra */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
              Catálogo de Conceptos
            </h3>
            <p className="text-sm text-muted-foreground mt-1">Sección: Obra</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" iconName="FileDown" iconPosition="left" onClick={handleExportPDF2}>
              Exportar Información
            </Button>
            <Button variant="outline" iconName="Upload" iconPosition="left" onClick={handleImportExcel}>
              Importar desde Excel
            </Button>
            <Button variant="default" iconName="Plus" iconPosition="left" onClick={handleAddConcept}>
              Agregar Concepto
            </Button>
          </div>
        </div>

        {loadingConceptos ? (
          <div className="flex items-center justify-center py-10">
            <Icon name="Loader" size={24} className="text-primary animate-spin" />
            <span className="ml-2 text-muted-foreground">Cargando conceptos...</span>
          </div>
        ) : conceptosError ? (
          <div className="flex items-center gap-2 py-6 text-error">
            <Icon name="AlertCircle" size={18} />
            <span className="text-sm">{conceptosError}</span>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-card z-10">
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Sección</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Concepto</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Unidad</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Cantidad</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">P. Unitario</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Importe</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {conceptCatalog?.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted-foreground text-sm">
                      No hay conceptos registrados. Agrega el primer concepto.
                    </td>
                  </tr>
                ) : (
                  conceptCatalog?.map((item) => (
                    <tr key={item?.id} className="border-b border-border hover:bg-background transition-colors">
                      <td className="py-3 px-4 text-sm text-foreground font-medium data-text">{item?.clave}</td>
                      <td className="py-3 px-4 text-sm text-foreground">{item?.concepto}</td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">{item?.unidad}</td>
                      <td className="py-3 px-4 text-sm text-foreground data-text">{item?.cantidad_inicial}</td>
                      <td className="py-3 px-4 text-sm text-foreground data-text">{formatCurrency(item?.precio_unitario_inicial)}</td>
                      <td className="py-3 px-4 text-sm text-foreground font-semibold data-text">{formatCurrency(item?.importe_inicial)}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            className="p-1 hover:bg-background rounded transition-colors"
                            title="Eliminar"
                            onClick={() => handleDeleteConcept(item?.id)}>
                            <Icon name="Trash2" size={18} className="text-error" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {conceptCatalog?.length > 0 && (
<tfoot>
{(() => {
  const subtotal =
    conceptCatalog?.reduce(
      (sum, c) => sum + (parseFloat(c?.importe_inicial) || 0),
      0
    ) || 0;

  const iva = subtotal * 0.16;
  const total = subtotal + iva;

  return (
    <>
      <tr className="border-t-2 border-border bg-muted">
        <td
          colSpan={5}
          className="py-3 px-4 text-sm font-semibold text-foreground text-right"
        >
          Subtotal:
        </td>

        <td className="py-3 px-4 text-sm font-bold text-foreground data-text">
          {formatCurrency(subtotal)}
        </td>

        <td />
      </tr>

      <tr className="bg-muted">
        <td
          colSpan={5}
          className="py-3 px-4 text-sm font-semibold text-foreground text-right"
        >
          IVA (16%):
        </td>

        <td className="py-3 px-4 text-sm font-bold text-foreground data-text">
          {formatCurrency(iva)}
        </td>

        <td />
      </tr>

      <tr className="bg-muted">
        <td
          colSpan={5}
          className="py-3 px-4 text-sm font-semibold text-primary text-right"
        >
          Total:
        </td>

        <td className="py-3 px-4 text-lg font-bold text-primary data-text">
          {formatCurrency(total)}
        </td>

        <td />
      </tr>
    </>
  );
})()}
</tfoot>
              )}
            </table>
          </div>
        )}
      </div>
      {/* Budget Requests Section */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Icon name="RefreshCw" size={20} className="text-primary" />
            <h3 className="text-lg font-heading font-semibold text-foreground">
              Solicitudes de Actualización de Presupuesto
            </h3>
          </div>
          <Button
            variant="default"
            iconName="Plus"
            iconPosition="left"
            onClick={handleOpenUpdateModal}
          >
            Actualizar presupuesto
          </Button>
        </div>

        {loadingRequests ? (
          <div className="flex items-center justify-center py-8">
            <Icon name="Loader2" size={24} className="animate-spin text-primary mr-2" />
            <span className="text-muted-foreground">Cargando solicitudes...</span>
          </div>
        ) : requests?.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Icon name="FileX" size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">No hay solicitudes de actualización registradas.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Fecha</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Monto Incial Actual</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Monto Nuevo Inicial</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Motivo</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Estado</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Historial</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Acción</th>
                </tr>
              </thead>
              <tbody>
                {requests?.map((req) => (
                  <tr key={req?.id} className="border-b border-border hover:bg-muted hover:bg-opacity-30 transition-colors">
                    <td className="py-3 px-3 text-foreground whitespace-nowrap">{formatDate(req?.fechaSolicitud)}</td>
                    <td className="py-3 px-3 text-foreground">{formatCurrency(req?.montoActual)}</td>
                    <td className="py-3 px-3 text-foreground">{formatCurrency(req?.montoNuevo)}</td>
                    <td className="py-3 px-3 text-muted-foreground max-w-xs truncate" title={req?.motivo}>{req?.motivo}</td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${getEstadoBadge(req?.estado)}`}>
                        {req?.estado}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <button
                        onClick={() => handleOpenHistory(req)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-primary border border-primary border-opacity-40 rounded-md hover:bg-primary hover:bg-opacity-10 transition-colors"
                      >
                        <Icon name="History" size={12} />
                        Ver
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      {req?.estado === 'En revision' ? (
                        <button
                          onClick={() => handleOpenActionModal(req)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-primary text-white rounded-md hover:bg-primary/90 transition-colors"
                        >
                          <Icon name="Settings" size={12} />
                          Acción
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-muted text-muted-foreground rounded-md cursor-not-allowed" title="Este registro ya fue procesado y no puede modificarse">
                          <Icon name="Lock" size={12} />
                          Procesado
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Variance Alert */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex items-center gap-3 mb-4">
          <Icon name="AlertCircle" size={20} className="text-warning" />
          <h3 className="text-lg font-heading font-semibold text-foreground">Alertas de Variación</h3>
        </div>
        {variance > 0 && (
          <div className="p-4 bg-error bg-opacity-10 border border-error rounded-lg">
            <div className="flex items-start gap-3">
              <Icon name="AlertTriangle" size={20} className="text-white flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium mb-1 text-[rgba(245,244,244,1)]">Sobrecosto Detectado</p>
                <p className="text-sm text-[rgba(216,217,223,1)]">
                  El presupuesto final excede el monto estimado en ${Math.abs(variance)?.toLocaleString('es-MX', { minimumFractionDigits: 2 })} ({percentage}%). Se recomienda revisar y justificar el incremento.
                </p>
              </div>
            </div>
          </div>
        )}
        {variance < 0 && (
          <div className="p-4 bg-success bg-opacity-10 border border-success rounded-lg">
            <div className="flex items-start gap-3">
              <Icon name="CheckCircle" size={20} className="text-white flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-white mb-1">Ahorro Identificado</p>
                <p className="text-sm text-white">
                  El presupuesto final es menor al estimado en ${Math.abs(variance)?.toLocaleString('es-MX', { minimumFractionDigits: 2 })} ({Math.abs(parseFloat(percentage))}%). Excelente gestión de costos.
                </p>
              </div>
            </div>
          </div>
        )}
        {variance === 0 && (
          <div className="p-4 bg-muted bg-opacity-50 border border-border rounded-lg">
            <div className="flex items-start gap-3">
              <Icon name="Info" size={20} className="text-muted-foreground flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground mb-1">Presupuesto Ajustado</p>
                <p className="text-sm text-muted-foreground">El presupuesto final coincide con el monto estimado. No hay variaciones registradas.</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Actualizar Presupuesto */}
      {showUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-card rounded-xl border border-border shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div className="flex items-center gap-2">
                <Icon name="RefreshCw" size={20} className="text-primary" />
                <h2 className="text-lg font-heading font-semibold text-foreground">Actualizar Presupuesto</h2>
              </div>
              <button onClick={handleCloseUpdateModal} className="text-muted-foreground hover:text-foreground transition-colors">
                <Icon name="X" size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">Monto Inicial Actual</label>
                <div className="px-3 py-2 bg-muted bg-opacity-50 rounded-lg border border-border text-foreground text-sm">
                  {estimatedAmountFormatted}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Nuevo Inicial Estimado <span className="text-error">*</span></label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={montoNuevo}
                  onChange={(e) => setMontoNuevo(e?.target?.value)}
                  placeholder="Ej: 9500000"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Motivo <span className="text-error">*</span></label>
                <textarea
                  value={motivo}
                  onChange={(e) => setMotivo(e?.target?.value)}
                  placeholder="Describe el motivo de la actualización..."
                  rows={3}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                />
              </div>
              {user?.email && (
                <div className="flex items-center gap-2 p-2 bg-muted bg-opacity-40 rounded-lg">
                  <Icon name="User" size={14} className="text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Solicitante: <span className="text-foreground font-medium">{user?.email}</span></p>
                </div>
              )}
              {saveError && (
                <div className="flex items-center gap-2 p-3 bg-error bg-opacity-10 border border-error rounded-lg">
                  <Icon name="AlertCircle" size={16} className="text-error flex-shrink-0" />
                  <p className="text-sm text-error">{saveError}</p>
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
              <button
                onClick={handleCloseUpdateModal}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveRequest}
                disabled={savingRequest}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-60 transition-colors"
              >
                {savingRequest && <Icon name="Loader2" size={14} className="animate-spin" />}
                Guardar Solicitud
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Acción (Aprobar / Rechazar / En revision) */}
      {showActionModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-card rounded-xl border border-border shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div className="flex items-center gap-2">
                <Icon name="Settings" size={20} className="text-primary" />
                <h2 className="text-lg font-heading font-semibold text-foreground">Acción de Solicitud</h2>
              </div>
              <button onClick={handleCloseActionModal} className="text-muted-foreground hover:text-foreground transition-colors">
                <Icon name="X" size={20} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Monto Inicial Actual</p>
                  <p className="font-medium text-foreground">{formatCurrency(selectedRequest?.montoActual)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Nuevo Monto Inicial</p>
                  <p className="font-medium text-foreground">{formatCurrency(selectedRequest?.montoNuevo)}</p>
                </div>
              </div>
              <div className="text-sm">
                <p className="text-muted-foreground">Motivo</p>
                <p className="text-foreground mt-1">{selectedRequest?.motivo}</p>
              </div>
              <div className="text-sm">
                <p className="text-muted-foreground">Estado actual</p>
                <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium mt-1 ${getEstadoBadge(selectedRequest?.estado)}`}>
                  {selectedRequest?.estado}
                </span>
              </div>
              {user?.email && (
                <div className="flex items-center gap-2 p-2 bg-muted bg-opacity-40 rounded-lg">
                  <Icon name="User" size={14} className="text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Responsable: <span className="text-foreground font-medium">{user?.email}</span></p>
                </div>
              )}
              {actionError && (
                <div className="flex items-center gap-2 p-3 bg-error bg-opacity-10 border border-error rounded-lg">
                  <Icon name="AlertCircle" size={16} className="text-error flex-shrink-0" />
                  <p className="text-sm text-error">{actionError}</p>
                </div>
              )}
              <p className="text-sm text-muted-foreground pt-1">Selecciona una acción para esta solicitud:</p>
            </div>
            <div className="flex items-center justify-end gap-3 p-5 border-t border-border flex-wrap">
              <button
                onClick={handleCloseActionModal}
                disabled={actionLoading}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground border border-border rounded-lg hover:bg-muted transition-colors"
              >
                En revisión
              </button>
              <button
                onClick={() => handleRequestAction('reject')}
                disabled={actionLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-error text-white rounded-lg hover:bg-error/90 disabled:opacity-60 transition-colors"
              >
                {actionLoading && pendingAction === 'reject' && <Icon name="Loader2" size={14} className="animate-spin" />}
                Rechazar
              </button>
              <button
                onClick={() => handleRequestAction('approve')}
                disabled={actionLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-success text-white rounded-lg hover:bg-success/90 disabled:opacity-60 transition-colors"
              >
                {actionLoading && pendingAction === 'approve' && <Icon name="Loader2" size={14} className="animate-spin" />}
                Aprobar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirmación de Acción */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black bg-opacity-60 p-4">
          <div className="bg-card rounded-xl border border-border shadow-2xl w-full max-w-sm">
            <div className="flex items-center gap-3 p-5 border-b border-border">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                pendingAction === 'approve' ? 'bg-success bg-opacity-15' : 'bg-error bg-opacity-15'
              }`}>
                <Icon
                  name={pendingAction === 'approve' ? 'CheckCircle' : 'XCircle'}
                  size={22}
                  className={pendingAction === 'approve' ? 'text-success' : 'text-error'}
                />
              </div>
              <div>
                <h2 className="text-base font-heading font-semibold text-foreground">
                  {pendingAction === 'approve' ? 'Confirmar Aprobación' : 'Confirmar Rechazo'}
                </h2>
                <p className="text-xs text-muted-foreground">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-start gap-3 p-3 bg-warning bg-opacity-10 border border-warning border-opacity-40 rounded-lg mb-4">
                <Icon name="AlertTriangle" size={18} className="text-warning flex-shrink-0 mt-0.5" />
                <p className="text-sm text-white">
                  <span className="font-medium">¡Precaución!</span> Una vez que {pendingAction === 'approve' ? 'apruebes' : 'rechaces'} esta solicitud, el registro quedará bloqueado y no podrás realizar ninguna otra acción sobre él.
                </p>
              </div>
              {selectedRequest && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Monto nuevo:</span>
                    <span className="font-medium text-foreground">{formatCurrency(selectedRequest?.montoNuevo)}</span>
                  </div>
                  {pendingAction === 'approve' && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Efecto:</span>
                      <span className="font-medium text-success">Se actualizará el monto inicial</span>
                    </div>
                  )}
                  {pendingAction === 'reject' && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Efecto:</span>
                      <span className="font-medium text-error">No se realizarán cambios al presupuesto</span>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
              <button
                onClick={handleCancelConfirm}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmAction}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${
                  pendingAction === 'approve' ? 'bg-success hover:bg-success/90' : 'bg-error hover:bg-error/90'
                }`}
              >
                <Icon name={pendingAction === 'approve' ? 'Check' : 'X'} size={14} />
                {pendingAction === 'approve' ? 'Sí, Aprobar' : 'Sí, Rechazar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Historial de Solicitud */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-card rounded-xl border border-border shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div className="flex items-center gap-2">
                <Icon name="History" size={20} className="text-primary" />
                <h2 className="text-lg font-heading font-semibold text-foreground">Historial de Solicitud</h2>
              </div>
              <button onClick={handleCloseHistory} className="text-muted-foreground hover:text-foreground transition-colors">
                <Icon name="X" size={20} />
              </button>
            </div>

            {historyRequest && (
              <div className="px-5 pt-4 pb-2">
                <div className="grid grid-cols-2 gap-3 p-3 bg-muted bg-opacity-40 rounded-lg">
                  <div>
                    <p className="text-muted-foreground text-xs">Monto Inicial Actual</p>
                    <p className="font-medium text-foreground">{formatCurrency(historyRequest?.montoActual)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Nuevo Monto Inicial</p>
                    <p className="font-medium text-foreground">{formatCurrency(historyRequest?.montoNuevo)}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground text-xs">Motivo</p>
                    <p className="text-foreground text-xs mt-0.5">{historyRequest?.motivo}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="p-5 max-h-80 overflow-y-auto">
              {loadingHistory ? (
                <div className="flex items-center justify-center py-8">
                  <Icon name="Loader2" size={22} className="animate-spin text-primary mr-2" />
                  <span className="text-muted-foreground text-sm">Cargando historial...</span>
                </div>
              ) : history?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Icon name="ClipboardList" size={28} className="mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No hay registros en el historial.</p>
                </div>
              ) : (
                <div className="relative">
                  {/* Timeline line */}
                  <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />
                  <div className="space-y-4">
                    {history?.map((entry, idx) => {
                      const { icon, color, bg } = getAccionIcon(entry?.accion);
                      return (
                        <div key={entry?.id || idx} className="flex gap-4 relative">
                          <div className={`flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full border-2 border-card z-10 ${bg}`}>
                            <Icon name={icon} size={16} className={color} />
                          </div>
                          <div className="flex-1 pb-2">
                            <div className="flex items-start justify-between gap-2">
                              <span className={`text-sm font-semibold text-primary`}>{entry?.accion}</span>
                              <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(entry?.fecha)}</span>
                            </div>
                            <div className="mt-1 space-y-0.5">
                              {entry?.usuarioEmail && (
                                <div className="flex items-center gap-1.5">
                                  <Icon name="User" size={12} className="text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">{entry?.usuarioEmail}</span>
                                </div>
                              )}
                              {!entry?.usuarioEmail && (
                                <div className="flex items-center gap-1.5">
                                  <Icon name="User" size={12} className="text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground italic">Usuario no identificado</span>
                                </div>
                              )}
                              {entry?.notas && (
                                <p className="text-xs text-muted-foreground mt-1">{entry?.notas}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end p-5 border-t border-border">
              <button
                onClick={handleCloseHistory}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Concepto Modal */}
      <Modal
        isOpen={isConceptModalOpen}
        onClose={() => setIsConceptModalOpen(false)}
        title="Agregar Concepto"
        onSubmit={handleConceptSubmit}
        submitLabel={savingConcepto ? 'Guardando...' : 'Agregar'}
      >
        <ConceptFormFields values={newConcept} onChange={setNewConcept} />
      </Modal>
      {/* Edit Concepto Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => { setIsEditModalOpen(false); setEditingConcepto(null); }}
        title="Editar Concepto"
        onSubmit={handleEditConceptSubmit}
        submitLabel={savingConcepto ? 'Guardando...' : 'Guardar Cambios'}
      >
        <ConceptFormFields values={editConcept} onChange={setEditConcept} />
      </Modal>

      {/* Import Excel Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => { setIsImportModalOpen(false); setImportFile(null); setImportPreview([]); setImportError(null); }}
        title="Importar Conceptos desde Excel"
        onSubmit={handleImportSubmit}
        submitLabel={importSaving ? 'Importando...' : (importPreview?.length > 0 ? `Importar (${importPreview?.length} conceptos)` : 'Seleccionar archivo')}
      >
        <div className="space-y-4">
          <div className="bg-muted rounded-md p-3 text-sm text-muted-foreground">
            <p className="font-medium text-foreground mb-1">Formato esperado del Excel:</p>
            <p>Columnas: <span className="font-mono text-xs">SECCION, CONCEPTO, UNID, CANT, PU, IMPORTE</span></p>
            <p className="mt-1">• SECCION puede ser celda combinada (se reutiliza hasta encontrar otra)</p>
            <p>• Solo se importan filas con 3 o más columnas con datos</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Seleccionar archivo Excel</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
              className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer border border-input rounded-md p-1"
            />
          </div>

          {importLoading && (
            <div className="flex items-center gap-2 text-primary">
              <Icon name="Loader" size={18} className="animate-spin" />
              <span className="text-sm">Procesando archivo...</span>
            </div>
          )}

          {importError && (
            <div className="flex items-start gap-2 bg-error/10 border border-error/30 rounded-md p-3">
              <Icon name="AlertCircle" size={16} className="text-error mt-0.5 shrink-0" />
              <p className="text-sm text-error">{importError}</p>
            </div>
          )}

          {importPreview?.length > 0 && (
            <div>
              <p className="text-sm font-medium text-foreground mb-2">
                Vista previa: <span className="text-primary">{importPreview?.length} conceptos encontrados</span>
              </p>
              <div className="max-h-96 overflow-y-auto border border-border rounded-md">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      <th className="text-left py-2 px-2 font-medium text-muted-foreground">Sección</th>
                      <th className="text-left py-2 px-2 font-medium text-muted-foreground">Concepto</th>
                      <th className="text-left py-2 px-2 font-medium text-muted-foreground">Unid</th>
                      <th className="text-right py-2 px-2 font-medium text-muted-foreground">Cant</th>
                      <th className="text-right py-2 px-2 font-medium text-muted-foreground">P.U.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importPreview?.map((row, idx) => (
                      <tr key={idx} className="border-t border-border hover:bg-background">
                        <td className="py-1.5 px-2 text-muted-foreground max-w-[80px] break-words whitespace-normal" title={row?.seccion}>{row?.seccion}</td>
                        <td className="py-1.5 px-2 text-foreground max-w-[160px] truncate" title={row?.concepto}>{row?.concepto}</td>
                        <td className="py-1.5 px-2 text-muted-foreground">{row?.unidad}</td>
                        <td className="py-1.5 px-2 text-foreground text-right">{row?.cantidad}</td>
                        <td className="py-1.5 px-2 text-foreground text-right">{formatCurrency(row?.precioUnitario)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>


    </div>
  );
};

export default BudgetTab;