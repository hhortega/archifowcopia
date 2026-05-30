import { supabase } from '../lib/supabase';

export const proveedorService = {
  // Get all catalog providers
  async getCatProveedores() {
    try {
      const { data, error } = await supabase
        ?.from('cat_proveedores')
        ?.select('*')
        ?.eq('activo', true)
        ?.order('nombre', { ascending: true });
      if (error) {
        if (error?.code === 'PGRST301' || error?.message?.includes('JWT')) {
          console.error('Auth error in getCatProveedores - user not authenticated:', error);
          return { data: [], error };
        }
        console.error('Error fetching cat_proveedores:', error);
        return { data: [], error };
      }
      return { data: data || [], error: null };
    } catch (err) {
      console.error('Error in getCatProveedores:', err);
      return { data: [], error: err };
    }
  },

  // Get providers assigned to a project
  async getProveedoresByProject(proyectoId) {
    try {
      const { data, error } = await supabase
        ?.from('proyecto_proveedores')
        ?.select(`
          *,
          proveedor:cat_proveedores(id, nombre, rfc, contacto, telefono, email, especialidad)
        `)
        ?.eq('proyecto_id', proyectoId)
        ?.order('created_at', { ascending: false });
      if (error) {
        if (error?.code === 'PGRST301' || error?.message?.includes('JWT')) {
          console.error('Auth error in getProveedoresByProject - user not authenticated:', error);
          return { data: [], error };
        }
        console.error('Error fetching proyecto_proveedores:', error);
        return { data: [], error };
      }
      return { data: data || [], error: null };
    } catch (err) {
      console.error('Error in getProveedoresByProject:', err);
      return { data: [], error: err };
    }
  },

  // Add a provider to a project (from catalog or new)
  async addProveedorToProject(proyectoId, proveedorData) {
    try {
      const insertData = {
        proyecto_id: proyectoId,
        proveedor_id: proveedorData?.proveedorId || null,
        nombre_proveedor: proveedorData?.nombre,
        rfc: proveedorData?.rfc || null,
        contacto: proveedorData?.contacto || null,
        telefono: proveedorData?.telefono || null,
        email: proveedorData?.email || null,
        especialidad: proveedorData?.especialidad || null,
        notas: proveedorData?.notas || null,
      };
      const { data, error } = await supabase
        ?.from('proyecto_proveedores')
        ?.insert(insertData)
        ?.select()
        ?.single();
      if (error) {
        console.error('Error adding proveedor to project:', error);
        return { data: null, error };
      }
      return { data, error: null };
    } catch (err) {
      console.error('Error in addProveedorToProject:', err);
      return { data: null, error: err };
    }
  },

  // Create a new provider in catalog and optionally link to project
  async createCatProveedor(proveedorData) {
    try {
      const insertData = {
        nombre: proveedorData?.nombre,
        rfc: proveedorData?.rfc || null,
        contacto: proveedorData?.contacto || null,
        telefono: proveedorData?.telefono || null,
        email: proveedorData?.email || null,
        especialidad: proveedorData?.especialidad || null,
        activo: true,
      };
      const { data, error } = await supabase
        ?.from('cat_proveedores')
        ?.insert(insertData)
        ?.select()
        ?.single();
      if (error) {
        console.error('Error creating cat_proveedor:', error);
        return { data: null, error };
      }
      return { data, error: null };
    } catch (err) {
      console.error('Error in createCatProveedor:', err);
      return { data: null, error: err };
    }
  },

  // Update a provider in catalog
  async updateCatProveedor(id, proveedorData) {
    try {
      const updateData = {
        nombre: proveedorData?.nombre,
        rfc: proveedorData?.rfc || null,
        contacto: proveedorData?.contacto || null,
        telefono: proveedorData?.telefono || null,
        email: proveedorData?.email || null,
        especialidad: proveedorData?.especialidad || null,
        activo: proveedorData?.activo !== undefined ? proveedorData?.activo : true,
        updated_at: new Date()?.toISOString(),
      };
      const { data, error } = await supabase
        ?.from('cat_proveedores')
        ?.update(updateData)
        ?.eq('id', id)
        ?.select()
        ?.single();
      if (error) {
        console.error('Error updating cat_proveedor:', error);
        return { data: null, error };
      }
      return { data, error: null };
    } catch (err) {
      console.error('Error in updateCatProveedor:', err);
      return { data: null, error: err };
    }
  },

  // Delete a provider from catalog
  async deleteCatProveedor(id) {
    try {
      const { error } = await supabase
        ?.from('cat_proveedores')
        ?.delete()
        ?.eq('id', id);
      if (error) {
        console.error('Error deleting cat_proveedor:', error);
        return { error };
      }
      return { error: null };
    } catch (err) {
      console.error('Error in deleteCatProveedor:', err);
      return { error: err };
    }
  },

  // Get ALL catalog providers (including inactive) for catalog management
  async getAllCatProveedoresForCatalog() {
    try {
      const { data, error } = await supabase
        ?.from('cat_proveedores')
        ?.select('*')
        ?.order('nombre', { ascending: true });
      if (error) {
        console.error('Error fetching all cat_proveedores:', error);
        return { data: [], error };
      }
      return { data: data || [], error: null };
    } catch (err) {
      console.error('Error in getAllCatProveedoresForCatalog:', err);
      return { data: [], error: err };
    }
  },

  // Remove a provider from a project
  async removeProveedorFromProject(proyectoProveedorId) {
    try {
      const { error } = await supabase
        ?.from('proyecto_proveedores')
        ?.delete()
        ?.eq('id', proyectoProveedorId);
      if (error) {
        console.error('Error removing proveedor from project:', error);
        return { error };
      }
      return { error: null };
    } catch (err) {
      console.error('Error in removeProveedorFromProject:', err);
      return { error: err };
    }
  },
};
