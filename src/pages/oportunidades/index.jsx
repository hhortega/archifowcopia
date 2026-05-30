import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/ui/Sidebar';
import MainHeader from '../../components/ui/MainHeader';
import NavigationBreadcrumb from '../../components/ui/NavigationBreadcrumb';
import Button from '../../components/ui/Button';
import Icon from '../../components/AppIcon';
import { oportunidadService } from '../../services/oportunidadService';
import { clientService } from '../../services/clientService';
import { cotizacionService } from '../../services/cotizacionService';
import { supabase } from '../../lib/supabase';

const IVA_RATE = 0.16;

const ESTATUS_OPTIONS = [
  { value: 'en_progreso', label: 'En Progreso', color: 'bg-blue-100 text-blue-800' },
  { value: 'perdida', label: 'Perdida', color: 'bg-red-100 text-red-800' },
  { value: 'ganada', label: 'Ganada', color: 'bg-green-100 text-green-800' },
];

const getEstatusConfig = (estatus) =>
  ESTATUS_OPTIONS?.find((o) => o?.value === estatus) || ESTATUS_OPTIONS?.[0];

const EstatusBadge = ({ estatus }) => {
  const config = getEstatusConfig(estatus);
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config?.color}`}>
      {config?.label}
    </span>
  );
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })?.format(value || 0);

const emptyForm = {
  nombreProyecto: '',
  clienteId: '',
  clienteNombre: '',
  clienteEmpresa: '',
  clienteTelefono: '',
  clienteEmail: '',
  estatus: 'en_progreso',
  responsable: '',
  notas: '',
};

const emptyItem = { concepto: '', unidad: '', cantidad: '', precioUnitario: '' };

// ─── Cotización Panel ────────────────────────────────────────────────────────
const CotizacionPanel = ({ oportunidadId, oportunidadNombre, clienteNombre, clienteEmpresa, clienteTelefono, responsable }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newRow, setNewRow] = useState(emptyItem);
  const [addingRow, setAddingRow] = useState(false);
  const [savingRow, setSavingRow] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editRow, setEditRow] = useState(emptyItem);
  const [rowError, setRowError] = useState('');

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const data = await cotizacionService?.getByOportunidad(oportunidadId);
      setItems(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [oportunidadId]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const getImporte = (item) => (parseFloat(item?.cantidad) || 0) * (parseFloat(item?.precioUnitario) || 0);
  const subtotal = items?.reduce((sum, item) => sum + getImporte(item), 0);
  const iva = subtotal * IVA_RATE;
  const total = subtotal + iva;

  const handleDownloadPDF = () => {
    const fechaCorta = new Date()?.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });

    const rowsHtml = items?.length > 0
      ? items?.map((item, idx) => {
          const importe = getImporte(item);
          return `
        <tr style="background:${idx % 2 === 0 ? '#f9fafb' : '#ffffff'}">
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;text-align:center;">${item?.cantidad || 1}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;">${item?.concepto || ''}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;text-align:right;">${formatCurrency(item?.precioUnitario)}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;text-align:center;">${item?.unidad || ''}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;text-align:right;">${formatCurrency(importe)}</td>
        </tr>
      `;
        })?.join('')
      : `<tr><td colspan="5" style="padding:16px;text-align:center;color:#6b7280;font-size:12px;">Sin conceptos registrados</td></tr>`;

    const logoUrl = `${window.location?.origin}/assets/images/LOGO_SOE_ARQUITECTURA_2026.jpg-1779820830706.jpeg`;

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8"/>
  <title>Cotización - ${oportunidadNombre || 'Oportunidad'}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: #1a1a1a; padding: 48px 56px; background: #fff; }
    .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 28px; }
    .header-left { display: flex; flex-direction: column; gap: 2px; }
    .company-name { font-size: 15px; font-weight: 700; color: #1a1a1a; letter-spacing: 0.02em; }
    .company-tagline { font-size: 12px; color: #555; letter-spacing: 0.04em; }
    .logo-img { height: 64px; width: auto; object-fit: contain; }
    .divider { border: none; border-top: 2px solid #1a1a1a; margin-bottom: 24px; }
    .doc-title { font-size: 26px; font-weight: 700; color: #1a1a1a; margin-bottom: 6px; }
    .doc-date { font-size: 13px; color: #444; margin-bottom: 28px; }
    .section-title { font-size: 14px; font-weight: 700; color: #1a1a1a; margin-bottom: 8px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
    .info-block { margin-bottom: 24px; }
    .info-row { font-size: 13px; color: #333; margin-bottom: 4px; }
    .info-row strong { color: #1a1a1a; }
    .project-name { font-size: 15px; font-weight: 700; color: #1a1a1a; margin-bottom: 28px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 0; }
    thead tr { background: #1a1a1a; color: #fff; }
    thead th { padding: 10px 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; text-align: left; }
    thead th.center { text-align: center; }
    thead th.right { text-align: right; }
    tbody tr:last-child td { border-bottom: none; }
    .totals-table { width: 280px; margin-left: auto; margin-top: 0; border-collapse: collapse; border: 1px solid #ddd; }
    .totals-table td { padding: 8px 14px; font-size: 13px; border-bottom: 1px solid #e5e7eb; }
    .totals-table tr:last-child td { border-bottom: none; background: #f3f4f6; font-weight: 700; font-size: 14px; }
    .totals-table .label { color: #555; }
    .totals-table .value { text-align: right; font-weight: 600; color: #1a1a1a; }
    .footer-note { margin-top: 36px; font-size: 12px; color: #555; }
    .footer-note strong { color: #1a1a1a; }
    .thank-you { margin-top: 28px; font-size: 13px; color: #333; font-style: italic; text-align: center; border-top: 1px solid #ddd; padding-top: 20px; }
    @media print { body { padding: 24px 32px; } }
  </style>
</head>
<body>
  <!-- Header -->
  <div class="header">
    <div class="header-left">
      <div class="company-name">Soluciones Ecológicas de Monterrey</div>
      <div class="company-tagline">soe &nbsp;|&nbsp; Arquitectura &nbsp;|&nbsp; Diseño &nbsp;|&nbsp; Construcción</div>
    </div>
    <img src="${logoUrl}" alt="SOE Logo" class="logo-img" onerror="this.style.display='none'" />
  </div>
  <hr class="divider" />

  <!-- Title & Date -->
  <div class="doc-title">Cotización</div>
  <div class="doc-date"><strong>Fecha:</strong> ${fechaCorta}</div>

  <!-- Atención -->
  <div class="info-block">
    <div class="section-title">Atención:</div>
    <div class="info-row"><strong>Nombre:</strong> ${clienteNombre || '—'}</div>
    <div class="info-row"><strong>Cliente:</strong> ${clienteEmpresa || '—'}</div>
    <div class="info-row"><strong>Teléfono:</strong> ${clienteTelefono || '—'}</div>
  </div>

  <!-- Proyecto -->
  <div class="section-title">Nombre del proyecto:</div>
  <div class="project-name">${oportunidadNombre || '—'}</div>

  <!-- Items Table -->
  <table>
    <thead>
      <tr>
        <th class="center" style="width:80px;">CANTIDAD</th>
        <th>DESCRIPCIÓN</th>
        <th class="right" style="width:140px;">PRECIO POR UNIDAD</th>
        <th class="center" style="width:90px;">UNIDAD</th>
        <th class="right" style="width:120px;">IMPORTE</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <!-- Totals -->
  <table class="totals-table">
    <tr>
      <td class="label">SUBTOTAL:</td>
      <td class="value">${formatCurrency(subtotal)}</td>
    </tr>
    <tr>
      <td class="label">I.V.A. (16%):</td>
      <td class="value">${formatCurrency(iva)}</td>
    </tr>
    <tr>
      <td class="label">TOTAL:</td>
      <td class="value">${formatCurrency(total)}</td>
    </tr>
  </table>

  <!-- Footer -->
  ${responsable ? `<div class="footer-note">Para cualquier duda sobre la oferta, contactar a <strong>${responsable}</strong>.</div>` : ''}
  <div class="thank-you">Gracias por su confianza.</div>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (win) {
      win?.document?.write(html);
      win?.document?.close();
      win?.focus();
      setTimeout(() => { win?.print(); }, 400);
    }
  };

  const validateRow = (row) => {
    if (!row?.concepto?.trim()) return 'El concepto es requerido';
    if (!row?.unidad?.trim()) return 'La unidad es requerida';
    if (row?.cantidad === '' || isNaN(parseFloat(row?.cantidad)) || parseFloat(row?.cantidad) <= 0) return 'La cantidad debe ser un número mayor a 0';
    if (row?.precioUnitario === '' || isNaN(parseFloat(row?.precioUnitario))) return 'El precio unitario debe ser un número válido';
    return '';
  };

  const handleAddRow = async () => {
    const err = validateRow(newRow);
    if (err) { setRowError(err); return; }
    setSavingRow(true);
    setRowError('');
    try {
      const { error } = await cotizacionService?.create({
        oportunidadId,
        concepto: newRow?.concepto?.trim(),
        unidad: newRow?.unidad?.trim(),
        cantidad: parseFloat(newRow?.cantidad),
        precioUnitario: parseFloat(newRow?.precioUnitario),
        precio: parseFloat(newRow?.precioUnitario),
      });
      if (error) { setRowError(error); return; }
      setNewRow(emptyItem);
      setAddingRow(false);
      await fetchItems();
    } catch (e) {
      setRowError('Error al guardar el concepto');
    } finally {
      setSavingRow(false);
    }
  };

  const handleStartEdit = (item) => {
    setEditingId(item?.id);
    setEditRow({
      concepto: item?.concepto || '',
      unidad: item?.unidad || '',
      cantidad: item?.cantidad?.toString() || '1',
      precioUnitario: item?.precioUnitario?.toString() || item?.precio?.toString() || '',
    });
    setRowError('');
  };

  const handleSaveEdit = async (id) => {
    const err = validateRow(editRow);
    if (err) { setRowError(err); return; }
    setSavingRow(true);
    setRowError('');
    try {
      const { error } = await cotizacionService?.update(id, {
        concepto: editRow?.concepto?.trim(),
        unidad: editRow?.unidad?.trim(),
        cantidad: parseFloat(editRow?.cantidad),
        precioUnitario: parseFloat(editRow?.precioUnitario),
        precio: parseFloat(editRow?.precioUnitario),
      });
      if (error) { setRowError(error); return; }
      setEditingId(null);
      await fetchItems();
    } catch (e) {
      setRowError('Error al actualizar el concepto');
    } finally {
      setSavingRow(false);
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await cotizacionService?.delete(id);
      await fetchItems();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bg-muted/20 border-t border-border px-4 py-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Icon name="FileText" size={15} className="text-primary" />
          Cotización
        </h4>
        <div className="flex items-center gap-2">
          {items?.length > 0 && (
            <button
              onClick={handleDownloadPDF}
              className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium transition-colors border border-red-200 hover:border-red-300 rounded px-2 py-1 bg-red-50 hover:bg-red-100"
              title="Descargar cotización en PDF"
            >
              <Icon name="Download" size={13} />
              Descargar PDF
            </button>
          )}
          {!addingRow && (
            <button
              onClick={() => { setAddingRow(true); setRowError(''); setNewRow(emptyItem); }}
              className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium transition-colors"
            >
              <Icon name="Plus" size={13} />
              Agregar concepto
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground">
          <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          Cargando cotización...
        </div>
      ) : (
        <>
          {/* Table */}
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/40 border-b border-border">
                  <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Concepto</th>
                  <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide w-24">Unidad</th>
                  <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide w-24">Cantidad</th>
                  <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide w-36">Precio Unitario</th>
                  <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide w-36">Importe</th>
                  <th className="w-16 px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {items?.length === 0 && !addingRow && (
                  <tr>
                    <td colSpan={6} className="px-3 py-4 text-center text-xs text-muted-foreground">
                      Sin conceptos. Agrega el primero.
                    </td>
                  </tr>
                )}
                {items?.map((item) =>
                  editingId === item?.id ? (
                    <tr key={item?.id} className="bg-primary/5">
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={editRow?.concepto}
                          onChange={(e) => setEditRow((p) => ({ ...p, concepto: e?.target?.value }))}
                          className="w-full px-2 py-1 rounded border border-border text-xs bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
                          placeholder="Concepto"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={editRow?.unidad}
                          onChange={(e) => setEditRow((p) => ({ ...p, unidad: e?.target?.value }))}
                          className="w-full px-2 py-1 rounded border border-border text-xs bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
                          placeholder="Unidad"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          value={editRow?.cantidad}
                          onChange={(e) => setEditRow((p) => ({ ...p, cantidad: e?.target?.value }))}
                          className="w-full px-2 py-1 rounded border border-border text-xs bg-background text-foreground text-right focus:outline-none focus:ring-1 focus:ring-primary/40"
                          placeholder="1"
                          min="0"
                          step="any"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          value={editRow?.precioUnitario}
                          onChange={(e) => setEditRow((p) => ({ ...p, precioUnitario: e?.target?.value }))}
                          className="w-full px-2 py-1 rounded border border-border text-xs bg-background text-foreground text-right focus:outline-none focus:ring-1 focus:ring-primary/40"
                          placeholder="0.00"
                          min="0"
                          step="0.01"
                        />
                      </td>
                      <td className="px-2 py-1.5 text-right text-xs text-muted-foreground">
                        {formatCurrency((parseFloat(editRow?.cantidad) || 0) * (parseFloat(editRow?.precioUnitario) || 0))}
                      </td>
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            onClick={() => handleSaveEdit(item?.id)}
                            disabled={savingRow}
                            className="p-1 rounded hover:bg-primary/10 text-primary transition-colors"
                            title="Guardar"
                          >
                            <Icon name="Check" size={13} />
                          </button>
                          <button
                            onClick={() => { setEditingId(null); setRowError(''); }}
                            className="p-1 rounded hover:bg-muted text-muted-foreground transition-colors"
                            title="Cancelar"
                          >
                            <Icon name="X" size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={item?.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-3 py-2 text-xs text-foreground">{item?.concepto}</td>
                      <td className="px-3 py-2 text-xs text-foreground">{item?.unidad}</td>
                      <td className="px-3 py-2 text-xs text-foreground text-right">{item?.cantidad ?? 1}</td>
                      <td className="px-3 py-2 text-xs text-foreground text-right">{formatCurrency(item?.precioUnitario ?? item?.precio)}</td>
                      <td className="px-3 py-2 text-xs text-foreground text-right font-medium">{formatCurrency(getImporte(item))}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            onClick={() => handleStartEdit(item)}
                            className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                            title="Editar"
                          >
                            <Icon name="Pencil" size={12} />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item?.id)}
                            className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                            title="Eliminar"
                          >
                            <Icon name="Trash2" size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )}

                {/* New row form */}
                {addingRow && (
                  <tr className="bg-primary/5">
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={newRow?.concepto}
                        onChange={(e) => setNewRow((p) => ({ ...p, concepto: e?.target?.value }))}
                        className="w-full px-2 py-1 rounded border border-border text-xs bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
                        placeholder="Concepto"
                        autoFocus
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={newRow?.unidad}
                        onChange={(e) => setNewRow((p) => ({ ...p, unidad: e?.target?.value }))}
                        className="w-full px-2 py-1 rounded border border-border text-xs bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
                        placeholder="Unidad"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        value={newRow?.cantidad}
                        onChange={(e) => setNewRow((p) => ({ ...p, cantidad: e?.target?.value }))}
                        className="w-full px-2 py-1 rounded border border-border text-xs bg-background text-foreground text-right focus:outline-none focus:ring-1 focus:ring-primary/40"
                        placeholder="1"
                        min="0"
                        step="any"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        value={newRow?.precioUnitario}
                        onChange={(e) => setNewRow((p) => ({ ...p, precioUnitario: e?.target?.value }))}
                        className="w-full px-2 py-1 rounded border border-border text-xs bg-background text-foreground text-right focus:outline-none focus:ring-1 focus:ring-primary/40"
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right text-xs text-muted-foreground">
                      {formatCurrency((parseFloat(newRow?.cantidad) || 0) * (parseFloat(newRow?.precioUnitario) || 0))}
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={handleAddRow}
                          disabled={savingRow}
                          className="p-1 rounded hover:bg-primary/10 text-primary transition-colors"
                          title="Guardar"
                        >
                          {savingRow ? (
                            <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Icon name="Check" size={13} />
                          )}
                        </button>
                        <button
                          onClick={() => { setAddingRow(false); setNewRow(emptyItem); setRowError(''); }}
                          className="p-1 rounded hover:bg-muted text-muted-foreground transition-colors"
                          title="Cancelar"
                        >
                          <Icon name="X" size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Row error */}
          {rowError && (
            <p className="text-xs text-destructive mt-1.5">{rowError}</p>
          )}

          {/* Totals */}
          {(items?.length > 0 || addingRow) && (
            <div className="mt-3 flex justify-end">
              <div className="bg-card border border-border rounded-lg px-4 py-3 min-w-[220px] space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-medium text-foreground">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>IVA (16%)</span>
                  <span className="font-medium text-foreground">{formatCurrency(iva)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-foreground border-t border-border pt-1.5 mt-1.5">
                  <span>Total</span>
                  <span className="text-primary">{formatCurrency(total)}</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ─── Main Page ───────────────────────────────────────────────────────────────
const OportunidadesPage = () => {
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [oportunidades, setOportunidades] = useState([]);
  const [clients, setClients] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterEstatus, setFilterEstatus] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOportunidad, setEditingOportunidad] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [clientType, setClientType] = useState('actual');
  const [expandedCotizacion, setExpandedCotizacion] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [ops, cls] = await Promise.all([
        oportunidadService?.getAll(),
        clientService?.getAllClients(),
      ]);
      setOportunidades(ops || []);
      setClients(cls || []);

      const { data: usrs } = await supabase
        ?.from('usuarios')
        ?.select('id, nombre, email')
        ?.eq('activo', true)
        ?.order('nombre', { ascending: true });
      setUsuarios(usrs || []);
    } catch (err) {
      console.error(err);
      setError('Error al cargar oportunidades');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredOportunidades = oportunidades?.filter((op) =>
    filterEstatus === 'all' ? true : op?.estatus === filterEstatus
  );

  const openCreateModal = () => {
    setEditingOportunidad(null);
    setFormData(emptyForm);
    setFormErrors({});
    setClientType('actual');
    setIsModalOpen(true);
  };

  const openEditModal = (op) => {
    setEditingOportunidad(op);
    const hasExistingClient = !!op?.clienteId;
    setClientType(hasExistingClient ? 'actual' : 'nuevo');
    setFormData({
      nombreProyecto: op?.nombreProyecto || '',
      clienteId: op?.clienteId || '',
      clienteNombre: op?.clienteNombre || op?.clients?.contactName || '',
      clienteEmpresa: op?.clients?.companyName || '',
      clienteTelefono: op?.clients?.contactPhone || '',
      clienteEmail: op?.clients?.contactEmail || '',
      estatus: op?.estatus || 'en_progreso',
      responsable: op?.responsable || '',
      notas: op?.notas || '',
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingOportunidad(null);
    setFormData(emptyForm);
    setFormErrors({});
  };

  const validateForm = () => {
    const errors = {};
    if (!formData?.nombreProyecto?.trim()) errors.nombreProyecto = 'El nombre del proyecto es requerido';
    if (clientType === 'actual' && !formData?.clienteId) {
      errors.clienteId = 'Selecciona un cliente existente';
    }
    if (clientType === 'nuevo' && !formData?.clienteNombre?.trim() && !formData?.clienteEmpresa?.trim()) {
      errors.clienteNombre = 'Ingresa el nombre o empresa del cliente';
    }
    return errors;
  };

  const handleSave = async () => {
    const errors = validateForm();
    if (Object.keys(errors)?.length > 0) {
      setFormErrors(errors);
      return;
    }
    setIsSaving(true);
    try {
      let payload;
      if (clientType === 'actual') {
        const selectedClient = clients?.find((c) => c?.id === formData?.clienteId);
        payload = {
          nombreProyecto: formData?.nombreProyecto?.trim(),
          clienteId: formData?.clienteId || null,
          clienteNombre: selectedClient?.companyName || null,
          estatus: formData?.estatus,
          responsable: formData?.responsable?.trim() || null,
          notas: formData?.notas?.trim() || null,
        };
      } else {
        const newClientData = {
          companyName: formData?.clienteEmpresa?.trim() || formData?.clienteNombre?.trim() || null,
          contactName: formData?.clienteNombre?.trim() || null,
          contactPhone: formData?.clienteTelefono?.trim() || null,
          contactEmail: formData?.clienteEmail?.trim() || null,
        };
        const { data: createdClient, error: clientError } = await clientService?.createClient(newClientData);
        if (clientError) {
          setFormErrors({ general: 'Error al guardar el cliente: ' + clientError });
          return;
        }
        payload = {
          nombreProyecto: formData?.nombreProyecto?.trim(),
          clienteId: createdClient?.id || null,
          clienteNombre: newClientData?.companyName || newClientData?.contactName || null,
          estatus: formData?.estatus,
          responsable: formData?.responsable?.trim() || null,
          notas: formData?.notas?.trim() || null,
        };
      }

      if (editingOportunidad) {
        const { error } = await oportunidadService?.update(editingOportunidad?.id, payload);
        if (error) { setFormErrors({ general: error }); return; }
      } else {
        const { error } = await oportunidadService?.create(payload);
        if (error) { setFormErrors({ general: error }); return; }
      }
      await fetchData();
      closeModal();
    } catch (err) {
      setFormErrors({ general: 'Error al guardar la oportunidad' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await oportunidadService?.delete(id);
      setDeleteConfirmId(null);
      if (expandedCotizacion === id) setExpandedCotizacion(null);
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCrearProyecto = (op) => {
    const client = op?.clients;
    const hasExistingClient = !!op?.clienteId;

    const params = new URLSearchParams({
      fromOportunidad: op?.id,
      projectName: op?.nombreProyecto || '',
    });

    if (hasExistingClient && client) {
      params?.set('clientType', 'existing');
      params?.set('clienteId', op?.clienteId);
      params?.set('companyName', client?.companyName || '');
      params?.set('contactName', client?.contactName || '');
    } else {
      params?.set('clientType', 'new');
      params?.set('companyName', op?.clienteEmpresa || op?.clienteNombre || '');
      params?.set('contactName', op?.clienteNombre || '');
      params?.set('contactEmail', op?.clienteEmail || '');
      params?.set('contactPhone', op?.clienteTelefono || '');
    }

    navigate(`/project-creation-and-setup?${params?.toString()}`);
  };

  const toggleCotizacion = (id) => {
    setExpandedCotizacion((prev) => (prev === id ? null : id));
  };

  const breadcrumbItems = [
    { label: 'Dashboard', path: '/project-management-dashboard' },
    { label: 'Oportunidades', path: '/oportunidades', active: true },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-250 ${
          isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-60'
        }`}
      >
        <MainHeader />
        <main className="flex-1 p-6">
          <NavigationBreadcrumb items={breadcrumbItems} />

          {/* Page Header */}
          <div className="flex items-center justify-between mt-4 mb-6">
            <div>
              <h1 className="text-2xl font-heading font-bold text-foreground">Oportunidades</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Gestiona y da seguimiento a tus oportunidades de negocio
              </p>
            </div>
            <Button variant="primary" onClick={openCreateModal} className="flex items-center gap-2">
              <Icon name="Plus" size={16} />
              Nueva Oportunidad
            </Button>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-2 mb-6 flex-wrap">
            <span className="text-sm text-muted-foreground font-medium mr-1">Filtrar por:</span>
            <button
              onClick={() => setFilterEstatus('all')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filterEstatus === 'all' ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-foreground hover:bg-accent'
              }`}
            >
              Todos
            </button>
            {ESTATUS_OPTIONS?.map((opt) => (
              <button
                key={opt?.value}
                onClick={() => setFilterEstatus(opt?.value)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  filterEstatus === opt?.value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card border border-border text-foreground hover:bg-accent'
                }`}
              >
                {opt?.label}
              </button>
            ))}
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-muted-foreground">Cargando oportunidades...</p>
              </div>
            </div>
          ) : error ? (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 text-destructive text-sm">
              {error}
            </div>
          ) : filteredOportunidades?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <Icon name="Briefcase" size={28} className="text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">
                {filterEstatus === 'all' ? 'No hay oportunidades' : 'Sin oportunidades en este estado'}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {filterEstatus === 'all' ? 'Crea tu primera oportunidad para comenzar' : 'Prueba con otro filtro'}
              </p>
              {filterEstatus === 'all' && (
                <Button variant="primary" onClick={openCreateModal} className="flex items-center gap-2">
                  <Icon name="Plus" size={16} />
                  Nueva Oportunidad
                </Button>
              )}
            </div>
          ) : (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="w-8 px-4 py-3"></th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Nombre Borrador de Proyecto
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Cliente
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Estatus
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Responsable
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Fecha
                      </th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredOportunidades?.map((op) => (
                      <React.Fragment key={op?.id}>
                        <tr className="hover:bg-muted/20 transition-colors">
                          {/* Expand toggle */}
                          <td className="px-4 py-3">
                            <button
                              onClick={() => toggleCotizacion(op?.id)}
                              className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-primary transition-colors"
                              title={expandedCotizacion === op?.id ? 'Ocultar cotización' : 'Ver cotización'}
                            >
                              <Icon
                                name={expandedCotizacion === op?.id ? 'ChevronUp' : 'ChevronDown'}
                                size={15}
                              />
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-medium text-foreground text-sm">
                              {op?.nombreProyecto}
                            </span>
                            {op?.notas && (
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                {op?.notas}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm text-foreground">
                            {op?.clients?.companyName || op?.clienteNombre || '—'}
                          </td>
                          <td className="px-4 py-3">
                            <EstatusBadge estatus={op?.estatus} />
                          </td>
                          <td className="px-4 py-3 text-sm text-foreground">
                            {op?.responsable || '—'}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {op?.createdAt
                              ? new Date(op.createdAt)?.toLocaleDateString('es-MX', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              {op?.estatus === 'ganada' && (
                                <Button
                                  variant="success"
                                  size="sm"
                                  onClick={() => handleCrearProyecto(op)}
                                  className="flex items-center gap-1.5 text-xs"
                                >
                                  <Icon name="FolderPlus" size={13} />
                                  Crear Proyecto
                                </Button>
                              )}
                              <button
                                onClick={() => openEditModal(op)}
                                className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                                title="Editar"
                              >
                                <Icon name="Pencil" size={15} />
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(op?.id)}
                                className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                                title="Eliminar"
                              >
                                <Icon name="Trash2" size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Cotización expandable panel */}
                        {expandedCotizacion === op?.id && (
                          <tr>
                            <td colSpan={7} className="p-0">
                              <CotizacionPanel
                                oportunidadId={op?.id}
                                oportunidadNombre={op?.nombreProyecto}
                                clienteNombre={op?.clienteNombre || op?.clients?.contactName || ''}
                                clienteEmpresa={op?.clienteEmpresa || op?.clients?.companyName || ''}
                                clienteTelefono={op?.clienteTelefono || op?.clients?.phone || ''}
                                responsable={op?.responsable || ''}
                              />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-background bg-opacity-75 backdrop-blur-sm"
          onClick={(e) => { if (e?.target === e?.currentTarget) closeModal(); }}
        >
          <div className="bg-card rounded-lg border border-border shadow-lg w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="text-lg font-heading font-semibold text-foreground">
                {editingOportunidad ? 'Editar Oportunidad' : 'Nueva Oportunidad'}
              </h3>
              <button
                onClick={closeModal}
                className="p-1 hover:bg-muted rounded transition-colors"
                type="button"
              >
                <Icon name="X" size={20} className="text-muted-foreground" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {formErrors?.general && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-destructive text-sm">
                  {formErrors?.general}
                </div>
              )}

              {/* Nombre Borrador de Proyecto */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Nombre Borrador de Proyecto <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={formData?.nombreProyecto}
                  onChange={(e) => setFormData((p) => ({ ...p, nombreProyecto: e?.target?.value }))}
                  placeholder="Ej. Residencia Los Pinos"
                  className={`w-full px-3 py-2 rounded-lg border text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    formErrors?.nombreProyecto ? 'border-destructive' : 'border-border'
                  }`}
                />
                {formErrors?.nombreProyecto && (
                  <p className="text-xs text-destructive mt-1">{formErrors?.nombreProyecto}</p>
                )}
              </div>

              {/* Tipo de Cliente Toggle */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Tipo de Cliente <span className="text-destructive">*</span>
                </label>
                <div className="flex rounded-lg border border-border overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setClientType('actual');
                      setFormData((p) => ({ ...p, clienteNombre: '', clienteEmpresa: '', clienteTelefono: '', clienteEmail: '' }));
                      setFormErrors((p) => ({ ...p, clienteId: undefined, clienteNombre: undefined }));
                    }}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${
                      clientType === 'actual' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground hover:bg-accent'
                    }`}
                  >
                    Cliente Actual
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClientType('nuevo');
                      setFormData((p) => ({ ...p, clienteId: '' }));
                      setFormErrors((p) => ({ ...p, clienteId: undefined, clienteNombre: undefined }));
                    }}
                    className={`flex-1 py-2 text-sm font-medium transition-colors border-l border-border ${
                      clientType === 'nuevo' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground hover:bg-accent'
                    }`}
                  >
                    Cliente Nuevo
                  </button>
                </div>
              </div>

              {/* Cliente Actual: dropdown selector */}
              {clientType === 'actual' && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Seleccionar Cliente <span className="text-destructive">*</span>
                  </label>
                  <select
                    value={formData?.clienteId}
                    onChange={(e) => setFormData((p) => ({ ...p, clienteId: e?.target?.value }))}
                    className={`w-full px-3 py-2 rounded-lg border text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                      formErrors?.clienteId ? 'border-destructive' : 'border-border'
                    }`}
                  >
                    <option value="">-- Selecciona un cliente --</option>
                    {clients?.map((c) => (
                      <option key={c?.id} value={c?.id}>
                        {c?.companyName}{c?.contactName ? ` — ${c?.contactName}` : ''}
                      </option>
                    ))}
                  </select>
                  {formErrors?.clienteId && (
                    <p className="text-xs text-destructive mt-1">{formErrors?.clienteId}</p>
                  )}
                </div>
              )}

              {/* Cliente Nuevo: fields */}
              {clientType === 'nuevo' && (
                <div className="space-y-3 p-3 bg-muted/30 rounded-lg border border-border">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Datos del Nuevo Cliente</p>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Nombre <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData?.clienteNombre}
                      onChange={(e) => setFormData((p) => ({ ...p, clienteNombre: e?.target?.value }))}
                      placeholder="Nombre del contacto"
                      className={`w-full px-3 py-2 rounded-lg border text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                        formErrors?.clienteNombre ? 'border-destructive' : 'border-border'
                      }`}
                    />
                    {formErrors?.clienteNombre && (
                      <p className="text-xs text-destructive mt-1">{formErrors?.clienteNombre}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Empresa</label>
                    <input
                      type="text"
                      value={formData?.clienteEmpresa}
                      onChange={(e) => setFormData((p) => ({ ...p, clienteEmpresa: e?.target?.value }))}
                      placeholder="Nombre de la empresa"
                      className="w-full px-3 py-2 rounded-lg border border-border text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">Teléfono</label>
                      <input
                        type="tel"
                        value={formData?.clienteTelefono}
                        onChange={(e) => setFormData((p) => ({ ...p, clienteTelefono: e?.target?.value }))}
                        placeholder="Ej. 55 1234 5678"
                        className="w-full px-3 py-2 rounded-lg border border-border text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">Email</label>
                      <input
                        type="email"
                        value={formData?.clienteEmail}
                        onChange={(e) => setFormData((p) => ({ ...p, clienteEmail: e?.target?.value }))}
                        placeholder="correo@ejemplo.com"
                        className="w-full px-3 py-2 rounded-lg border border-border text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Estatus */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Estatus</label>
                <select
                  value={formData?.estatus}
                  onChange={(e) => setFormData((p) => ({ ...p, estatus: e?.target?.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-border text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {ESTATUS_OPTIONS?.map((opt) => (
                    <option key={opt?.value} value={opt?.value}>
                      {opt?.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Responsable */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Responsable</label>
                <select
                  value={formData?.responsable}
                  onChange={(e) => setFormData((p) => ({ ...p, responsable: e?.target?.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-border text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">-- Selecciona un responsable --</option>
                  {usuarios?.map((u) => (
                    <option key={u?.id} value={u?.nombre}>
                      {u?.nombre}{u?.email ? ` (${u?.email})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Notas */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Notas</label>
                <textarea
                  value={formData?.notas}
                  onChange={(e) => setFormData((p) => ({ ...p, notas: e?.target?.value }))}
                  placeholder="Notas adicionales sobre la oportunidad..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-border text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 p-4 border-t border-border">
              <Button variant="outline" onClick={closeModal} disabled={isSaving}>
                Cancelar
              </Button>
              <Button variant="default" onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <span className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Guardando...
                  </span>
                ) : editingOportunidad ? (
                  'Guardar Cambios'
                ) : (
                  'Crear Oportunidad'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Confirm Modal */}
      {deleteConfirmId && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-background bg-opacity-75 backdrop-blur-sm"
          onClick={(e) => { if (e?.target === e?.currentTarget) setDeleteConfirmId(null); }}
        >
          <div className="bg-card rounded-lg border border-border shadow-lg w-full max-w-sm mx-4">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="text-lg font-heading font-semibold text-foreground">Eliminar Oportunidad</h3>
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="p-1 hover:bg-muted rounded transition-colors"
              >
                <Icon name="X" size={20} className="text-muted-foreground" />
              </button>
            </div>
            <div className="p-4">
              <p className="text-sm text-foreground">
                ¿Estás seguro de que deseas eliminar esta oportunidad? Esta acción no se puede deshacer.
              </p>
            </div>
            <div className="flex justify-end gap-3 p-4 border-t border-border">
              <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>
                Cancelar
              </Button>
              <Button variant="danger" onClick={() => handleDelete(deleteConfirmId)}>
                Eliminar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OportunidadesPage;
