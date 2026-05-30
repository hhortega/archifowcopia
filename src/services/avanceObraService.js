import { supabase } from '../lib/supabase';

export const avanceObraService = {
  /**
   * Fetch all catalogo_conceptos and conceptos_adicionales for a project
   * combined into a single flat list with a "tipo" discriminator.
   */
  async getConceptosParaObra(proyectoId) {
    try {
      const [catResult, adicResult] = await Promise.all([
        supabase
          ?.from('catalogo_conceptos')
          ?.select('id, clave, concepto, unidad, cantidad_inicial, cantidad, cantidad_obra, progreso')
          ?.eq('proyecto_id', proyectoId)
          ?.eq('activo', true)
          ?.order('clave', { ascending: true }),
        supabase
          ?.from('conceptos_adicionales')
          ?.select('id, clave, concepto, unidad, cantidad_inicial, cantidad, cantidad_obra, progreso')
          ?.eq('proyecto_id', proyectoId)
          ?.eq('activo', true)
          ?.order('clave', { ascending: true }),
      ]);

      if (catResult?.error) throw catResult?.error;
      if (adicResult?.error) throw adicResult?.error;

      const catalogo = (catResult?.data || [])?.map(c => ({ ...c, tipo: 'Catálogo' }));
      const adicionales = (adicResult?.data || [])?.map(c => ({ ...c, tipo: 'Adicional' }));

      return { data: [...catalogo, ...adicionales], error: null };
    } catch (error) {
      console.error('Error fetching conceptos para obra:', error);
      return { data: [], error };
    }
  },

  /**
   * Register a new avance entry and accumulate cantidad_obra on the source table.
   */
  async registrarAvance({ conceptoId, source, proyectoId, cantidad, usuarioId }) {
    try {
      const cantidadNum = parseFloat(cantidad) || 0;

      // 1. Insert the registro
      const { data: registro, error: insertError } = await supabase
        ?.from('avance_obra_registros')
        ?.insert([{
          concepto_id: conceptoId,
          source,
          proyecto_id: proyectoId,
          cantidad: cantidadNum,
          usuario_id: usuarioId || null,
          fecha: new Date()?.toISOString(),
        }])
        ?.select('*')
        ?.single();

      if (insertError) throw insertError;

      // 2. Accumulate cantidad_obra on the source table
      const tableName = source === 'catalogo' ? 'catalogo_conceptos' : 'conceptos_adicionales';

      // Get current cantidad_obra
      const { data: current, error: fetchError } = await supabase
        ?.from(tableName)
        ?.select('cantidad_obra, cantidad')
        ?.eq('id', conceptoId)
        ?.single();

      if (fetchError) throw fetchError;

      const newCantidadObra = (parseFloat(current?.cantidad_obra) || 0) + cantidadNum;
      const cantidadFinal = parseFloat(current?.cantidad) || 0;
      const newProgreso = cantidadFinal > 0 ? Math.min((newCantidadObra / cantidadFinal) * 100, 100) : 0;

      const { error: updateError } = await supabase
        ?.from(tableName)
        ?.update({ cantidad_obra: newCantidadObra, progreso: newProgreso, updated_at: new Date()?.toISOString() })
        ?.eq('id', conceptoId);

      if (updateError) throw updateError;

      return { data: registro, newCantidadObra, error: null };
    } catch (error) {
      console.error('Error registrando avance de obra:', error);
      return { data: null, newCantidadObra: null, error };
    }
  },

  /**
   * Fetch the latest avance_obra_registros for a project, joined with user info.
   */
  async getUltimosRegistros(proyectoId, limit = 20) {
    try {
      const { data, error } = await supabase
        ?.from('avance_obra_registros')
        ?.select(`
          id,
          concepto_id,
          source,
          cantidad,
          fecha,
          usuario_id
        `)
        ?.eq('proyecto_id', proyectoId)
        ?.order('fecha', { ascending: false })
        ?.limit(limit);

      if (error) throw error;

      const registros = data || [];

      // Fetch user names from public.usuarios for the unique user_ids
      const userIds = [...new Set(registros.map(r => r.usuario_id).filter(Boolean))];
      let usuariosMap = {};
      if (userIds?.length > 0) {
        const { data: usuariosData } = await supabase
          ?.from('usuarios')
          ?.select('id, nombre')
          ?.in('id', userIds);
        (usuariosData || [])?.forEach(u => { usuariosMap[u.id] = u?.nombre; });
      }

      const enriched = registros?.map(r => ({
        ...r,
        usuarios: r?.usuario_id ? { nombre: usuariosMap?.[r?.usuario_id] || 'Desconocido' } : null,
      }));

      return { data: enriched, error: null };
    } catch (error) {
      console.error('Error fetching ultimos registros:', error);
      return { data: [], error };
    }
  },

  /**
   * Delete an avance registro and subtract its cantidad from cantidad_obra on the source table.
   */
  async deleteRegistro({ registroId, conceptoId, source, cantidad }) {
    try {
      const cantidadNum = parseFloat(cantidad) || 0;
      const tableName = source === 'catalogo' ? 'catalogo_conceptos' : 'conceptos_adicionales';

      // 1. Get current cantidad_obra
      const { data: current, error: fetchError } = await supabase
        ?.from(tableName)
        ?.select('cantidad_obra, cantidad')
        ?.eq('id', conceptoId)
        ?.single();

      if (fetchError) throw fetchError;

      const newCantidadObra = Math.max((parseFloat(current?.cantidad_obra) || 0) - cantidadNum, 0);
      const cantidadFinal = parseFloat(current?.cantidad) || 0;
      const newProgreso = cantidadFinal > 0 ? Math.min((newCantidadObra / cantidadFinal) * 100, 100) : 0;

      // 2. Delete the registro
      const { error: deleteError } = await supabase
        ?.from('avance_obra_registros')
        ?.delete()
        ?.eq('id', registroId);

      if (deleteError) throw deleteError;

      // 3. Update cantidad_obra and progreso on the concept table
      const { error: updateError } = await supabase
        ?.from(tableName)
        ?.update({ cantidad_obra: newCantidadObra, progreso: newProgreso, updated_at: new Date()?.toISOString() })
        ?.eq('id', conceptoId);

      if (updateError) throw updateError;

      return { newCantidadObra, newProgreso, error: null };
    } catch (error) {
      console.error('Error eliminando registro de avance:', error);
      return { newCantidadObra: null, newProgreso: null, error };
    }
  },
};
