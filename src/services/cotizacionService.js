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

export const cotizacionService = {
  async getByOportunidad(oportunidadId) {
    try {
      const { data, error } = await supabase
        ?.from('cotizacion_items')
        ?.select('*')
        ?.eq('oportunidad_id', oportunidadId)
        ?.order('created_at', { ascending: true });
      if (error) {
        logServiceError('cotizacionService.getByOportunidad', error);
        if (isSchemaError(error)) throw error;
        return [];
      }
      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error fetching cotizacion items:', error);
      throw error;
    }
  },

  async create(itemData) {
    try {
      const snakeData = toSnakeCase(itemData);
      const { data, error } = await supabase
        ?.from('cotizacion_items')
        ?.insert(snakeData)
        ?.select()
        ?.single();
      if (error) {
        logServiceError('cotizacionService.create', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { data: toCamelCase(data), error: null };
    } catch (error) {
      console.error('Error creating cotizacion item:', error);
      throw error;
    }
  },

  async update(id, itemData) {
    try {
      const snakeData = toSnakeCase(itemData);
      const { data, error } = await supabase
        ?.from('cotizacion_items')
        ?.update(snakeData)
        ?.eq('id', id)
        ?.select()
        ?.single();
      if (error) {
        logServiceError('cotizacionService.update', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { data: toCamelCase(data), error: null };
    } catch (error) {
      console.error('Error updating cotizacion item:', error);
      throw error;
    }
  },

  async delete(id) {
    try {
      const { error } = await supabase
        ?.from('cotizacion_items')
        ?.delete()
        ?.eq('id', id);
      if (error) {
        logServiceError('cotizacionService.delete', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { error: null };
    } catch (error) {
      console.error('Error deleting cotizacion item:', error);
      throw error;
    }
  },
};
