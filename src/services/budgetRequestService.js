import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';

const toCamelCase = (obj) => {
  if (!obj) return obj;
  if (Array.isArray(obj)) return obj?.map(toCamelCase);
  if (typeof obj !== 'object') return obj;
  return Object.keys(obj)?.reduce((acc, key) => {
    const camelKey = key?.replace(/_([a-z])/g, (_, letter) => letter?.toUpperCase());
    acc[camelKey] = toCamelCase(obj?.[key]);
    return acc;
  }, {});
};

export const budgetRequestService = {
  // Get all requests for a project
  async getByProjectId(projectId) {
    try {
      const { data, error } = await supabase?.from('solicitudes_actualizacion_presupuesto')?.select('*')?.eq('proyecto_id', projectId)?.order('fecha_solicitud', { ascending: false });
      if (error) {
        logServiceError('budgetRequestService.getByProjectId', error);
        return [];
      }
      return toCamelCase(data || []);
    } catch (err) {
      console.error('Error in getByProjectId:', err);
      return [];
    }
  },

  // Log a history entry for a solicitud
  async logHistory({ solicitudId, usuarioId, usuarioEmail, accion, notas }) {
    try {
      const { error } = await supabase?.from('historial_solicitudes_presupuesto')?.insert({
        solicitud_id: solicitudId,
        usuario_id: usuarioId || null,
        usuario_email: usuarioEmail || null,
        accion: accion,
        fecha: new Date()?.toISOString(),
        notas: notas || null
      });
      if (error) {
        console.error('Error logging history:', error?.message);
      }
    } catch (err) {
      console.error('Error in logHistory:', err);
    }
  },

  // Get history for a specific solicitud
  async getHistoryBySolicitudId(solicitudId) {
    try {
      const { data, error } = await supabase
        ?.from('historial_solicitudes_presupuesto')
        ?.select('*')
        ?.eq('solicitud_id', solicitudId)
        ?.order('fecha', { ascending: true });
      if (error) {
        console.error('Error fetching history:', error?.message);
        return [];
      }
      return toCamelCase(data || []);
    } catch (err) {
      console.error('Error in getHistoryBySolicitudId:', err);
      return [];
    }
  },

  // Get all history entries for a project (all solicitudes)
  async getHistoryByProjectId(projectId) {
    try {
      const { data, error } = await supabase
        ?.from('historial_solicitudes_presupuesto')
        ?.select('*, solicitudes_actualizacion_presupuesto!inner(proyecto_id, monto_actual, monto_nuevo, motivo)')
        ?.eq('solicitudes_actualizacion_presupuesto.proyecto_id', projectId)
        ?.order('fecha', { ascending: false });
      if (error) {
        console.error('Error fetching project history:', error?.message);
        return [];
      }
      return toCamelCase(data || []);
    } catch (err) {
      console.error('Error in getHistoryByProjectId:', err);
      return [];
    }
  },

  // Create a new budget update request
  async createRequest({ proyectoId, presupuestoId, montoActual, montoNuevo, motivo, usuarioId, usuarioEmail }) {
    try {
      const { data, error } = await supabase?.from('solicitudes_actualizacion_presupuesto')?.insert({
          proyecto_id: proyectoId,
          presupuesto_id: presupuestoId,
          monto_actual: montoActual,
          monto_nuevo: montoNuevo,
          motivo: motivo,
          estado: 'En revision',
          fecha_solicitud: new Date()?.toISOString()
        })?.select()?.single();

      if (error) {
        console.error('Error creating budget request:', error?.message);
        return { data: null, error: error?.message };
      }

      // Log history: Solicitud Creada
      if (data?.id) {
        await this.logHistory({
          solicitudId: data?.id,
          usuarioId: usuarioId || null,
          usuarioEmail: usuarioEmail || null,
          accion: 'Solicitud Creada',
          notas: `Monto nuevo solicitado: ${montoNuevo}. Motivo: ${motivo}`
        });
      }

      return { data: toCamelCase(data), error: null };
    } catch (err) {
      console.error('Error in createRequest:', err);
      return { data: null, error: err?.message };
    }
  },

  // Approve a request: update estado to Aprobado, update presupuesto_estimado in presupuestos
  async approveRequest(requestId, presupuestoId, montoNuevo, usuarioId, usuarioEmail) {
    try {
      // Update the request estado
      const { error: reqError } = await supabase?.from('solicitudes_actualizacion_presupuesto')?.update({
          estado: 'Aprobado',
          fecha_respuesta: new Date()?.toISOString()
        })?.eq('id', requestId);

      if (reqError) {
        console.error('Error approving request:', reqError?.message);
        return { error: reqError?.message };
      }

      // Update presupuesto_estimado in presupuestos
      const { error: presError } = await supabase?.from('presupuestos')?.update({ presupuesto_estimado: montoNuevo })?.eq('id', presupuestoId);

      if (presError) {
        console.error('Error updating presupuesto_estimado:', presError?.message);
        return { error: presError?.message };
      }

      // Log history: Aprobado
      await this.logHistory({
        solicitudId: requestId,
        usuarioId: usuarioId || null,
        usuarioEmail: usuarioEmail || null,
        accion: 'Aprobado',
        notas: `Monto estimado actualizado a: ${montoNuevo}`
      });

      return { error: null };
    } catch (err) {
      console.error('Error in approveRequest:', err);
      return { error: err?.message };
    }
  },

  // Reject a request: update estado to Rechazado
  async rejectRequest(requestId, usuarioId, usuarioEmail) {
    try {
      const { error } = await supabase?.from('solicitudes_actualizacion_presupuesto')?.update({
          estado: 'Rechazado',
          fecha_respuesta: new Date()?.toISOString()
        })?.eq('id', requestId);

      if (error) {
        console.error('Error rejecting request:', error?.message);
        return { error: error?.message };
      }

      // Log history: Rechazado
      await this.logHistory({
        solicitudId: requestId,
        usuarioId: usuarioId || null,
        usuarioEmail: usuarioEmail || null,
        accion: 'Rechazado',
        notas: 'Solicitud rechazada sin cambios al presupuesto'
      });

      return { error: null };
    } catch (err) {
      console.error('Error in rejectRequest:', err);
      return { error: err?.message };
    }
  }
};
