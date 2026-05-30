import { supabase } from '../lib/supabase';

export const revisionService = {
  async getRevisionesByProyecto(proyectoId) {
    try {
      const { data, error } = await supabase
        ?.from('revisiones_anteproyecto')
        ?.select('*, usuarios(nombre)')
        ?.eq('proyecto_id', proyectoId)
        ?.order('fecha', { ascending: false });

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error) {
      console.error('Error fetching revisiones:', error);
      return { data: [], error };
    }
  },

  async resolveUsuarioId(authUser) {
    if (!authUser) return null;
    try {
      // First try matching by id (works when auth.users id === usuarios.id)
      const { data: byId } = await supabase
        ?.from('usuarios')
        ?.select('id')
        ?.eq('id', authUser?.id)
        ?.single();
      if (byId?.id) return byId?.id;

      // Fallback: match by email
      if (authUser?.email) {
        const { data: byEmail } = await supabase
          ?.from('usuarios')
          ?.select('id')
          ?.eq('email', authUser?.email)
          ?.single();
        if (byEmail?.id) return byEmail?.id;
      }
      return null;
    } catch {
      return null;
    }
  },

  async addRevision({ proyectoId, comentario, estado = 'Pendiente', version = 1, authUser }) {
    try {
      const usuarioId = await this.resolveUsuarioId(authUser);

      const { data, error } = await supabase?.from('revisiones_anteproyecto')?.insert([
          {
            proyecto_id: proyectoId,
            comentario,
            estado,
            version,
            usuario_id: usuarioId,
            fecha: new Date()?.toISOString(),
          },
        ])?.select('*, usuarios(nombre)')?.single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error adding revision:', error);
      return { data: null, error };
    }
  },
};
