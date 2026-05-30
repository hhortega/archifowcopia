import { supabase } from '../lib/supabase';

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

export const subproyectoService = {
  // Get all subprojects (rows in proyectos where subproyecto = parentProjectId)
  async getByProyectoId(parentProjectId) {
    try {
      const { data, error } = await supabase
        ?.from('proyectos')
        ?.select(`
          *,
          cliente:clients(id, company_name),
          tipo_proyecto:cat_tipo_proyecto(id, nombre_tipo),
          usuario:usuarios(id, nombre),
          presupuesto:presupuestos(*)
        `)
        ?.eq('subproyecto', parentProjectId)
        ?.order('created_at', { ascending: true });
      if (error) throw error;
      return toCamelCase(data || []);
    } catch (err) {
      console.error('Error fetching subproyectos:', err);
      throw err;
    }
  },

  // Get a single subproject by its own id
  async getById(id) {
    try {
      const { data, error } = await supabase
        ?.from('proyectos')
        ?.select(`
          *,
          cliente:clients(id, company_name),
          tipo_proyecto:cat_tipo_proyecto(id, nombre_tipo),
          usuario:usuarios(id, nombre),
          presupuesto:presupuestos(*)
        `)
        ?.eq('id', id)
        ?.maybeSingle();
      if (error) throw error;
      return toCamelCase(data);
    } catch (err) {
      console.error('Error fetching subproyecto:', err);
      throw err;
    }
  },

  // Create a new subproject as a row in proyectos with subproyecto = parentProjectId
  async create(subproyectoData) {
    try {
      // First create a budget record for the subproject
      let presupuestoId = null;
      if (subproyectoData?.presupuestoInicial) {
        const { data: budget, error: budgetError } = await supabase
          ?.from('presupuestos')
          ?.insert({
            presupuesto_estimado: parseFloat(subproyectoData?.presupuestoInicial),
            moneda: 'MXN',
          })
          ?.select()
          ?.single();
        if (!budgetError && budget) {
          presupuestoId = budget?.id;
        }
      }

      const insertData = {
        nombre_proyecto: subproyectoData?.nombreSubproyecto,
        subproyecto: subproyectoData?.proyectoId,
        // Inherited fields from parent
        cliente_id: subproyectoData?.clienteId || null,
        usuario_id: subproyectoData?.usuarioId || null,
        direccion: subproyectoData?.direccion || '',
        ciudad: subproyectoData?.ciudad || null,
        estado: subproyectoData?.estado || null,
        latitud: subproyectoData?.latitud ? parseFloat(subproyectoData?.latitud) : null,
        longitud: subproyectoData?.longitud ? parseFloat(subproyectoData?.longitud) : null,
        codigo_postal: subproyectoData?.codigoPostal || null,
        area_terreno_m2: subproyectoData?.areaTerrenoM2 ? parseFloat(subproyectoData?.areaTerrenoM2) : null,
        area_construccion_m2: subproyectoData?.areaConstruccionM2 ? parseFloat(subproyectoData?.areaConstruccionM2) : null,
        // Subproject-specific fields
        cat_giro_proyecto_id: subproyectoData?.sector || null,
        cat_tipo_proyecto_id: subproyectoData?.tipo || null,
        descripcion: subproyectoData?.descripcion || null,
        fecha_inicio: subproyectoData?.fechaInicioEstimada || null,
        fecha_fin_estimado: subproyectoData?.fechaFinalizacionEstimada || null,
        presupuesto_id: presupuestoId,
        estado_avance: 'En Progreso',
        progreso: 0,
        concepto: subproyectoData?.nombreSubproyecto,
      };

      const { data, error } = await supabase
        ?.from('proyectos')
        ?.insert(insertData)
        ?.select(`
          *,
          cliente:clients(id, company_name),
          tipo_proyecto:cat_tipo_proyecto(id, nombre_tipo),
          usuario:usuarios(id, nombre),
          presupuesto:presupuestos(*)
        `)
        ?.single();
      if (error) throw error;
      return toCamelCase(data);
    } catch (err) {
      console.error('Error creating subproyecto:', err);
      throw err;
    }
  },

  // Count subprojects per parent project id
  async getCountsByProyectoIds(proyectoIds) {
    try {
      if (!proyectoIds || proyectoIds?.length === 0) return {};
      const { data, error } = await supabase
        ?.from('proyectos')
        ?.select('subproyecto')
        ?.in('subproyecto', proyectoIds);
      if (error) throw error;
      const counts = {};
      (data || [])?.forEach(row => {
        const id = row?.subproyecto;
        counts[id] = (counts?.[id] || 0) + 1;
      });
      return counts;
    } catch (err) {
      console.error('Error fetching subproyecto counts:', err);
      return {};
    }
  },
};
