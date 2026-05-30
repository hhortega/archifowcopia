import { supabase } from '../lib/supabase';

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

// Check if error is schema-related
const isSchemaError = (error) => {
  if (!error) return false;
  
  if (error?.code && typeof error?.code === 'string') {
    const errorClass = error?.code?.substring(0, 2);
    if (errorClass === '42' || errorClass === '08') {
      return true;
    }
    if (errorClass === '23') {
      return false;
    }
  }
  
  if (error?.message) {
    const schemaErrorPatterns = [
      /relation.*does not exist/i,
      /column.*does not exist/i,
      /function.*does not exist/i,
      /syntax error/i,
      /invalid.*syntax/i,
      /type.*does not exist/i,
      /undefined.*column/i,
      /undefined.*table/i,
      /undefined.*function/i,
    ];
    
    return schemaErrorPatterns?.some(pattern => pattern?.test(error?.message));
  }
  
  return false;
};

export const projectService = {
  // Get all project types (catalog)
  async getProjectTypes() {
    try {
      const { data, error } = await supabase?.from('cat_tipo_proyecto')?.select('*')?.eq('activo', true)?.order('nombre_tipo', { ascending: true });

      if (error) {
        if (isSchemaError(error)) {
          console.error('Schema error in getProjectTypes:', error?.message);
          throw error;
        } else if (error?.code === 'PGRST116') {
          return [];
        } else {
          console.log('Get project types error:', error?.message);
          return [];
        }
      }

      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error getting project types:', error);
      throw error;
    }
  },

  // Get project name 
  async getProjectTypeName(catTipoProyectoId) {
    try {
      const { data, error } = await supabase?.from('cat_tipo_proyecto')?.select('nombre_tipo')?.eq('id', catTipoProyectoId);

      if (error) {
        if (isSchemaError(error)) {
          console.error('Schema error in getProjectTypeName:', error?.message);
          throw error;
        } else if (error?.code === 'PGRST116') {
          return [];
        } else {
          console.log('Get project name error:', error?.message);
          return [];
        }
      }

      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error getting project type name: ', error);
      throw error;
    }
  },


  // Get all project sectors (catalog)
  async getProjectSectors() {
    try {
      const { data, error } = await supabase?.from('cat_giro_proyecto')?.select('*')?.eq('activo', true)?.order('nombre_giro', { ascending: true });

      if (error) {
        if (isSchemaError(error)) {
          console.error('Schema error in getProjectTypes:', error?.message);
          throw error;
        } else if (error?.code === 'PGRST116') {
          return [];
        } else {
          console.log('Get project types error:', error?.message);
          return [];
        }
      }

      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error getting project types:', error);
      throw error;
    }
  },

  // Get all roles (catalog)
  async getRoles() {
    try {
      const { data, error } = await supabase?.from('cat_roles')?.select('*')?.eq('activo', true)?.order('nombre', { ascending: true });

      if (error) {
        if (isSchemaError(error)) {
          console.error('Schema error in getRoles:', error?.message);
          throw error;
        } else if (error?.code === 'PGRST116') {
          return [];
        } else {
          console.log('Get roles error:', error?.message);
          return [];
        }
      }

      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error getting roles:', error);
      throw error;
    }
  },

  // Get all usuarios
  async getUsuarios() {
    try {
      const { data, error } = await supabase?.from('usuarios')?.select(`
          *,
          rol:cat_roles(id, nombre)
        `)?.eq('activo', true)?.order('nombre', { ascending: true });

      if (error) {
        if (isSchemaError(error)) {
          console.error('Schema error in getUsuarios:', error?.message);
          throw error;
        } else if (error?.code === 'PGRST116') {
          return [];
        } else {
          console.log('Get usuarios error:', error?.message);
          return [];
        }
      }

      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error getting usuarios:', error);
      throw error;
    }
  },

  // Create new project with budget
  async createProject(projectData) {
    try {
      // First create the budget
      const budgetData = {
        presupuesto_estimado: projectData?.estimatedBudget,
        porcentaje_material: projectData?.materialsPercentage,
        porcentaje_mano_obra: projectData?.laborPercentage,
        porcentaje_equipamiento: projectData?.equipmentPercentage,
        porcentaje_contingencia: projectData?.contingencyPercentage,
        moneda: projectData?.currency,
        notas: projectData?.budgetNotes
      };

      const { data: budget, error: budgetError } = await supabase?.from('presupuestos')?.insert(budgetData)?.select()?.single();

      if (budgetError) {
        if (isSchemaError(budgetError)) {
          console.error('Schema error in createProject (budget):', budgetError?.message);
          throw budgetError;
        } else {
          console.log('Create budget error:', budgetError?.message);
          return { error: budgetError?.message };
        }
      }

      // Then create the project
      const projectInsertData = {
        nombre_proyecto: projectData?.projectName,
        cliente_id: projectData?.clientId,
        cat_tipo_proyecto_id: projectData?.projectType,
        cat_giro_proyecto_id: projectData?.projectSector,
        contrato: projectData?.contractNumber,
        direccion: projectData?.direccion || projectData?.projectAddress,
        ciudad: projectData?.city,
        estado: projectData?.state,
        latitud: projectData?.latitude ? parseFloat(projectData?.latitude) : null,
        longitud: projectData?.longitude ? parseFloat(projectData?.longitude) : null,
        codigo_postal: projectData?.postalCode,
        area_terreno_m2: projectData?.areaTerreno ? parseFloat(projectData?.areaTerreno) : null,
        area_construccion_m2: projectData?.areaConstruccion ? parseFloat(projectData?.areaConstruccion) : null,
        usuario_id: projectData?.responsiblePerson,
        fecha_inicio: projectData?.estimatedStartDate,
        fecha_fin_estimado: projectData?.estimatedEndDate,
        descripcion: projectData?.scopeDescription,
        concepto: projectData?.projectName,
        progreso: 0.00,
        presupuesto_id: budget?.id,
        estado_avance: projectData?.estadoAvance || 'En Progreso',
        etapa_inicial: projectData?.initialStage,
        niveles: projectData?.levels ? parseInt(projectData?.levels) : null,
        porcentaje_anticipo: projectData?.anticipoPercentage !== undefined && projectData?.anticipoPercentage !== '' ? parseFloat(projectData?.anticipoPercentage) : 0,
      };

      const { data: project, error: projectError } = await supabase?.from('proyectos')?.insert(projectInsertData)?.select()?.single();

      if (projectError) {
        if (isSchemaError(projectError)) {
          console.error('Schema error in createProject (project):', projectError?.message);
          throw projectError;
        } else {
          console.log('Create project error:', projectError?.message);
          return { error: projectError?.message };
        }
      }

      return { data: toCamelCase(project), error: null };
    } catch (error) {
      console.error('Error creating project:', error);
      throw error;
    }
  },

  // Get all projects
  async getAllProjects() {
    try {
      const { data, error } = await supabase?.from('proyectos')?.select(`
          *,
          cliente:clients(id, company_name),
          tipo_proyecto:cat_tipo_proyecto(id, nombre_tipo),
          usuario:usuarios(id, nombre),
          presupuesto:presupuestos(*)
        `)?.order('created_at', { ascending: false });

      if (error) {
        if (isSchemaError(error)) {
          console.error('Schema error in getAllProjects:', error?.message);
          throw error;
        } else if (error?.code === 'PGRST116') {
          return [];
        } else {
          console.log('Get all projects error:', error?.message);
          return [];
        }
      }

      return toCamelCase(data || []);
    } catch (error) {
      console.error('Error getting all projects:', error);
      throw error;
    }
  },

  // Get project by ID
  async getProjectById(projectId) {
    try {
      const { data, error } = await supabase?.from('proyectos')?.select(`
          *,
          cliente:clients(id, company_name, rfc, contact_name, contact_email,contact_phone,address),
          tipo_proyecto:cat_tipo_proyecto(id, nombre_tipo),
          usuario:usuarios(id, nombre, email),
          presupuesto:presupuestos(*)
        `)?.eq('id', projectId)?.maybeSingle();

      if (error) {
        if (isSchemaError(error)) {
          console.error('Schema error in getProjectById:', error?.message);
          throw error;
        } else {
          console.log('Get project by ID error:', error?.message);
          return null;
        }
      }

      return toCamelCase(data);
    } catch (error) {
      console.error('Error getting project by ID:', error);
      throw error;
    }
  },

  // Update project
  async updateProject(projectId, updates) {
    try {
      const snakeCaseUpdates = toSnakeCase(updates);
      
      const { data, error } = await supabase
        ?.from('proyectos')
        ?.update(snakeCaseUpdates)
        ?.eq('id', projectId)
        ?.select()
        ?.single();

      if (error) {
        if (isSchemaError(error)) {
          console.error('Schema error in updateProject:', error?.message);
          throw error;
        } else {
          console.log('Update project error:', error?.message);
          return { error: error?.message };
        }
      }

      return { data: toCamelCase(data), error: null };
    } catch (error) {
      console.error('Error updating project:', error);
      throw error;
    }
  },

  async deleteProject(projectId) {
    try {
      const { error } = await supabase?.from('proyectos')?.delete()?.eq('id', projectId);
      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Error deleting project:', err);
      throw err;
    }
  }
};