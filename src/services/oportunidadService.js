import { supabase } from '../lib/supabase';
import { isSchemaError, logServiceError } from './serviceUtils';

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

const toSnakeCase = (obj) => {
  if (!obj) return obj;
  if (Array.isArray(obj)) return obj?.map(toSnakeCase);
  if (typeof obj !== 'object') return obj;
  return Object.keys(obj)?.reduce((acc, key) => {
    const snakeKey = key?.replace(/[A-Z]/g, (letter) => `_${letter?.toLowerCase()}`);
    acc[snakeKey] = toSnakeCase(obj?.[key]);
    return acc;
  }, {});
};

export const oportunidadService = {
  async getAll() {
    try {
      const { data, error } = await supabase?.from('oportunidades')?.select('*, clients(id, company_name, contact_name)')?.order('created_at', { ascending: false });
      if (error) {
        logServiceError('oportunidadService.getAll', error);
        if (isSchemaError(error)) throw error;
        return [];
      }
      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error fetching oportunidades:', error);
      throw error;
    }
  },

  async create(oportunidadData) {
    try {
      const snakeData = toSnakeCase(oportunidadData);
      const { data, error } = await supabase?.from('oportunidades')?.insert(snakeData)?.select('*, clients(id, company_name, contact_name)')?.single();
      if (error) {
        logServiceError('oportunidadService.create', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { data: toCamelCase(data), error: null };
    } catch (error) {
      console.error('Error creating oportunidad:', error);
      throw error;
    }
  },

  async update(id, oportunidadData) {
    try {
      const snakeData = toSnakeCase(oportunidadData);
      const { data, error } = await supabase?.from('oportunidades')?.update(snakeData)?.eq('id', id)?.select('*, clients(id, company_name, contact_name)')?.single();
      if (error) {
        logServiceError('oportunidadService.update', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { data: toCamelCase(data), error: null };
    } catch (error) {
      console.error('Error updating oportunidad:', error);
      throw error;
    }
  },

  async delete(id) {
    try {
      const { error } = await supabase?.from('oportunidades')?.delete()?.eq('id', id);
      if (error) {
        logServiceError('oportunidadService.delete', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { error: null };
    } catch (error) {
      console.error('Error deleting oportunidad:', error);
      throw error;
    }
  },

  async linkToProject(oportunidadId, proyectoId) {
    try {
      const { data, error } = await supabase?.from('oportunidades')?.update({ proyecto_id: proyectoId, estatus: 'ganada' })?.eq('id', oportunidadId)?.select()?.single();
      if (error) {
        logServiceError('oportunidadService.linkToProject', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { data: toCamelCase(data), error: null };
    } catch (error) {
      console.error('Error linking oportunidad to project:', error);
      throw error;
    }
  },
};
