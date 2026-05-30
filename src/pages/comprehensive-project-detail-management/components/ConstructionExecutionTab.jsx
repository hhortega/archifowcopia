import React, { useState, useEffect, useRef } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Modal from '../../../components/ui/Modal';
import { bitacoraService } from '../../../services/bitacoraService';
import { useAuth } from '../../../contexts/AuthContext';

const ConstructionExecutionTab = ({ projectProgress, projectId, onRefetch }) => {
  const { user } = useAuth();
  const [progressPercentage, setProgressPercentage] = useState(projectProgress ?? 0);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isPersonnelModalOpen, setIsPersonnelModalOpen] = useState(false);
  const [isPhotoViewerOpen, setIsPhotoViewerOpen] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  const [newLog, setNewLog] = useState({
    activity: '',
    description: '',
    photos: []
  });
  const [photoFiles, setPhotoFiles] = useState([]);
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState([]);
  const [isSubmittingLog, setIsSubmittingLog] = useState(false);
  const [logError, setLogError] = useState(null);
  const fileInputRef = useRef(null);

  const [newPersonnel, setNewPersonnel] = useState({
    name: '',
    role: ''
  });

  // Bitacora entries from DB
  const [bitacoraEntries, setBitacoraEntries] = useState([]);
  const [isLoadingBitacora, setIsLoadingBitacora] = useState(false);

  const [personnelAssignments, setPersonnelAssignments] = useState([
    {
      id: 1,
      name: 'Juan Pérez',
      role: 'Oficial Albañil',
      assignedDate: new Date('2026-02-10'),
      status: 'Activo'
    },
    {
      id: 2,
      name: 'Carlos Ramírez',
      role: 'Ayudante General',
      assignedDate: new Date('2026-02-10'),
      status: 'Activo'
    },
    {
      id: 3,
      name: 'Miguel Sánchez',
      role: 'Fierrero',
      assignedDate: new Date('2026-02-12'),
      status: 'Activo'
    },
    {
      id: 4,
      name: 'Roberto López',
      role: 'Carpintero',
      assignedDate: new Date('2026-02-12'),
      status: 'Activo'
    }
  ]);

  useEffect(() => {
    if (projectProgress !== undefined && projectProgress !== null) {
      setProgressPercentage(projectProgress);
    }
  }, [projectProgress]);

  useEffect(() => {
    if (projectId) {
      fetchBitacora();
    }
  }, [projectId]);

  const fetchBitacora = async () => {
    setIsLoadingBitacora(true);
    try {
      const entries = await bitacoraService?.getByProjectId(projectId);
      setBitacoraEntries(entries || []);
    } catch (err) {
      console.error('Error fetching bitacora:', err);
    } finally {
      setIsLoadingBitacora(false);
    }
  };

  const formatDate = (date) => {
    return new Date(date)?.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDateShort = (date) => {
    return new Date(date)?.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const handleNewEntry = () => {
    setNewLog({ activity: '', description: '', photos: [] });
    setPhotoFiles([]);
    setPhotoPreviewUrls([]);
    setLogError(null);
    setIsLogModalOpen(true);
  };

  const handlePhotoSelect = (e) => {
    const files = Array.from(e?.target?.files || []);
    if (!files?.length) return;

    const newFiles = [...photoFiles, ...files];
    setPhotoFiles(newFiles);

    const newPreviews = files?.map(file => URL.createObjectURL(file));
    setPhotoPreviewUrls(prev => [...prev, ...newPreviews]);
  };

  const handleRemovePhoto = (index) => {
    const updatedFiles = photoFiles?.filter((_, i) => i !== index);
    const updatedPreviews = photoPreviewUrls?.filter((_, i) => i !== index);
    URL.revokeObjectURL(photoPreviewUrls?.[index]);
    setPhotoFiles(updatedFiles);
    setPhotoPreviewUrls(updatedPreviews);
  };

  const handleLogSubmit = async (e) => {
    e?.preventDefault();
    if (!newLog?.activity?.trim()) {
      setLogError('El nombre de actividad es requerido.');
      return;
    }
    if (!projectId) {
      setLogError('No se encontró el ID del proyecto.');
      return;
    }

    setIsSubmittingLog(true);
    setLogError(null);

    try {
      let fotosUrls = [];
      if (photoFiles?.length > 0) {
        fotosUrls = await bitacoraService?.uploadPhotos(photoFiles, projectId);
      }

      const { data, error } = await bitacoraService?.createEntry({
        proyectoId: projectId,
        nombreActividad: newLog?.activity?.trim(),
        descripcion: newLog?.description?.trim() || null,
        fotosUrls,
        usuarioId: user?.id || null
      });

      if (error) {
        setLogError(`Error al guardar: ${error}`);
        return;
      }

      await fetchBitacora();
      setIsLogModalOpen(false);
      setNewLog({ activity: '', description: '', photos: [] });
      setPhotoFiles([]);
      setPhotoPreviewUrls([]);
    } catch (err) {
      setLogError('Error inesperado al guardar la entrada.');
    } finally {
      setIsSubmittingLog(false);
    }
  };

  const handleViewPhotos = (photos, startIndex = 0) => {
    setSelectedPhotos(photos);
    setSelectedPhotoIndex(startIndex);
    setIsPhotoViewerOpen(true);
  };

  const handleAssignPersonnel = () => {
    setIsPersonnelModalOpen(true);
  };

  const handlePersonnelSubmit = (e) => {
    e?.preventDefault();
    const person = {
      id: personnelAssignments?.length + 1,
      name: newPersonnel?.name,
      role: newPersonnel?.role,
      assignedDate: new Date(),
      status: 'Activo'
    };
    setPersonnelAssignments([...personnelAssignments, person]);
    setIsPersonnelModalOpen(false);
    setNewPersonnel({ name: '', role: '' });
  };

  const handleRemovePersonnel = (personId) => {
    if (window.confirm('¿Está seguro de que desea remover a este trabajador del proyecto?')) {
      setPersonnelAssignments(personnelAssignments?.filter(p => p?.id !== personId));
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress Section */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground mb-4">
          Progreso de Construcción
        </h3>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Progreso General</span>
            <span className="text-lg font-heading font-semibold text-foreground data-text">
              {progressPercentage}%
            </span>
          </div>
          <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-250"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Calculado automáticamente a partir del catálogo de conceptos (promedio ponderado por importe).
          </p>
        </div>
      </div>

      {/* Bitacora de Obra Section */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Bitácora de Obra
          </h3>
          <Button variant="default" iconName="Plus" iconPosition="left" onClick={handleNewEntry}>
            Nueva Entrada
          </Button>
        </div>

        {/* Table */}
        {isLoadingBitacora ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex items-center gap-3 text-muted-foreground">
              <Icon name="Loader" size={20} className="animate-spin" />
              <span className="text-sm">Cargando bitácora...</span>
            </div>
          </div>
        ) : bitacoraEntries?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Icon name="BookOpen" size={40} className="text-muted-foreground mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">Sin entradas en la bitácora</p>
            <p className="text-xs text-muted-foreground">Agrega la primera entrada con el botón "Nueva Entrada"</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Fecha</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Actividad</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden md:table-cell">Descripción</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden lg:table-cell">Registrado por</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Fotos</th>
                </tr>
              </thead>
              <tbody>
                {bitacoraEntries?.map((entry) => (
                  <tr key={entry?.id} className="border-b border-border hover:bg-background transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Icon name="Calendar" size={14} className="text-muted-foreground flex-shrink-0" />
                        <span className="text-xs text-muted-foreground caption whitespace-nowrap">
                          {formatDate(entry?.fecha)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Icon name="Clipboard" size={16} className="text-primary flex-shrink-0" />
                        <span className="text-sm font-medium text-foreground">{entry?.nombreActividad}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      <p className="text-sm text-muted-foreground max-w-xs truncate">
                        {entry?.descripcion || <span className="italic text-xs">Sin descripción</span>}
                      </p>
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell">
                      <div className="flex items-center gap-2">
                        <Icon name="User" size={14} className="text-muted-foreground flex-shrink-0" />
                        <span className="text-sm text-muted-foreground">
                          {entry?.usuarios?.nombre || 'Sin asignar'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {entry?.fotosUrls?.length > 0 ? (
                        <button
                          onClick={() => handleViewPhotos(entry?.fotosUrls)}
                          className="flex items-center gap-1 mx-auto px-2 py-1 rounded-md bg-primary/10 hover:bg-primary/20 transition-colors"
                        >
                          <Icon name="Image" size={14} className="text-primary" />
                          <span className="text-xs font-medium text-primary">{entry?.fotosUrls?.length}</span>
                        </button>
                      ) : (
                        <div className="flex justify-center">
                          <span className="text-xs text-muted-foreground">—</span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Personnel Section */}
      <div className="bg-card rounded-lg border border-border p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Personal Asignado
          </h3>
          <Button variant="outline" iconName="UserPlus" iconPosition="left" onClick={handleAssignPersonnel}>
            Asignar Personal
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Nombre</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden md:table-cell">Puesto</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden lg:table-cell">Fecha de Asignación</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Estado</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {personnelAssignments?.map((person) => (
                <tr key={person?.id} className="border-b border-border hover:bg-background transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Icon name="User" size={18} className="text-primary flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm text-foreground font-medium">{person?.name}</p>
                        <p className="text-xs text-muted-foreground md:hidden">{person?.role}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground hidden md:table-cell">{person?.role}</td>
                  <td className="py-3 px-4 text-sm text-muted-foreground caption hidden lg:table-cell">
                    {formatDateShort(person?.assignedDate)}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-success text-success-foreground">
                      {person?.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        className="p-1 hover:bg-muted rounded transition-colors"
                        title="Remover"
                        onClick={() => handleRemovePersonnel(person?.id)}
                      >
                        <Icon name="UserMinus" size={18} className="text-error" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Nueva Entrada Modal */}
      <Modal
        isOpen={isLogModalOpen}
        onClose={() => {
          setIsLogModalOpen(false);
          photoPreviewUrls?.forEach(url => URL.revokeObjectURL(url));
          setPhotoFiles([]);
          setPhotoPreviewUrls([]);
          setLogError(null);
        }}
        title="Nueva Entrada de Bitácora"
        onSubmit={handleLogSubmit}
        submitLabel={isSubmittingLog ? 'Guardando...' : 'Guardar Entrada'}
      >
        <div className="space-y-4">
          {logError && (
            <div className="px-4 py-3 rounded-lg text-sm font-medium bg-red-50 text-red-700 border border-red-200">
              {logError}
            </div>
          )}

          <Input
            label="Nombre de Actividad *"
            type="text"
            placeholder="Ej: Colado de losa nivel 2"
            value={newLog?.activity}
            onChange={(e) => setNewLog({ ...newLog, activity: e?.target?.value })}
            required
          />

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Descripción
            </label>
            <textarea
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm"
              rows="4"
              placeholder="Describe las actividades realizadas, materiales usados, observaciones..."
              value={newLog?.description}
              onChange={(e) => setNewLog({ ...newLog, description: e?.target?.value })}
            />
          </div>

          {/* Photo Upload */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Evidencia Fotográfica
            </label>
            <div
              className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileInputRef?.current?.click()}
            >
              <Icon name="Upload" size={24} className="text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Haz clic para seleccionar fotos</p>
              <p className="text-xs text-muted-foreground mt-1">JPG, PNG, WEBP — Múltiples archivos permitidos</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={handlePhotoSelect}
            />

            {/* Photo Previews */}
            {photoPreviewUrls?.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-3">
                {photoPreviewUrls?.map((url, index) => (
                  <div key={index} className="relative aspect-square rounded-lg overflow-hidden group">
                    <img
                      src={url}
                      alt={`Foto ${index + 1} seleccionada para la bitácora de obra`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => { e?.stopPropagation(); handleRemovePhoto(index); }}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Icon name="X" size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Personnel Modal */}
      <Modal
        isOpen={isPersonnelModalOpen}
        onClose={() => setIsPersonnelModalOpen(false)}
        title="Asignar Personal"
        onSubmit={handlePersonnelSubmit}
        submitLabel="Asignar"
      >
        <div className="space-y-4">
          <Input
            label="Nombre Completo"
            type="text"
            value={newPersonnel?.name}
            onChange={(e) => setNewPersonnel({ ...newPersonnel, name: e?.target?.value })}
            required
          />
          <Input
            label="Puesto/Rol"
            type="text"
            value={newPersonnel?.role}
            onChange={(e) => setNewPersonnel({ ...newPersonnel, role: e?.target?.value })}
            placeholder="Ej: Oficial Albañil, Ayudante General"
            required
          />
        </div>
      </Modal>

      {/* Photo Viewer Modal */}
      {isPhotoViewerOpen && (
        <Modal
          isOpen={isPhotoViewerOpen}
          onClose={() => setIsPhotoViewerOpen(false)}
          title="Evidencia Fotográfica"
        >
          <div className="relative w-full">
            <img
              src={selectedPhotos?.[selectedPhotoIndex]}
              alt={`Evidencia fotográfica de obra ${selectedPhotoIndex + 1} de ${selectedPhotos?.length}`}
              className="w-full max-h-[70vh] object-contain rounded-lg"
            />

            {selectedPhotos?.length > 1 && (
              <div className="flex items-center justify-center gap-4 mt-4">
                <button
                  type="button"
                  onClick={() => setSelectedPhotoIndex(prev => (prev - 1 + selectedPhotos?.length) % selectedPhotos?.length)}
                  className="p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white transition-colors"
                >
                  <Icon name="ChevronLeft" size={20} />
                </button>
                <span className="text-white text-sm">{selectedPhotoIndex + 1} / {selectedPhotos?.length}</span>
                <button
                  type="button"
                  onClick={() => setSelectedPhotoIndex(prev => (prev + 1) % selectedPhotos?.length)}
                  className="p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white transition-colors"
                >
                  <Icon name="ChevronRight" size={20} />
                </button>
              </div>
            )}

            {selectedPhotos?.length > 1 && (
              <div className="flex gap-2 mt-3 justify-center overflow-x-auto">
                {selectedPhotos?.map((photo, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedPhotoIndex(idx)}
                    className={`flex-shrink-0 w-14 h-14 rounded-md overflow-hidden border-2 transition-colors ${
                      idx === selectedPhotoIndex ? 'border-white' : 'border-transparent opacity-60 hover:opacity-80'
                    }`}
                  >
                    <img
                      src={photo}
                      alt={`Miniatura de evidencia fotográfica ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ConstructionExecutionTab;