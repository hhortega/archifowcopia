import React, { useState, useEffect, useRef } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import { conceptoService } from '../../../services/conceptoService';
import { estimacionService } from '../../../services/estimacionService';


const formatCurrency = (amount) => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  })?.format(amount);
};

const emptyConcepto = { clave: '', concepto: '', unidad: 'M2', cantidad: '', precioUnitario: '', progreso: 0 };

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
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Progreso
        </label>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={values?.progreso ?? 0}
            onChange={(e) => onChange({ ...values, progreso: parseInt(e?.target?.value, 10) })}
            className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
          />
          <input
            type="number"
            min="0"
            max="100"
            step="1"
            value={values?.progreso ?? 0}
            onChange={(e) => {
              const val = Math.min(100, Math.max(0, parseInt(e?.target?.value, 10) || 0));
              onChange({ ...values, progreso: val });
            }}
            className="w-16 text-center border border-border rounded-md px-2 py-1 text-sm font-semibold text-primary bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <span className="text-sm text-muted-foreground">%</span>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>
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

// ── PDF Generation helper ────────────────────────────────────────────────────
const getLogoBase64 = async () => {
  try {
    const response = await fetch(`${window.location?.origin}/assets/images/Logo_SOE-1773943037676.png`);
    const blob = await response?.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

const generateEstimacionPDF = async (estimacion, projectData) => {
  const { numero, fecha, notas, conceptos_snapshot, total_estimacion } = estimacion;
  const rows = (conceptos_snapshot || []);

  const formatMXN = (v) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })?.format(v || 0);

  const porcentajeAnticipoPDF = parseFloat(projectData?.porcentaje_anticipo || 0);

  const rowsHtml = rows?.map((r) => {
    const importeEstaEst = parseFloat(r?.importe_esta_estimacion || 0);
    const anticipoDeduccion = parseFloat(r?.anticipo_esta_estimacion || importeEstaEst * (porcentajeAnticipoPDF / 100));
    const importeNeto = parseFloat(r?.importe_neto_esta_estimacion || (importeEstaEst - anticipoDeduccion));
    return `
    <tr>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;">${r?.clave || ''}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;">${r?.concepto || ''}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:center;">${r?.unidad || ''}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${parseFloat(r?.cantidad || 0)?.toFixed(2)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${formatMXN(r?.precio_unitario)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${formatMXN(r?.importe_final)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:center;">${parseFloat(r?.progreso_acumulado || 0)?.toFixed(1)}%</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:center;">${parseFloat(r?.progreso_anterior || 0)?.toFixed(1)}%</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:center;">${parseFloat(r?.porcentaje_esta_estimacion || 0)?.toFixed(1)}%</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${formatMXN(importeEstaEst)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;color:#dc2626;">(${formatMXN(anticipoDeduccion)})</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;font-weight:700;color:#16a34a;">${formatMXN(importeNeto)}</td>
    </tr>
  `;
  })?.join('');

  // Build "Detalle de Conceptos Modificados" — concepts that have cantidad_inicial or precio_unitario_inicial different from final, plus all Extraordinario concepts
  const conceptosModificados = rows?.filter((r) => {
    if (r?._source === 'adicional') return true;
    const tieneInicial = r?.cantidad_inicial != null || r?.precio_unitario_inicial != null;
    const cantidadCambio = r?.cantidad_inicial != null && parseFloat(r?.cantidad_inicial) !== parseFloat(r?.cantidad);
    const precioCambio = r?.precio_unitario_inicial != null && parseFloat(r?.precio_unitario_inicial) !== parseFloat(r?.precio_unitario);
    return tieneInicial && (cantidadCambio || precioCambio);
  });

  const getTipoLabel = (r) => {
    // If concept comes from conceptos_adicionales → Extraordinario
    if (r?._source === 'adicional') return 'Extraordinario';
    // If from catalogo_conceptos: compare initial amount vs final amount
    const importeInicial = parseFloat(r?.cantidad_inicial || 0) * parseFloat(r?.precio_unitario_inicial || 0);
    const importeFinal = parseFloat(r?.cantidad || 0) * parseFloat(r?.precio_unitario || 0);
    if (importeInicial === 0 && importeFinal === 0) return '—';
    if (importeFinal > importeInicial) return 'Aditivo';
    if (importeFinal < importeInicial) return 'Deductivo';
    return '—';
  };

  // Build location string: direccion, ciudad, estado
  const locationParts = [
    projectData?.direccion || projectData?.location || '',
    projectData?.ciudad || '',
    projectData?.estadoUbicacion || projectData?.estado || '',
  ]?.filter(Boolean);
  const locationStr = locationParts?.join(', ') || projectData?.location || '';

  const logoBase64 = await getLogoBase64();
  const logoHtml = logoBase64
    ? `<img src="${logoBase64}" alt="Logo SOE" />`
    : '';

  const modificadosHtml = conceptosModificados?.length > 0
    ? conceptosModificados?.map((r) => `
      <tr>
        <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;">${r?.concepto || ''}</td>
        <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:center;">${getTipoLabel(r)}</td>
        <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:center;">${r?.unidad || ''}</td>
        <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${r?.cantidad_inicial != null ? parseFloat(r?.cantidad_inicial)?.toFixed(2) : '—'}</td>
        <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${r?.precio_unitario_inicial != null ? formatMXN(r?.precio_unitario_inicial) : '—'}</td>
        <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${parseFloat(r?.cantidad || 0)?.toFixed(2)}</td>
        <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${formatMXN(r?.precio_unitario)}</td>
      </tr>
    `)?.join('')
    : `<tr><td colspan="7" style="padding:10px 8px;border:1px solid #ddd;font-size:11px;text-align:center;color:#888;">Sin conceptos modificados en esta estimación</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8"/>
  <title>Estimación No. ${numero}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: #222; background: #fff; padding: 32px; }
    .company-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 3px solid #1a56db; }
    .company-header-left { flex: 1; }
    .company-header-right { display: flex; flex-direction: column; align-items: flex-end; }
    .company-header-right img { max-width: 120px; max-height: 50px; object-fit: contain; }
    .company-header .company-name { font-size: 20px; font-weight: 800; color: #000000; text-transform: uppercase; letter-spacing: 1px; }
    .company-header .project-name { font-size: 15px; font-weight: 700; color: #222; margin-top: 6px; }
    .company-header .project-location { font-size: 12px; color: #555; margin-top: 3px; }
    .company-header .project-attention { font-size: 12px; color: #333; margin-top: 3px; font-style: italic; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; border-bottom: 1px solid #ddd; padding-bottom: 16px; }
    .header-left h1 { font-size: 16px; font-weight: 700; color: #333; }
    .header-left p { font-size: 12px; color: #555; margin-top: 2px; }
    .header-right { text-align: right; }
    .header-right .est-num { font-size: 28px; font-weight: 800; color: #1a56db; }
    .header-right .est-label { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 20px; }
    .info-box { background: #f5f7ff; border-radius: 6px; padding: 10px 14px; }
    .info-box label { font-size: 10px; text-transform: uppercase; color: #888; letter-spacing: 0.5px; }
    .info-box p { font-size: 13px; font-weight: 600; color: #222; margin-top: 2px; }
    .progress-bar-wrap { margin-top: 6px; background: #dde3f5; border-radius: 4px; height: 8px; overflow: hidden; }
    .progress-bar-fill { height: 100%; background: #1a56db; border-radius: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    thead tr { background: #1a56db; color: #fff; }
    thead th { padding: 8px 8px; font-size: 10px; text-align: left; text-transform: uppercase; letter-spacing: 0.5px; }
    thead th.right { text-align: right; }
    thead th.center { text-align: center; }
    tbody tr:nth-child(even) { background: #f9fafb; }
    .total-row td { background: #1a56db; color: #fff; font-weight: 700; font-size: 13px; padding: 10px 8px; border: none; }
    .total-row td.right { text-align: right; }
    .notes { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 10px 14px; border-radius: 4px; margin-bottom: 20px; }
    .notes label { font-size: 10px; text-transform: uppercase; color: #888; }
    .notes p { font-size: 12px; color: #444; margin-top: 4px; }
    .section-title { font-size: 14px; font-weight: 700; color: #1a56db; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid #1a56db; }
    .footer { text-align: center; font-size: 10px; color: #aaa; border-top: 1px solid #eee; padding-top: 12px; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <div class="company-header">
    <div class="company-header-left">
      <div class="company-name">Soluciones Ecológicas de Monterrey</div>
      <div class="project-name">${projectData?.name || 'Proyecto'}</div>
      ${locationStr ? `<div class="project-location">${locationStr}</div>` : ''}
      ${projectData?.contactName ? `<div class="project-attention">Atención a: ${projectData?.contactName}</div>` : ''}
    </div>
    <div class="company-header-right">
      ${logoHtml}
    </div>
  </div>

  <div class="header">
    <div class="header-left">
      <h1>Estimación de Avance de Obra</h1>
      <p>${projectData?.client || ''}</p>
    </div>
    <div class="header-right">
      <div class="est-label">Estimación</div>
      <div class="est-num">No. ${numero}</div>
      <div style="font-size:12px;color:#555;margin-top:4px;">Fecha: ${new Date(fecha + 'T12:00:00')?.toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-box">
      <label>Responsable</label>
      <p>${projectData?.responsible || '—'}</p>
    </div>
    <div class="info-box">
      <label>Total Esta Estimación (Neto)</label>
      <p style="color:#16a34a;font-size:16px;">${formatMXN(total_estimacion)}</p>
    </div>
    <div class="info-box">
      <label>Progreso Total del Proyecto</label>
      <p style="color:#1a56db;font-size:16px;">${parseFloat(projectData?.progress || 0)?.toFixed(1)}%</p>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Sección</th>
        <th>Concepto</th>
        <th class="center">Unidad</th>
        <th class="right">Cantidad</th>
        <th class="right">P.U. Final</th>
        <th class="right">Importe Final</th>
        <th class="center">% Acumulado</th>
        <th class="center">% Est. Anterior</th>
        <th class="center">% Est. Actual</th>
        <th class="right">Importe Estimación</th>
        <th class="right">(-) Anticipo ${porcentajeAnticipoPDF?.toFixed(0)}%</th>
        <th class="right">Importe Neto</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
    <tfoot>
      <tr class="total-row">
        <td colspan="9" class="right">TOTAL ESTIMACIÓN No. ${numero}</td>
        <td class="right">${formatMXN(rows?.reduce((s, r) => s + parseFloat(r?.importe_esta_estimacion || 0), 0))}</td>
        <td class="right">(${formatMXN(rows?.reduce((s, r) => s + parseFloat(r?.anticipo_esta_estimacion || parseFloat(r?.importe_esta_estimacion || 0) * (porcentajeAnticipoPDF / 100)), 0))})</td>
        <td class="right">${formatMXN(total_estimacion)}</td>
      </tr>
    </tfoot>
  </table>

  ${notas ? `<div class="notes"><label>Notas</label><p>${notas}</p></div>` : ''}

  <div class="section-title">Detalle de Conceptos Modificados</div>
  <table>
    <thead>
      <tr>
        <th>Concepto</th>
        <th class="center">Tipo</th>
        <th class="center">Unidad</th>
        <th class="right">Cantidad Inicial</th>
        <th class="right">Precio Unitario Inicial</th>
        <th class="right">Cantidad Final</th>
        <th class="right">Precio Unitario Final</th>
      </tr>
    </thead>
    <tbody>
      ${modificadosHtml}
    </tbody>
  </table>

  <div class="footer">
    Documento generado el ${new Date()?.toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })} — Estimación de avance de obra
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1000,height=700');
  if (!win) {
    alert('Por favor permite ventanas emergentes para generar el PDF.');
    return;
  }
  win?.document?.write(html);
  win?.document?.close();
  win?.focus();
  setTimeout(() => {
    win?.print();
  }, 600);
};

// ── Anticipo PDF Generation ──────────────────────────────────────────────────
const generateAnticipoPDF = async (allConceptos, projectData) => {
  const porcentajeAnticipo = parseFloat(projectData?.porcentaje_anticipo || 0);

  const formatMXN = (v) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })?.format(v || 0);

  const rows = (allConceptos || []);

  const rowsHtml = rows?.map((r) => {
    const importeInicial = parseFloat(r?.importe_inicial || r?.cantidad_inicial != null && r?.precio_unitario_inicial != null ? parseFloat(r?.cantidad_inicial || 0) * parseFloat(r?.precio_unitario_inicial || 0) : r?.importe || r?.importe_final || 0);
    const importeAnticipo = importeInicial * (porcentajeAnticipo / 100);
    return `
    <tr>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;">${r?.clave || r?.seccion || ''}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;">${r?.concepto || ''}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:center;">${r?.unidad || ''}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${parseFloat(r?.cantidad_inicial != null ? r?.cantidad_inicial : r?.cantidad || 0)?.toFixed(2)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${formatMXN(r?.precio_unitario_inicial != null ? r?.precio_unitario_inicial : r?.precio_unitario || r?.precioUnitario)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;">${formatMXN(importeInicial)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:center;">${porcentajeAnticipo?.toFixed(1)}%</td>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:11px;text-align:right;font-weight:600;">${formatMXN(importeAnticipo)}</td>
    </tr>
  `;
  })?.join('');

  const totalImporteFinal = rows?.reduce((sum, r) => {
    const imp = parseFloat(r?.importe_inicial || r?.cantidad_inicial != null && r?.precio_unitario_inicial != null ? parseFloat(r?.cantidad_inicial || 0) * parseFloat(r?.precio_unitario_inicial || 0) : r?.importe || r?.importe_final || 0);
    return sum + imp;
  }, 0);
  const totalImporteAnticipo = totalImporteFinal * (porcentajeAnticipo / 100);
  const subtotalAnticipo = totalImporteAnticipo;
  const ivaAnticipo = subtotalAnticipo * 0.16;
  const totalAnticipoConIva = subtotalAnticipo + ivaAnticipo;
  const locationParts = [
    projectData?.direccion || projectData?.location || '',
    projectData?.ciudad || '',
    projectData?.estadoUbicacion || projectData?.estado || '',
  ]?.filter(Boolean);
  const locationStr = locationParts?.join(', ') || projectData?.location || '';

  const logoBase64 = await getLogoBase64();
  const logoHtml = logoBase64
    ? `<img src="${logoBase64}" alt="Logo SOE" />`
    : '';

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8"/>
  <title>Hoja de Anticipo — ${projectData?.name || 'Proyecto'}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: #222; background: #fff; padding: 32px; }
    .company-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 3px solid #1a56db; }
    .company-header-left { flex: 1; }
    .company-header-right { display: flex; flex-direction: column; align-items: flex-end; }
    .company-header-right img { max-width: 120px; max-height: 50px; object-fit: contain; }
    .company-header .company-name { font-size: 20px; font-weight: 800; color: #000000; text-transform: uppercase; letter-spacing: 1px; }
    .company-header .project-name { font-size: 15px; font-weight: 700; color: #222; margin-top: 6px; }
    .company-header .project-location { font-size: 12px; color: #555; margin-top: 3px; }
    .company-header .project-attention { font-size: 12px; color: #333; margin-top: 3px; font-style: italic; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; border-bottom: 1px solid #ddd; padding-bottom: 16px; }
    .header-left h1 { font-size: 16px; font-weight: 700; color: #333; }
    .header-left p { font-size: 12px; color: #555; margin-top: 2px; }
    .header-right { text-align: right; }
    .header-right .anticipo-pct { font-size: 28px; font-weight: 800; color: #1a56db; }
    .header-right .anticipo-label { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
    .info-box { background: #f5f7ff; border-radius: 6px; padding: 10px 14px; }
    .info-box label { font-size: 10px; text-transform: uppercase; color: #888; letter-spacing: 0.5px; }
    .info-box p { font-size: 13px; font-weight: 600; color: #222; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    thead tr { background: #1a56db; color: #fff; }
    thead th { padding: 8px 8px; font-size: 10px; text-align: left; text-transform: uppercase; letter-spacing: 0.5px; }
    thead th.right { text-align: right; }
    thead th.center { text-align: center; }
    tbody tr:nth-child(even) { background: #f9fafb; }
    .total-row td { background: #1a56db; color: #fff; font-weight: 700; font-size: 13px; padding: 10px 8px; border: none; }
    .total-row td.right { text-align: right; }
    .section-title { font-size: 14px; font-weight: 700; color: #1a56db; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid #1a56db; }
    .footer { text-align: center; font-size: 10px; color: #aaa; border-top: 1px solid #eee; padding-top: 12px; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <div class="company-header">
    <div class="company-header-left">
      <div class="company-name">Soluciones Ecológicas de Monterrey</div>
      <div class="project-name">${projectData?.name || 'Proyecto'}</div>
      ${locationStr ? `<div class="project-location">${locationStr}</div>` : ''}
      ${projectData?.contactName ? `<div class="project-attention">Atención a: ${projectData?.contactName}</div>` : ''}
    </div>
    <div class="company-header-right">
      ${logoHtml}
    </div>
  </div>

  <div class="header">
    <div class="header-left">
      <h1>Hoja de Anticipo</h1>
      <p>${projectData?.client || ''}</p>
    </div>
    <div class="header-right">
      <div class="anticipo-label">Porcentaje de Anticipo</div>
      <div class="anticipo-pct">${porcentajeAnticipo?.toFixed(1)}%</div>
      <div style="font-size:12px;color:#555;margin-top:4px;">Fecha: ${new Date()?.toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-box">
      <label>Responsable</label>
      <p>${projectData?.responsible || '—'}</p>
    </div>
    <div class="info-box">
      <label>Total Anticipo</label>
      <p style="color:#1a56db;font-size:16px;">${formatMXN(totalImporteAnticipo)}</p>
    </div>
  </div>

  <div class="section-title">Catálogo de Conceptos — Anticipo</div>
  <table>
    <thead>
      <tr>
        <th>Sección</th>
        <th>Concepto</th>
        <th class="center">Unidad</th>
        <th class="right">Cantidad Inicial</th>
        <th class="right">P.U. Inicial</th>
        <th class="right">Importe Inicial</th>
        <th class="center">% Anticipo</th>
        <th class="right">Importe Anticipo</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
      <tfoot>
        <tr class="total-row">
          <td colspan="7" class="right">SUBTOTAL</td>
          <td class="right">${formatMXN(subtotalAnticipo)}</td>
        </tr>
        <tr class="total-row">
          <td colspan="7" class="right">IVA 16%</td>
          <td class="right">${formatMXN(ivaAnticipo)}</td>
        </tr>
        <tr class="total-row">
          <td colspan="7" class="right">TOTAL</td>
          <td class="right">${formatMXN(totalAnticipoConIva)}</td>
        </tr>
      </tfoot>
  </table>

  <div class="footer">
    Documento generado el ${new Date()?.toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })} — Hoja de Anticipo
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1000,height=700');
  if (!win) {
    alert('Por favor permite ventanas emergentes para generar el PDF.');
    return;
  }
  win?.document?.write(html);
  win?.document?.close();
  win?.focus();
  setTimeout(() => {
    win?.print();
  }, 600);
};

// ── EstimacionesSection component ────────────────────────────────────────────
const EstimacionesSection = ({ projectId, allConceptos, projectData, onRefetch }) => {
  //console.log(projectData);
  const [estimaciones, setEstimaciones] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newFecha, setNewFecha] = useState(new Date()?.toISOString()?.split('T')?.[0]);
  const [newNotas, setNewNotas] = useState('');
  const [deleting, setDeleting] = useState(null);

  const fetchEstimaciones = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const { data } = await estimacionService?.getEstimacionesByProyecto(projectId);
      setEstimaciones(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };



  useEffect(() => {
    fetchEstimaciones();
  }, [projectId]);

  // Build snapshot for new estimacion
  // For each concept: porcentaje_esta_estimacion = progreso_actual - progreso_acumulado_anterior
  const buildSnapshot = () => {
    const prevEstimacion = estimaciones?.length > 0
      ? estimaciones?.[estimaciones?.length - 1]
      : null;

    const prevMap = {};
    if (prevEstimacion) {
      (prevEstimacion?.conceptos_snapshot || [])?.forEach((c) => {
        prevMap[c.id] = parseFloat(c?.progreso_acumulado || 0);
      });
    }

    // Build accumulated cobros map: sum of importe_esta_estimacion per concept across ALL previous estimaciones
    const cobrosAcumuladosMap = {};
    estimaciones?.forEach((est) => {
      (est?.conceptos_snapshot || [])?.forEach((c) => {
        const paid = parseFloat(c?.importe_esta_estimacion || 0);
        if (paid !== 0) {
          cobrosAcumuladosMap[c.id] = (cobrosAcumuladosMap?.[c?.id] || 0) + paid;
        }
      });
    });

    const porcentajeAnticipo = parseFloat(projectData?.porcentaje_anticipo || 0);

    return allConceptos?.map((c) => {
      const progresoActual = parseFloat(c?.progreso || 0);
      const progresoAnterior = prevMap?.[c?.id] ?? 0;
      const porcentajeEstaEstimacion = Math.max(0, progresoActual - progresoAnterior);
      const importeFinal = parseFloat(c?.importe || 0);
      const importe = parseFloat(c?.importe_inicial || 0);

      // Validated cobro: what should be charged up to now minus what has already been charged
      const cantidad = parseFloat(c?.cantidad || 0);
      const cantidadIncial = parseFloat(c?.cantidad_inicial || 0);
      const precioUnitario = parseFloat(c?.precio_unitario || 0);
      const totalDeberiaHaberseCobrado = (progresoActual / 100) * cantidad * precioUnitario;
      const cobrosAnteriores = cobrosAcumuladosMap?.[c?.id] || 0;
      const importeEstaEstimacion = Math.max(0, totalDeberiaHaberseCobrado - cobrosAnteriores);

      // Anticipo deduction: 30% of importe_esta_estimacion
      const anticipoDeduccion = importeEstaEstimacion * (porcentajeAnticipo / 100);
      const importeNetoEstaEstimacion = importeEstaEstimacion - anticipoDeduccion;

      return {
        id: c?.id,
        clave: c?.clave || '',
        concepto: c?.concepto || '',
        unidad: c?.unidad || '',
        cantidad: cantidad,
        cantidad_inicial: c?.cantidad_inicial ?? null,
        precio_unitario: precioUnitario,
        precio_unitario_inicial: c?.precio_unitario_inicial ?? null,
        importe_final: importeFinal,
        importe: importe,
        progreso_acumulado: progresoActual,
        progreso_anterior: progresoAnterior,
        porcentaje_esta_estimacion: porcentajeEstaEstimacion,
        importe_esta_estimacion: importeEstaEstimacion,
        anticipo_esta_estimacion: anticipoDeduccion,
        importe_neto_esta_estimacion: importeNetoEstaEstimacion,
        _source: c?._source,
      };
    }) || [];
  };

  const computeTotal = (snapshot) => {
    return snapshot?.reduce((sum, r) => sum + (parseFloat(r?.importe_neto_esta_estimacion) || 0), 0) || 0;
  };

  const handleCreateEstimacion = async (e) => {
    e?.preventDefault();
    if (!projectId) return;
    setSaving(true);
    const snapshot = buildSnapshot();
    const total = computeTotal(snapshot);
    const numero = (estimaciones?.length || 0) + 1;

    const { error } = await estimacionService?.createEstimacion({
      proyectoId: projectId,
      numero,
      fecha: newFecha,
      notas: newNotas,
      conceptosSnapshot: snapshot,
      totalEstimacion: total,
    });

    if (!error) {
      // Update anticipo_utilizado for each concept in catalogo_conceptos
      await estimacionService?.updateAnticipoUtilizado(snapshot);
    }

    setSaving(false);
    if (error) {
      alert('Error al crear la estimación: ' + (error?.message || 'Error desconocido'));
      return;
    }
    await fetchEstimaciones();
    await onRefetch?.();
    setIsModalOpen(false);
    setNewNotas('');
    setNewFecha(new Date()?.toISOString()?.split('T')?.[0]);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta estimación?')) return;
    setDeleting(id);
    await estimacionService?.reverseAnticipoUtilizado(id);
    await estimacionService?.deleteEstimacion(id);
    setDeleting(null);
    await fetchEstimaciones();
    onRefetch?.();
  };

  // Preview snapshot for the modal
  const previewSnapshot = buildSnapshot();
  const previewTotal = computeTotal(previewSnapshot);

  return (
    <div className="bg-card rounded-lg border border-border p-4 md:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Estimaciones de Avance
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Genera estimaciones para cobro de avances de obra
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            variant="default"
            iconName="FilePlus"
            iconPosition="left"
            onClick={() => setIsModalOpen(true)}
          >
            Nueva Estimación
          </Button>
          <Button
            variant="outline"
            iconName="Download"
            iconPosition="left"
            onClick={() => generateAnticipoPDF(allConceptos, projectData)}
          >
            Descargar Hoja de Anticipo
          </Button>
        </div>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Icon name="Loader" size={22} className="text-primary animate-spin" />
          <span className="ml-2 text-muted-foreground text-sm">Cargando estimaciones...</span>
        </div>
      ) : estimaciones?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-3">
            <Icon name="FileText" size={24} className="text-primary" />
          </div>
          <p className="text-muted-foreground text-sm">No hay estimaciones generadas.</p>
          <p className="text-muted-foreground text-xs mt-1">
            Crea la primera estimación para comenzar a cobrar avances.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {estimaciones?.map((est) => (
            <div
              key={est?.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-background rounded-lg border border-border hover:border-primary/30 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center w-10 h-10 bg-primary/10 rounded-lg shrink-0">
                  <Icon name="FileText" size={20} className="text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Estimación No. {est?.numero}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(est?.fecha + 'T12:00:00')?.toLocaleDateString('es-MX', {
                      day: '2-digit', month: 'long', year: 'numeric'
                    })}
                    {' · '}
                    {(est?.conceptos_snapshot || [])?.length} conceptos
                  </p>
                  {est?.notas && (
                    <p className="text-xs text-muted-foreground mt-0.5 italic">
                      {est?.notas}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Total estimación</p>
                  <p className="text-base font-bold text-primary">
                    {formatCurrency(est?.total_estimacion)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                    title="Generar PDF"
                    onClick={() => generateEstimacionPDF(est, projectData)}
                  >
                    <Icon name="Download" size={14} />
                    PDF
                  </button>
                  {(() => {
                    const isLatest = est?.id === estimaciones?.[estimaciones?.length - 1]?.id;
                    return (
                      <button
                        className={`p-1.5 rounded transition-colors ${isLatest ? 'hover:bg-error/10 cursor-pointer' : 'opacity-30 cursor-not-allowed'}`}
                        title={isLatest ? 'Eliminar' : 'Solo se puede eliminar la última estimación'}
                        disabled={!isLatest || deleting === est?.id}
                        onClick={() => isLatest && handleDelete(est?.id)}
                      >
                        {deleting === est?.id
                          ? <Icon name="Loader" size={16} className="text-error animate-spin" />
                          : <Icon name="Trash2" size={16} className={isLatest ? 'text-error' : 'text-muted-foreground'} />
                        }
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {/* New Estimacion Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setNewNotas(''); }}
        title={`Nueva Estimación No. ${(estimaciones?.length || 0) + 1}`}
        onSubmit={handleCreateEstimacion}
        submitLabel={saving ? 'Guardando...' : 'Crear Estimación'}
      >
        <div className="space-y-4">
          <Input
            label="Fecha de Estimación"
            type="date"
            value={newFecha}
            onChange={(e) => setNewFecha(e?.target?.value)}
            required
          />
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Notas (opcional)</label>
            <textarea
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              rows={2}
              placeholder="Observaciones para esta estimación..."
              value={newNotas}
              onChange={(e) => setNewNotas(e?.target?.value)}
            />
          </div>

          {/* Preview table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-foreground">
                Vista previa de conceptos
              </p>
              <span className="text-xs text-muted-foreground">
                {previewSnapshot?.filter(r => r?.porcentaje_esta_estimacion > 0)?.length} conceptos con avance
              </span>
            </div>
            <div className="max-h-96 overflow-y-auto border border-border rounded-md">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground">Concepto</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">% Acum.</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">% Esta Est.</th>
                    <th className="text-right py-2 px-2 font-medium text-muted-foreground">Importe</th>
                    <th className="text-right py-2 px-2 font-medium text-red-500">(-) Anticipo</th>
                    <th className="text-right py-2 px-2 font-medium text-green-600">Neto</th>
                  </tr>
                </thead>
                <tbody>
                  {previewSnapshot?.map((row, idx) => (
                    <tr
                      key={idx}
                      className={`border-t border-border ${
                        row?.porcentaje_esta_estimacion > 0 ? 'bg-primary/5' : ''
                      }`}
                    >
                      <td className="py-1.5 px-2 text-foreground max-w-[160px] truncate" title={row?.concepto}>
                        {row?.concepto}
                      </td>
                      <td className="py-1.5 px-2 text-center text-muted-foreground">
                        {parseFloat(row?.progreso_acumulado || 0)?.toFixed(0)}%
                      </td>
                      <td className={`py-1.5 px-2 text-center font-semibold ${
                        row?.porcentaje_esta_estimacion > 0 ? 'text-primary' : 'text-muted-foreground'
                      }`}>
                        {parseFloat(row?.porcentaje_esta_estimacion || 0)?.toFixed(1)}%
                      </td>
                      <td className="py-1.5 px-2 text-right text-foreground">
                        {formatCurrency(row?.importe_esta_estimacion)}
                      </td>
                      <td className="py-1.5 px-2 text-right text-red-500">
                        ({formatCurrency(row?.anticipo_esta_estimacion || 0)})
                      </td>
                      <td className="py-1.5 px-2 text-right font-semibold text-green-600">
                        {formatCurrency(row?.importe_neto_esta_estimacion || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between mt-2 px-1">
              <span className="text-xs text-muted-foreground">Total neto esta estimación:</span>
              <span className="text-sm font-bold text-green-600">{formatCurrency(previewTotal)}</span>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

const CoordinationTab = ({ projectId, montoFinal, onRefetch, onStatusChange, projectData }) => {
  const [isConceptModalOpen, setIsConceptModalOpen] = useState(false);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState([]);
  const [importError, setImportError] = useState(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importSaving, setImportSaving] = useState(false);
  const fileInputRef = useRef(null);
  const [editingConcepto, setEditingConcepto] = useState(null);
  const [newConcept, setNewConcept] = useState(emptyConcepto);
  const [editConcept, setEditConcept] = useState(emptyConcepto);
  const [newActivity, setNewActivity] = useState({
    activity: '',
    startDate: '',
    endDate: '',
    responsible: ''
  });
  const [conceptCatalog, setConceptCatalog] = useState([]);
  const [loadingConceptos, setLoadingConceptos] = useState(false);
  const [conceptosError, setConceptosError] = useState(null);
  const [savingConcepto, setSavingConcepto] = useState(false);

  // editingSource: 'catalogo' | 'adicional'
  const [editingSource, setEditingSource] = useState(null);

  // ── Conceptos Adicionales state ──────────────────────────────────────────
  const [isAdicionalImportModalOpen, setIsAdicionalImportModalOpen] = useState(false);
  const [adicionalImportFile, setAdicionalImportFile] = useState(null);
  const [adicionalImportPreview, setAdicionalImportPreview] = useState([]);
  const [adicionalImportError, setAdicionalImportError] = useState(null);
  const [adicionalImportLoading, setAdicionalImportLoading] = useState(false);
  const [adicionalImportSaving, setAdicionalImportSaving] = useState(false);
  const adicionalFileInputRef = useRef(null);
  const [conceptosAdicionales, setConceptosAdicionales] = useState([]);
  const [loadingAdicionales, setLoadingAdicionales] = useState(false);
  const [adicionalesError, setAdicionalesError] = useState(null);
  const [savingAdicional, setSavingAdicional] = useState(false);

  const [workSchedule, setWorkSchedule] = useState([
  {
    id: 1,
    activity: 'Excavación y nivelación',
    startDate: new Date('2026-02-10'),
    endDate: new Date('2026-02-20'),
    responsible: 'Alberto Cantú',
    status: 'Completado',
    progress: 100
  },
  {
    id: 2,
    activity: 'Cimentación',
    startDate: new Date('2026-02-21'),
    endDate: new Date('2026-03-05'),
    responsible: 'Alberto Cantú',
    status: 'En Progreso',
    progress: 65
  },
  {
    id: 3,
    activity: 'Estructura nivel 1',
    startDate: new Date('2026-03-06'),
    endDate: new Date('2026-03-25'),
    responsible: 'Ing. Martínez',
    status: 'Pendiente',
    progress: 0
  },
  {
    id: 4,
    activity: 'Estructura nivel 2',
    startDate: new Date('2026-03-26'),
    endDate: new Date('2026-04-15'),
    responsible: 'Ing. Martínez',
    status: 'Pendiente',
    progress: 0
  }]
  );

  const [payrollReports, setPayrollReports] = useState([
  {
    id: 1,
    worker: 'Juan Pérez',
    role: 'Oficial Albañil',
    daysWorked: 12,
    dailyRate: 450.00,
    estimatedPayment: 5400.00
  },
  {
    id: 2,
    worker: 'Carlos Ramírez',
    role: 'Ayudante General',
    daysWorked: 12,
    dailyRate: 320.00,
    estimatedPayment: 3840.00
  },
  {
    id: 3,
    worker: 'Miguel Sánchez',
    role: 'Fierrero',
    daysWorked: 10,
    dailyRate: 480.00,
    estimatedPayment: 4800.00
  },
  {
    id: 4,
    worker: 'Roberto López',
    role: 'Carpintero',
    daysWorked: 10,
    dailyRate: 460.00,
    estimatedPayment: 4600.00
  }]
  );

  // Load conceptos from Supabase
  useEffect(() => {
    if (!projectId) return;
    let isMounted = true;

    const loadData = async () => {
      // Load catalogo conceptos
      setLoadingConceptos(true);
      setConceptosError(null);
      try {
        const { data, error } = await conceptoService?.getConceptosByProyecto(projectId);
        if (!isMounted) return;
        if (error) {
          setConceptosError('Error al cargar el catálogo de conceptos');
        } else {
          setConceptCatalog(data || []);
        }
      } catch (err) {
        if (!isMounted) return;
        setConceptosError('Error al cargar el catálogo de conceptos');
      } finally {
        if (isMounted) setLoadingConceptos(false);
      }

      // Load conceptos adicionales
      setLoadingAdicionales(true);
      setAdicionalesError(null);
      try {
        const { data, error } = await conceptoService?.getConceptosAdicionalesByProyecto(projectId);
        if (!isMounted) return;
        if (error) {
          setAdicionalesError('Error al cargar los conceptos adicionales');
        } else {
          setConceptosAdicionales(data || []);
        }
      } catch (err) {
        if (!isMounted) return;
        setAdicionalesError('Error al cargar los conceptos adicionales');
      } finally {
        if (isMounted) setLoadingAdicionales(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [projectId]);

  const fetchConceptos = async () => {
    if (!projectId) return;
    setLoadingConceptos(true);
    setConceptosError(null);
    try {
      const { data, error } = await conceptoService?.getConceptosByProyecto(projectId);
      if (error) {
        setConceptosError('Error al cargar el catálogo de conceptos');
      } else {
        setConceptCatalog(data || []);
      }
    } catch (err) {
      setConceptosError('Error al cargar el catálogo de conceptos');
    } finally {
      setLoadingConceptos(false);
    }
  };

  const fetchConceptosAdicionales = async () => {
    if (!projectId) return;
    setLoadingAdicionales(true);
    setAdicionalesError(null);
    try {
      const { data, error } = await conceptoService?.getConceptosAdicionalesByProyecto(projectId);
      if (error) {
        setAdicionalesError('Error al cargar los conceptos adicionales');
      } else {
        setConceptosAdicionales(data || []);
      }
    } catch (err) {
      setAdicionalesError('Error al cargar los conceptos adicionales');
    } finally {
      setLoadingAdicionales(false);
    }
  };

  const refetchAllConceptos = async () => {
    await fetchConceptos();
    await fetchConceptosAdicionales();
  };

  // "Agregar Concepto" button → inserts into conceptos_adicionales with seccion = "Extraordinario"
  const handleAddConcept = () => {
    setNewConcept(emptyConcepto);
    setIsConceptModalOpen(true);
  };

  const handleConceptSubmit = async (e) => {
    e?.preventDefault();
    if (!projectId) {
      alert('No se encontró el ID del proyecto');
      return;
    }
    setSavingAdicional(true);
    const { data, error } = await conceptoService?.addConceptoAdicional({
      proyectoId: projectId,
      clave: newConcept?.clave,
      concepto: newConcept?.concepto,
      unidad: newConcept?.unidad,
      cantidad: newConcept?.cantidad,
      precioUnitario: newConcept?.precioUnitario,
      progreso: 0,
    });
    setSavingAdicional(false);
    if (error) {
      alert('Error al agregar el concepto: ' + (error?.message || 'Error desconocido'));
      return;
    }
    await fetchConceptosAdicionales();
    setIsConceptModalOpen(false);
    setNewConcept(emptyConcepto);
    onRefetch?.();
  };

  // Edit handler — works for both catalogo and adicionales
  const handleEditConcept = (item, source) => {
    setEditingConcepto(item);
    setEditingSource(source);
    setEditConcept({
      clave: item?.clave || '',
      concepto: item?.concepto || '',
      unidad: item?.unidad || 'm²',
      cantidad: item?.cantidad || '',
      precioUnitario: item?.precio_unitario || '',
      progreso: item?.progreso ?? 0,
    });
    setIsEditModalOpen(true);
  };

  const handleEditConceptSubmit = async (e) => {
    e?.preventDefault();
    if (!editingConcepto?.id) return;

    if (editingSource === 'catalogo') {
      setSavingConcepto(true);
      const { error } = await conceptoService?.updateConcepto(editingConcepto?.id, {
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
      await fetchConceptos();
    } else {
      setSavingAdicional(true);
      const { error } = await conceptoService?.updateConceptoAdicional(editingConcepto?.id, {
        clave: editConcept?.clave,
        concepto: editConcept?.concepto,
        unidad: editConcept?.unidad,
        cantidad: editConcept?.cantidad,
        precioUnitario: editConcept?.precioUnitario,
        progreso: editConcept?.progreso,
        proyectoId: projectId,
      });
      setSavingAdicional(false);
      if (error) {
        alert('Error al actualizar el concepto: ' + (error?.message || 'Error desconocido'));
        return;
      }
      await fetchConceptosAdicionales();
    }

    setIsEditModalOpen(false);
    setEditingConcepto(null);
    setEditingSource(null);
    onRefetch?.();
  };

  const handleDeleteAdicional = async (conceptId) => {
    if (!window.confirm('¿Está seguro de que desea eliminar este concepto adicional?')) return;
    const { error } = await conceptoService?.deleteConceptoAdicional(conceptId, projectId);
    if (error) {
      alert('Error al eliminar el concepto adicional: ' + (error?.message || 'Error desconocido'));
      return;
    }
    await fetchConceptosAdicionales();
    onRefetch?.();
  };

  const handleAddActivity = () => {
    setIsActivityModalOpen(true);
  };

  const handleActivitySubmit = (e) => {
    e?.preventDefault();
    const activity = {
      id: workSchedule?.length + 1,
      activity: newActivity?.activity,
      startDate: new Date(newActivity?.startDate),
      endDate: new Date(newActivity?.endDate),
      responsible: newActivity?.responsible,
      status: 'Pendiente',
      progress: 0
    };
    setWorkSchedule([...workSchedule, activity]);
    setIsActivityModalOpen(false);
    setNewActivity({ activity: '', startDate: '', endDate: '', responsible: '' });
  };

  const handleExportReport = () => {
    alert('Generando reporte de nómina en formato PDF...');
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

      const range = XLSX?.utils?.decode_range(sheet?.['!ref'] || 'A1');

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
        setImportError('No se encontró la fila de encabezados. Asegúrate de que el Excel tenga columnas: SECCION, CONCEPTO, UNID, CANT, PU, IMPORTE');
        setImportLoading(false);
        return;
      }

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

      const parsed = [];
      let currentSeccion = '';

      for (let r = headerRow + 1; r <= range?.e?.r; r++) {
        const getCell = (col) => {
          if (col === -1) return null;
          const cell = sheet?.[XLSX?.utils?.encode_cell({ r, c: col })];
          return cell ? cell?.v : null;
        };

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

        const populated = [concepto, unidad, cantidad, pu, importe]?.filter(
          (v) => v !== null && v !== undefined && String(v)?.trim() !== ''
        );

        if (populated?.length < 3) continue;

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
      const { error } = await conceptoService?.addConceptoAdicional({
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
    await fetchConceptos();
    await fetchConceptosAdicionales();
    onRefetch?.();
  };

  const handleImportAdicionalExcel = () => {
    setAdicionalImportFile(null);
    setAdicionalImportPreview([]);
    setAdicionalImportError(null);
    setIsAdicionalImportModalOpen(true);
  };

  const handleAdicionalFileChange = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    setAdicionalImportFile(file);
    setAdicionalImportError(null);
    setAdicionalImportLoading(true);
    try {
      const XLSX = await import('xlsx');
      const arrayBuffer = await file?.arrayBuffer();
      const workbook = XLSX?.read(arrayBuffer, { type: 'array', cellStyles: true });
      const sheetName = workbook?.SheetNames?.[0];
      const sheet = workbook?.Sheets?.[sheetName];

      const range = XLSX?.utils?.decode_range(sheet?.['!ref'] || 'A1');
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
        setAdicionalImportError('No se encontró la fila de encabezados. Asegúrate de que el Excel tenga columnas: SECCION, CONCEPTO, UNID, CANT, PU, IMPORTE');
        setAdicionalImportLoading(false);
        return;
      }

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

      const parsed = [];
      let currentSeccion = '';

      for (let r = headerRow + 1; r <= range?.e?.r; r++) {
        const getCell = (col) => {
          if (col === -1) return null;
          const cell = sheet?.[XLSX?.utils?.encode_cell({ r, c: col })];
          return cell ? cell?.v : null;
        };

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

        const populated = [concepto, unidad, cantidad, pu, importe]?.filter(
          (v) => v !== null && v !== undefined && String(v)?.trim() !== ''
        );

        if (populated?.length < 3) continue;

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
        setAdicionalImportError('No se encontraron filas válidas en el archivo. Verifica que el Excel tenga el formato correcto.');
        setAdicionalImportLoading(false);
        return;
      }

      setAdicionalImportPreview(parsed);
    } catch (err) {
      console.error('Error parsing Excel:', err);
      setAdicionalImportError('Error al leer el archivo Excel: ' + (err?.message || 'Error desconocido'));
    }
    setAdicionalImportLoading(false);
  };

  const handleAdicionalImportSubmit = async () => {
    if (!adicionalImportPreview?.length || !projectId) return;
    setAdicionalImportSaving(true);
    let successCount = 0;
    let errorCount = 0;
    for (const row of adicionalImportPreview) {
      const { error } = await conceptoService?.addConceptoAdicional({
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
    setAdicionalImportSaving(false);
    if (errorCount > 0) {
      alert(`Importación completada: ${successCount} conceptos adicionales importados, ${errorCount} errores.`);
    } else {
      alert(`Se importaron ${successCount} conceptos adicionales exitosamente.`);
    }
    setIsAdicionalImportModalOpen(false);
    setAdicionalImportFile(null);
    setAdicionalImportPreview([]);
    await fetchConceptosAdicionales();
    onRefetch?.();
  };



  const getStatusColor = (status) => {
    const statusMap = {
      'Completado': 'bg-success text-success-foreground',
      'En Progreso': 'bg-warning text-warning-foreground',
      'Pendiente': 'bg-muted text-muted-foreground',
      'Retrasado': 'bg-error text-error-foreground'
    };
    return statusMap?.[status] || 'bg-muted text-muted-foreground';
  };

  const formatDate = (date) => {
    return new Date(date)?.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const totalPayroll = payrollReports?.reduce((sum, report) => sum + report?.estimatedPayment, 0);

  // Badge color for seccion type
  const getSeccionBadge = (seccion) => {
    if (seccion === 'Aditiva') return 'bg-success/10 text-success border border-success/30';
    if (seccion === 'Deductiva') return 'bg-error/10 text-error border border-error/30';
    if (seccion === 'Extraordinario') return 'bg-warning/10 text-warning border border-warning/30';
    return 'bg-muted text-muted-foreground';
  };

  // Compute seccion dynamically — never read from DB
  const computeSeccion = (item) => {
    if (item?._source === 'adicional') return 'Extraordinario';
    // catalogo: compare current importe vs importe_inicial
    const importe = parseFloat(item?.importe) || 0;
    const importeInicial = parseFloat(item?.importe_inicial) || 0;
    if (importeInicial === 0) return 'Catálogo';
    if (importe > importeInicial) return 'Aditiva';
    if (importe < importeInicial) return 'Deductiva';
    return 'Catálogo';
  };

  // Combined list of all concepts (catalogo + adicionales)
  const allConceptosList = [
    ...(conceptCatalog || [])?.map(c => ({ ...c, _source: 'catalogo' })),
    ...(conceptosAdicionales || [])?.map(c => ({ ...c, _source: 'adicional' }))
  ];

  // Weighted overall progress using ALL concepts (catalogo + adicionales)
  const totalImporteCatalogo = (conceptCatalog || [])?.reduce((sum, c) => sum + (parseFloat(c?.importe) || 0), 0);
  const totalImporteAdicionales = (conceptosAdicionales || [])?.reduce((sum, c) => sum + (parseFloat(c?.importe) || 0), 0);
  const estimatedBudget = totalImporteCatalogo + totalImporteAdicionales;
  const gastoReal = allConceptosList?.reduce((sum, c) => sum + ((parseFloat(c?.progreso) || 0) / 100) * (parseFloat(c?.importe) || 0), 0) || 0;
  const budgetVariance = estimatedBudget > 0
    ? `${((gastoReal / estimatedBudget) * 100)?.toFixed(1)}%`
    : '0%';

  const porcentajeAnticipo = Number(projectData?.porcentaje_anticipo || 0);

  const isLoading = loadingConceptos || loadingAdicionales;
  const hasError = conceptosError || adicionalesError;

  // Compute and report obra status
  React.useEffect(() => {
    const allConceptos = [...(conceptCatalog || []), ...(conceptosAdicionales || [])];
    if (allConceptos?.length === 0) {
      onStatusChange?.('pendiente');
      return;
    }
    const allAt100 = allConceptos?.every(c => (c?.progreso ?? 0) >= 100);
    const allAt0 = allConceptos?.every(c => (c?.progreso ?? 0) === 0);
    if (allAt100) {
      onStatusChange?.('completado');
    } else if (allAt0) {
      onStatusChange?.('pendiente');
    } else {
      onStatusChange?.('en_progreso');
    }
  }, [conceptCatalog, conceptosAdicionales]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-card rounded-lg border border-border p-4 md:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 bg-primary bg-opacity-10 rounded-lg">
              <Icon name="DollarSign" size={24} className="text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">Presupuesto Autorizado</p>
              <p className="text-xl md:text-2xl font-heading font-semibold text-foreground data-text truncate">
                {formatCurrency(estimatedBudget)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border p-4 md:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 bg-warning bg-opacity-10 rounded-lg">
              <Icon name="TrendingDown" size={24} className="text-warning" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">Avance Actual</p>
              <p className="text-xl md:text-2xl font-heading font-semibold text-foreground data-text truncate">
                {formatCurrency(gastoReal)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border p-4 md:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 bg-success bg-opacity-10 rounded-lg">
              <Icon name="Percent" size={24} className="text-success" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">Indicador Presupuestal</p>
              <p className="text-xl md:text-2xl font-heading font-semibold text-foreground data-text truncate">
                {budgetVariance}
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* ── Catálogo de Conceptos (Unified) ─────────────────────────────── */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
              Catálogo de Conceptos
            </h3>
            <p className="text-sm text-muted-foreground mt-1">Sección: Obra</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" iconName="Upload" iconPosition="left" onClick={handleImportExcel}>
              Importar desde Excel
            </Button>
            <Button variant="default" iconName="Plus" iconPosition="left" onClick={handleAddConcept}>
              Agregar Concepto Adicional
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Icon name="Loader" size={24} className="text-primary animate-spin" />
            <span className="ml-2 text-muted-foreground">Cargando conceptos...</span>
          </div>
        ) : hasError ? (
          <div className="flex flex-col items-start gap-3 py-6">
            <div className="flex items-center gap-2 text-destructive">
              <Icon name="AlertCircle" size={18} />
              <span className="text-sm">{conceptosError || adicionalesError}</span>
            </div>
            <button
              onClick={() => { fetchConceptos(); fetchConceptosAdicionales(); }}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
            >
              <Icon name="RefreshCw" size={14} />
              Reintentar
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-muted">
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Tipo</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Sección</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Concepto</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Unidad</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Cantidad Cotizada</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">P. Unitario</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Cantidad Final</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">P. Unitario Final</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Importe</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Importe Anticipo</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground text-amber-600">Anticipo Utilizado</th>
                  <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Progreso</th>
                  <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {allConceptosList?.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-muted-foreground text-sm">
                      No hay conceptos registrados. Agrega el primer concepto.
                    </td>
                  </tr>
                ) : (
                  allConceptosList?.map((item) => {
                    const seccionLabel = computeSeccion(item);
                    return (
                      <tr
                        key={`${item?._source}-${item?.id}`}
                        className={`border-b border-border hover:bg-background transition-colors ${
                          item?._source === 'adicional' ? 'bg-muted/30' : ''
                        }`}>
                        <td className="py-3 px-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            seccionLabel === 'Catálogo' ? 'bg-primary/10 text-primary border border-primary/20'
                              : getSeccionBadge(seccionLabel)
                          }`}>
                            {seccionLabel}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-sm text-foreground font-medium data-text">{item?.clave}</td>
                        <td className="py-3 px-2 text-sm text-foreground">{item?.concepto}</td>
                        <td className="py-3 px-2 text-sm text-muted-foreground">{item?.unidad}</td>
                        <td className="py-3 px-2 text-sm text-foreground data-text">{item?.cantidad_inicial ?? "NA"}</td>
                        <td className="py-3 px-2 text-sm text-foreground data-text">{item?.precio_unitario_inicial != null ? formatCurrency(item?.precio_unitario_inicial) : "NA"}</td>
                        <td className="py-3 px-2 text-sm text-foreground data-text">{item?.cantidad}</td>
                        <td className="py-3 px-2 text-sm text-foreground data-text">{formatCurrency(item?.precio_unitario)}</td>
                        <td className="py-3 px-2 text-sm text-foreground font-semibold data-text">{formatCurrency(item?.importe)}</td>
                        <td className="py-3 px-2 text-sm text-foreground font-semibold data-text">{(formatCurrency(item?.importe_inicial * porcentajeAnticipo /100))}</td>
                        <td className="py-3 px-2 text-sm font-semibold data-text text-amber-600">{formatCurrency(item?._source === 'catalogo' ? (item?.anticipo_utilizado || 0) : 0)}</td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2 min-w-[100px]">
                            <div className="flex-1 bg-muted rounded-full h-2">
                              <div
                                className="bg-primary h-2 rounded-full transition-all"
                                style={{ width: `${item?.progreso ?? 0}%` }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground w-8 text-right">{item?.progreso ?? 0}%</span>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              className="p-1 hover:bg-background rounded transition-colors"
                              title="Editar"
                              onClick={() => handleEditConcept(item, item?._source)}>
                              <Icon name="Edit" size={18} className="text-primary" />
                            </button>
                            {item?._source === 'adicional' && (
                              <button
                                className="p-1 hover:bg-background rounded transition-colors"
                                title="Eliminar"
                                onClick={() => handleDeleteAdicional(item?.id)}>
                                <Icon name="Trash2" size={18} className="text-error" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {allConceptosList?.length > 0 && (
<tfoot>
{(() => {

  const subtotal =
    allConceptosList?.reduce(
      (sum, c) => sum + (parseFloat(c?.importe) || 0),
      0
    ) || 0;

  const iva = subtotal * 0.16;

  const total = subtotal + iva;

  const anticipoUtilizado =
    allConceptosList
      ?.filter(c => c?._source === 'catalogo')
      ?.reduce(
        (sum, c) => sum + (parseFloat(c?.anticipo_utilizado) || 0),
        0
      ) || 0;

  return (
    <>
      <tr className="border-t-2 border-border bg-muted">
        <td colSpan={8} className="py-3 px-2 text-sm font-semibold text-foreground text-right">
          Subtotal:
        </td>

        <td className="py-3 px-2 text-sm font-bold text-foreground data-text">
          {formatCurrency(subtotal)}
        </td>

        <td />

        <td className="py-3 px-2 text-sm font-bold text-amber-600 data-text">
          {formatCurrency(anticipoUtilizado)}
        </td>

        <td />
        <td />
      </tr>

      <tr className="bg-muted">
        <td colSpan={8} className="py-3 px-2 text-sm font-semibold text-foreground text-right">
          IVA (16%):
        </td>

        <td className="py-3 px-2 text-sm font-bold text-foreground data-text">
          {formatCurrency(iva)}
        </td>

        <td />
        <td />
        <td />
        <td />
      </tr>

      <tr className="bg-muted">
        <td colSpan={8} className="py-3 px-2 text-base font-bold text-primary text-right">
          Total:
        </td>

        <td className="py-3 px-2 text-base font-bold text-primary data-text">
          {formatCurrency(total)}
        </td>

        <td />
        <td />
        <td />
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
      {/* ── Estimaciones de Avance ─────────────────────────────────────────── */}
      <EstimacionesSection
        projectId={projectId}
        allConceptos={allConceptosList}
        projectData={projectData}
        onRefetch={refetchAllConceptos}
      />
      {/* Add Concepto Modal (inserts into adicionales with seccion=Extraordinario) */}
      <Modal
        isOpen={isConceptModalOpen}
        onClose={() => setIsConceptModalOpen(false)}
        title="Agregar Concepto"
        onSubmit={handleConceptSubmit}
        submitLabel={savingAdicional ? 'Guardando...' : 'Agregar'}>
        <ConceptFormFields values={newConcept} onChange={setNewConcept} />
      </Modal>
      {/* Edit Concepto Modal (handles both catalogo and adicionales) */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => { setIsEditModalOpen(false); setEditingConcepto(null); setEditingSource(null); }}
        title={editingSource === 'adicional' ? 'Editar Concepto Adicional' : 'Editar Concepto'}
        onSubmit={handleEditConceptSubmit}
        submitLabel={(savingConcepto || savingAdicional) ? 'Guardando...' : 'Guardar Cambios'}>
        <ConceptFormFields values={editConcept} onChange={setEditConcept} />
      </Modal>
      {/* Add Activity Modal */}
      <Modal
        isOpen={isActivityModalOpen}
        onClose={() => setIsActivityModalOpen(false)}
        title="Agregar Actividad al Programa de Obra"
        onSubmit={handleActivitySubmit}
        submitLabel="Agregar">
        <div className="space-y-4">
          <Input
            label="Actividad"
            type="text"
            value={newActivity?.activity}
            onChange={(e) => setNewActivity({ ...newActivity, activity: e?.target?.value })}
            placeholder="Ej: Excavación y nivelación"
            required />
          <Input
            label="Fecha de Inicio"
            type="date"
            value={newActivity?.startDate}
            onChange={(e) => setNewActivity({ ...newActivity, startDate: e?.target?.value })}
            required />
          <Input
            label="Fecha de Fin"
            type="date"
            value={newActivity?.endDate}
            onChange={(e) => setNewActivity({ ...newActivity, endDate: e?.target?.value })}
            required />
          <Input
            label="Responsable"
            type="text"
            value={newActivity?.responsible}
            onChange={(e) => setNewActivity({ ...newActivity, responsible: e?.target?.value })}
            required />
        </div>
      </Modal>
      {/* Import Excel Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => { setIsImportModalOpen(false); setImportFile(null); setImportPreview([]); setImportError(null); }}
        title="Importar Conceptos desde Excel"
        onSubmit={importPreview?.length > 0 ? handleImportSubmit : (e) => { e?.preventDefault(); }}
        submitLabel={importSaving ? 'Importando...' : (importPreview?.length > 0 ? `Importar (${importPreview?.length} conceptos)` : 'Seleccionar archivo')}>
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
      {/* Import Adicional Excel Modal */}
      <Modal
        isOpen={isAdicionalImportModalOpen}
        onClose={() => { setIsAdicionalImportModalOpen(false); setAdicionalImportFile(null); setAdicionalImportPreview([]); setAdicionalImportError(null); }}
        title="Importar Conceptos Adicionales desde Excel"
        onSubmit={adicionalImportPreview?.length > 0 ? handleAdicionalImportSubmit : (e) => { e?.preventDefault(); }}
        submitLabel={adicionalImportSaving ? 'Importando...' : (adicionalImportPreview?.length > 0 ? `Importar (${adicionalImportPreview?.length} conceptos)` : 'Seleccionar archivo')}>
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
              ref={adicionalFileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleAdicionalFileChange}
              className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer border border-input rounded-md p-1"
            />
          </div>
          {adicionalImportLoading && (
            <div className="flex items-center gap-2 text-primary">
              <Icon name="Loader" size={18} className="animate-spin" />
              <span className="text-sm">Procesando archivo...</span>
            </div>
          )}
          {adicionalImportError && (
            <div className="flex items-start gap-2 bg-error/10 border border-error/30 rounded-md p-3">
              <Icon name="AlertCircle" size={16} className="text-error mt-0.5 shrink-0" />
              <p className="text-sm text-error">{adicionalImportError}</p>
            </div>
          )}
          {adicionalImportPreview?.length > 0 && (
            <div>
              <p className="text-sm font-medium text-foreground mb-2">
                Vista previa: <span className="text-primary">{adicionalImportPreview?.length} conceptos encontrados</span>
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
                    {adicionalImportPreview?.map((row, idx) => (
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

export default CoordinationTab;