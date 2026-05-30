import { supabase } from '../lib/supabase';
import { isSchemaError, logServiceError } from './serviceUtils';

// Convert snake_case to camelCase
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

// Convert camelCase to snake_case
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

export const clientService = {
  async searchClients(searchTerm) {
    try {
      const { data, error } = await supabase?.from('clients')?.select('*')?.ilike('company_name', `%${searchTerm}%`)?.order('company_name', { ascending: true })?.limit(10);
      if (error) {
        logServiceError('searchClients', error);
        if (isSchemaError(error)) throw error;
        return [];
      }
      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error searching clients:', error);
      throw error;
    }
  },

  async getAllClients() {
    try {
      const { data, error } = await supabase?.from('clients')?.select('*')?.order('company_name', { ascending: true });
      if (error) {
        logServiceError('getAllClients', error);
        if (isSchemaError(error)) throw error;
        return [];
      }
      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error getting all clients:', error);
      throw error;
    }
  },

  async getClientById(clientId) {
    try {
      const { data, error } = await supabase?.from('clients')?.select('*')?.eq('id', clientId)?.maybeSingle();
      if (error) {
        logServiceError('getClientById', error);
        if (isSchemaError(error)) throw error;
        return null;
      }
      return toCamelCase(data);
    } catch (error) {
      console.error('Error getting client by ID:', error);
      throw error;
    }
  },

  async createClient(clientData) {
    try {
      const snakeCaseData = toSnakeCase(clientData);
      const { data, error } = await supabase?.from('clients')?.insert(snakeCaseData)?.select()?.single();
      if (error) {
        logServiceError('createClient', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { data: toCamelCase(data), error: null };
    } catch (error) {
      console.error('Error creating client:', error);
      throw error;
    }
  },

  async updateClient(clientId, clientData) {
    try {
      const snakeCaseData = toSnakeCase(clientData);
      const { data, error } = await supabase?.from('clients')?.update(snakeCaseData)?.eq('id', clientId)?.select()?.single();
      if (error) {
        logServiceError('updateClient', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { data: toCamelCase(data), error: null };
    } catch (error) {
      console.error('Error updating client:', error);
      throw error;
    }
  },

  async deleteClient(clientId) {
    try {
      const { error } = await supabase?.from('clients')?.delete()?.eq('id', clientId);
      if (error) {
        logServiceError('deleteClient', error);
        if (isSchemaError(error)) throw error;
        return { error: error?.message };
      }
      return { error: null };
    } catch (error) {
      console.error('Error deleting client:', error);
      throw error;
    }
  },

  async checkClientByRfc(rfc) {
    try {
      const { data, error } = await supabase?.from('clients')?.select('*')?.eq('rfc', rfc)?.maybeSingle();
      if (error) {
        logServiceError('checkClientByRfc', error);
        if (isSchemaError(error)) throw error;
        return null;
      }
      return toCamelCase(data);
    } catch (error) {
      console.error('Error checking client by RFC:', error);
      throw error;
    }
  }
};