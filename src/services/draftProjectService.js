import { supabase } from '../lib/supabase';
import { logServiceError } from './serviceUtils';
import { clearStaleSession } from '../lib/supabase';

// Helper to handle JWT decode errors by clearing stale session
const handleJwtError = (error) => {
  if (error?.code === 'PGRST301' || error?.message?.includes('JWT') || error?.details?.includes('JWT')) {
    clearStaleSession();
    supabase?.auth?.signOut();
  }
};

// Reuse resolveUsuarioId pattern from revisionService
export const resolveUsuarioId = async (authUser) => {
  if (!authUser) return null;
  try {
    const { data: byId } = await supabase
      ?.from('usuarios')
      ?.select('id')
      ?.eq('id', authUser?.id)
      ?.single();
    if (byId?.id) return byId?.id;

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
};

// Map camelCase formData to snake_case borrador columns
const mapFormDataToBorrador = (formData) => ({
  nombre_proyecto: formData?.projectName || null,
  cat_tipo_proyecto_id: formData?.projectType || null,
  cat_giro_proyecto_id: formData?.projectSector || null,
  contrato: formData?.contractNumber || null,
  direccion: formData?.direccion || formData?.projectAddress || null,
  ciudad: formData?.city || null,
  estado: formData?.state || null,
  latitud: formData?.latitude ? parseFloat(formData?.latitude) : null,
  longitud: formData?.longitude ? parseFloat(formData?.longitude) : null,
  codigo_postal: formData?.postalCode || null,
  area_terreno_m2: formData?.areaTerreno ? parseFloat(formData?.areaTerreno) : null,
  area_construccion_m2: formData?.areaConstruccion ? parseFloat(formData?.areaConstruccion) : null,
  usuario_id: formData?.responsiblePerson || null,
  fecha_inicio: formData?.estimatedStartDate || null,
  fecha_fin_estimado: formData?.estimatedEndDate || null,
  descripcion: formData?.scopeDescription || null,
  concepto: formData?.projectName || null,
  etapa_inicial: formData?.initialStage || null,
  niveles: formData?.levels ? parseInt(formData?.levels) : null,
  estado_avance: formData?.estadoAvance || 'En Progreso',
  presupuesto_estimado: formData?.estimatedBudget ? parseFloat(formData?.estimatedBudget) : null,
  porcentaje_material: formData?.materialsPercentage ? parseFloat(formData?.materialsPercentage) : 40,
  porcentaje_mano_obra: formData?.laborPercentage ? parseFloat(formData?.laborPercentage) : 35,
  porcentaje_equipamiento: formData?.equipmentPercentage ? parseFloat(formData?.equipmentPercentage) : 15,
  porcentaje_contingencia: formData?.contingencyPercentage ? parseFloat(formData?.contingencyPercentage) : 10,
  porcentaje_anticipo: formData?.anticipoPercentage !== undefined && formData?.anticipoPercentage !== '' ? parseFloat(formData?.anticipoPercentage) : 0,
  moneda: formData?.currency || 'MXN',
  notas_presupuesto: formData?.budgetNotes || null,
  client_type: formData?.clientType || 'new',
  cliente_id: formData?.existingClientId || null,
  company_name: formData?.companyName || null,
  rfc: formData?.rfc || null,
  contact_name: formData?.contactName || null,
  contact_email: formData?.contactEmail || null,
  contact_phone: formData?.contactPhone || null,
  client_address: formData?.address || null,
  architect: formData?.architect || null,
  engineer: formData?.engineer || null,
  team_notes: formData?.teamNotes || null,
  notification_preferences: formData?.notificationPreferences || [],
});

// Map borrador row back to camelCase formData
export const mapBorradorToFormData = (borrador) => ({
  projectName: borrador?.nombre_proyecto || '',
  projectType: borrador?.cat_tipo_proyecto_id || '',
  projectSector: borrador?.cat_giro_proyecto_id || '',
  contractNumber: borrador?.contrato || '',
  projectAddress: borrador?.direccion || '',
  direccion: borrador?.direccion || '',
  city: borrador?.ciudad || '',
  state: borrador?.estado || '',
  latitude: borrador?.latitud?.toString() || '',
  longitude: borrador?.longitud?.toString() || '',
  postalCode: borrador?.codigo_postal || '',
  areaTerreno: borrador?.area_terreno_m2?.toString() || '',
  areaConstruccion: borrador?.area_construccion_m2?.toString() || '',
  responsiblePerson: borrador?.usuario_id || '',
  estimatedStartDate: borrador?.fecha_inicio || '',
  estimatedEndDate: borrador?.fecha_fin_estimado || '',
  scopeDescription: borrador?.descripcion || '',
  initialStage: borrador?.etapa_inicial || '',
  levels: borrador?.niveles?.toString() || '',
  estadoAvance: borrador?.estado_avance || 'En Progreso',
  estimatedBudget: borrador?.presupuesto_estimado?.toString() || '',
  materialsPercentage: borrador?.porcentaje_material?.toString() || '40',
  laborPercentage: borrador?.porcentaje_mano_obra?.toString() || '35',
  equipmentPercentage: borrador?.porcentaje_equipamiento?.toString() || '15',
  contingencyPercentage: borrador?.porcentaje_contingencia?.toString() || '10',
  anticipoPercentage: borrador?.porcentaje_anticipo !== null && borrador?.porcentaje_anticipo !== undefined ? parseFloat(borrador?.porcentaje_anticipo) : 0,
  currency: borrador?.moneda || 'MXN',
  budgetNotes: borrador?.notas_presupuesto || '',
  clientType: borrador?.client_type || 'new',
  existingClientId: borrador?.cliente_id || '',
  companyName: borrador?.company_name || '',
  rfc: borrador?.rfc || '',
  contactName: borrador?.contact_name || '',
  contactEmail: borrador?.contact_email || '',
  contactPhone: borrador?.contact_phone || '',
  address: borrador?.client_address || '',
  architect: borrador?.architect || '',
  engineer: borrador?.engineer || '',
  teamNotes: borrador?.team_notes || '',
  notificationPreferences: borrador?.notification_preferences || ['creation', 'stage-change'],
});

export const draftProjectService = {
  // Get all drafts (not completed)
  async getAllDrafts() {
    try {
      const { data, error } = await supabase
        ?.from('proyectos_borradores')
        ?.select(`
          *,
          creado_por_usuario:usuarios!proyectos_borradores_creado_por_fkey(id, nombre),
          ultimo_usuario_info:usuarios!proyectos_borradores_ultimo_usuario_fkey(id, nombre),
          tipo_proyecto:cat_tipo_proyecto(id, nombre_tipo),
          cliente:clients(id, company_name)
        `)
        ?.eq('completado', false)
        ?.order('updated_at', { ascending: false });
      if (error) {
        handleJwtError(error);
        logServiceError('draftProjectService.getAllDrafts', error);
        throw error;
      }
      return { data: data || [], error: null };
    } catch (error) {
      console.error('Error fetching drafts:', error);
      return { data: [], error };
    }
  },

  // Get draft by ID
  async getDraftById(draftId) {
    try {
      const { data, error } = await supabase
        ?.from('proyectos_borradores')
        ?.select('*')
        ?.eq('id', draftId)
        ?.single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching draft:', error);
      return { data: null, error };
    }
  },

  // Create a new draft
  async createDraft(formData, authUser, pasoActual = 0) {
    try {
      const usuarioId = await resolveUsuarioId(authUser);
      const borradorData = {
        ...mapFormDataToBorrador(formData),
        creado_por: usuarioId,
        ultimo_usuario: usuarioId,
        paso_actual: pasoActual,
        completado: false,
      };

      const { data, error } = await supabase
        ?.from('proyectos_borradores')
        ?.insert(borradorData)
        ?.select()
        ?.single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error creating draft:', error);
      return { data: null, error };
    }
  },

  // Update existing draft
  async updateDraft(draftId, formData, authUser, pasoActual) {
    try {
      const usuarioId = await resolveUsuarioId(authUser);
      const updateData = {
        ...mapFormDataToBorrador(formData),
        ultimo_usuario: usuarioId,
        paso_actual: pasoActual,
      };

      const { data, error } = await supabase
        ?.from('proyectos_borradores')
        ?.update(updateData)
        ?.eq('id', draftId)
        ?.select()
        ?.single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error updating draft:', error);
      return { data: null, error };
    }
  },

  // Delete a draft
  async deleteDraft(draftId) {
    try {
      const { error } = await supabase
        ?.from('proyectos_borradores')
        ?.delete()
        ?.eq('id', draftId);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error deleting draft:', error);
      return { error };
    }
  },

  // Mark draft as completed (called after project is created)
  async markDraftCompleted(draftId) {
    try {
      const { error } = await supabase
        ?.from('proyectos_borradores')
        ?.update({ completado: true })
        ?.eq('id', draftId);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error marking draft completed:', error);
      return { error };
    }
  },
};
