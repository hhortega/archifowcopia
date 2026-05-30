import React, { useState, useEffect, useContext } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import { documentService } from '../../../services/documentService';
import { notasTecnicasService } from '../../../services/notasTecnicasService';
import { proveedorService } from '../../../services/proveedorService';
import { AuthContext } from '../../../contexts/AuthContext';

const CATEGORIA_ARQUITECTONICOS = 'Planos Ejecutivos Arquitectónicos';
const CATEGORIA_INGENIERIA = 'Planos Ejecutivos Ingeniería';

const PRIORIDADES = ['Baja', 'Media', 'Alta'];

const PRIORIDAD_COLORS = {
  Alta: 'bg-red-100 text-red-700',
  Media: 'bg-yellow-100 text-yellow-700',
  Baja: 'bg-green-100 text-green-700',
};

const PlanosSection = ({ title, projectId, categoria, user, onPlanosUpdate = () => {} }) => {
  const [documentStatus, setDocumentStatus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isVersionModalOpen, setIsVersionModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [documentVersions, setDocumentVersions] = useState([]);

  useEffect(() => {
    if (projectId) {
      loadDocumentStatus();
    }
  }, [projectId, categoria]);

  const loadDocumentStatus = async () => {
    try {
      setLoading(true);
      const { data, error } = await documentService?.getDocumentStatusByCategoria(projectId, categoria);
      if (error) {
        console.error('Error loading document status:', error);
        setDocumentStatus([]);
        onPlanosUpdate?.(categoria, 0, 0);
      } else {
        const docs = data || [];
        setDocumentStatus(docs);
        const total = docs?.length;
        const uploaded = docs?.filter(d => d?.uploaded)?.length;
        onPlanosUpdate?.(categoria, total, uploaded);
      }
    } catch (error) {
      console.error('Error in loadDocumentStatus:', error);
      setDocumentStatus([]);
      onPlanosUpdate?.(categoria, 0, 0);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = async (e, catDocumentoId) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    if (file?.size > 52428800) {
      alert('El archivo excede el tamaño máximo de 50MB');
      return;
    }
    try {
      setUploading(true);
      const { data, error } = await documentService?.uploadDocument(
        file,
        projectId,
        catDocumentoId,
        user?.id
      );
      if (error) {
        console.error('Error uploading document:', error);
        alert('Error al subir el archivo');
      } else {
        alert('Archivo subido exitosamente');
        await loadDocumentStatus();
      }
    } catch (error) {
      console.error('Error in handleFileSelect:', error);
      alert('Error al subir el archivo');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleViewDocument = async (doc) => {
    if (!doc?.latestDocument) {
      alert('No hay documento disponible para ver');
      return;
    }
    try {
      const { data: url, error } = await documentService?.getDocumentUrl(doc?.latestDocument?.rutaArchivo);
      if (error) {
        alert('Error al obtener el documento');
      } else {
        window.open(url, '_blank');
      }
    } catch (error) {
      console.error('Error in handleViewDocument:', error);
      alert('Error al abrir el documento');
    }
  };

  const handleShowVersions = async (doc) => {
    if (!doc?.uploaded) {
      alert('No hay versiones disponibles');
      return;
    }
    try {
      const { data, error } = await documentService?.getDocumentVersions(projectId, doc?.id);
      if (error) {
        alert('Error al obtener las versiones');
      } else {
        setDocumentVersions(data || []);
        setSelectedDocument(doc);
        setIsVersionModalOpen(true);
      }
    } catch (error) {
      console.error('Error in handleShowVersions:', error);
      alert('Error al obtener las versiones');
    }
  };

  const handleDownloadVersion = async (version) => {
    try {
      const { data: url, error } = await documentService?.getDocumentUrl(version?.rutaArchivo);
      if (error) {
        alert('Error al descargar el archivo');
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = version?.nombreArchivo;
        document.body?.appendChild(link);
        link?.click();
        document.body?.removeChild(link);
      }
    } catch (error) {
      console.error('Error in handleDownloadVersion:', error);
      alert('Error al descargar el archivo');
    }
  };

  const handleShowDeleteModal = (doc) => {
    if (!doc?.uploaded) {
      alert('No hay archivos para eliminar');
      return;
    }
    setSelectedDocument(doc);
    setDocumentVersions(doc?.allVersions || []);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteVersion = async (versionId) => {
    if (!window.confirm('¿Está seguro de que desea eliminar esta versión?')) return;
    try {
      const { error } = await documentService?.deleteDocument(versionId);
      if (error) {
        alert('Error al eliminar el documento');
      } else {
        alert('Documento eliminado exitosamente');
        await loadDocumentStatus();
        if (selectedDocument) {
          const { data } = await documentService?.getDocumentVersions(projectId, selectedDocument?.id);
          setDocumentVersions(data || []);
          if (!data || data?.length === 0) {
            setIsDeleteModalOpen(false);
          }
        }
      }
    } catch (error) {
      console.error('Error in handleDeleteVersion:', error);
      alert('Error al eliminar el documento');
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

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    return `${(bytes / (1024 * 1024))?.toFixed(1)} MB`;
  };

  return (
    <div className="bg-card rounded-lg border border-border p-4 md:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
          {title}
        </h3>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Cargando planos...</p>
        </div>
      ) : documentStatus?.length === 0 ? (
        <div className="text-center py-8">
          <Icon name="FileX" size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No hay planos configurados para esta sección</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Plano</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden md:table-cell">Estado</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden lg:table-cell">Última Versión</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {documentStatus?.map((doc) => (
                <tr key={doc?.id} className="border-b border-border hover:bg-muted hover:bg-opacity-50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Icon
                        name={doc?.uploaded ? 'FileCheck' : 'FileText'}
                        size={18}
                        className={doc?.uploaded ? 'text-success' : 'text-muted-foreground'}
                      />
                      <span className="text-sm text-foreground font-medium">{doc?.nombre}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                      doc?.uploaded
                        ? 'bg-success text-success-foreground'
                        : 'bg-warning text-warning-foreground'
                    }`}>
                      {doc?.uploaded ? 'Subido' : 'Pendiente'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground hidden lg:table-cell">
                    {doc?.latestDocument ? (
                      <div className="flex flex-col gap-1">
                        <span className="text-xs">v{doc?.latestDocument?.version}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(doc?.latestDocument?.fechaSubida)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <label htmlFor={`upload-${doc?.id}`} className="cursor-pointer">
                        <Button
                          variant="ghost"
                          size="sm"
                          iconName="Upload"
                          title={doc?.uploaded ? 'Subir nueva versión' : 'Subir archivo'}
                          disabled={uploading}
                          asChild
                        >
                          <span>{uploading ? '...' : ''}</span>
                        </Button>
                        <input
                          id={`upload-${doc?.id}`}
                          type="file"
                          className="hidden"
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.dwg,.DWG"
                          onChange={(e) => handleFileSelect(e, doc?.id)}
                          disabled={uploading}
                        />
                      </label>
                      <Button
                        variant="ghost"
                        size="sm"
                        iconName="Eye"
                        title="Ver última versión"
                        onClick={() => handleViewDocument(doc)}
                        disabled={!doc?.uploaded}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        iconName="Download"
                        title="Descargar versiones"
                        onClick={() => handleShowVersions(doc)}
                        disabled={!doc?.uploaded}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        iconName="Trash2"
                        title="Eliminar archivos"
                        onClick={() => handleShowDeleteModal(doc)}
                        disabled={!doc?.uploaded}
                        className="text-error hover:text-white"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Version Download Modal */}
      <Modal
        isOpen={isVersionModalOpen}
        onClose={() => {
          setIsVersionModalOpen(false);
          setSelectedDocument(null);
          setDocumentVersions([]);
        }}
        title={`Versiones de ${selectedDocument?.nombre || 'Documento'}`}
        onSubmit={(e) => {
          e?.preventDefault();
          setIsVersionModalOpen(false);
        }}
        submitLabel="Cerrar"
      >
        <div className="space-y-3">
          {documentVersions?.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No hay versiones disponibles</p>
          ) : (
            documentVersions?.map((version) => (
              <div key={version?.id} className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
                <div className="flex items-center gap-3">
                  <Icon name="FileText" size={18} className="text-primary" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{version?.nombreArchivo}</p>
                    <p className="text-xs text-muted-foreground">
                      Versión {version?.version} - {formatDate(version?.fechaSubida)}
                    </p>
                    {version?.usuario && (
                      <p className="text-xs text-muted-foreground">Subido por: {version?.usuario?.nombre}</p>
                    )}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  iconName="Download"
                  onClick={() => handleDownloadVersion(version)}
                />
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setSelectedDocument(null);
          setDocumentVersions([]);
        }}
        title={`Eliminar archivos de ${selectedDocument?.nombre || 'Documento'}`}
        onSubmit={(e) => {
          e?.preventDefault();
          setIsDeleteModalOpen(false);
        }}
        submitLabel="Cerrar"
      >
        <div className="space-y-3">
          {documentVersions?.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No hay archivos para eliminar</p>
          ) : (
            documentVersions?.map((version) => (
              <div key={version?.id} className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
                <div className="flex items-center gap-3">
                  <Icon name="FileText" size={18} className="text-primary" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{version?.nombreArchivo}</p>
                    <p className="text-xs text-muted-foreground">
                      Versión {version?.version} - {formatDate(version?.fechaSubida)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  iconName="Trash2"
                  onClick={() => handleDeleteVersion(version?.id)}
                  className="text-error hover:text-error"
                />
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
};

// ─── Notas Técnicas Section ───────────────────────────────────────────────────

const EMPTY_FORM = { titulo: '', contenido: '', categoria: '', prioridad: 'Media' };

const NotasTecnicasSection = ({ projectId, user }) => {
  const [notas, setNotas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNota, setEditingNota] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [filterCategoria, setFilterCategoria] = useState('');
  const [filterPrioridad, setFilterPrioridad] = useState('');
  const [categorias, setCategorias] = useState([]);

  useEffect(() => {
    if (projectId) {
      loadNotas();
    }
  }, [projectId, filterCategoria, filterPrioridad]);

  const loadNotas = async () => {
    try {
      setLoading(true);
      const filters = {};
      if (filterCategoria) filters.categoria = filterCategoria;
      if (filterPrioridad) filters.prioridad = filterPrioridad;
      const { data, error } = await notasTecnicasService?.getNotasByProject(projectId, filters);
      if (error) {
        console.error('Error loading notas:', error);
        setNotas([]);
      } else {
        setNotas(data || []);
        // Build unique categorias list from loaded data
        const uniqueCats = [...new Set((data || []).map(n => n?.categoria).filter(Boolean))];
        setCategorias(uniqueCats);
      }
    } catch (err) {
      console.error('Error in loadNotas:', err);
      setNotas([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingNota(null);
    setForm(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (nota) => {
    setEditingNota(nota);
    setForm({
      titulo: nota?.titulo || '',
      contenido: nota?.contenido || '',
      categoria: nota?.categoria || '',
      prioridad: nota?.prioridad || 'Media',
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingNota(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!form?.titulo?.trim() || !form?.contenido?.trim()) {
      alert('El título y el contenido son obligatorios');
      return;
    }
    try {
      setSaving(true);
      if (editingNota) {
        const { error } = await notasTecnicasService?.updateNota(editingNota?.id, form);
        if (error) {
          alert('Error al actualizar la nota: ' + error?.message);
          return;
        }
      } else {
        const { error } = await notasTecnicasService?.createNota({
          ...form,
          proyectoId: projectId,
          usuarioId: user?.id,
        });
        if (error) {
          alert('Error al crear la nota: ' + error?.message);
          return;
        }
      }
      handleCloseModal();
      await loadNotas();
    } catch (err) {
      console.error('Error saving nota:', err);
      alert('Error al guardar la nota');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (notaId) => {
    if (!window.confirm('¿Está seguro de que desea eliminar esta nota técnica?')) return;
    try {
      const { error } = await notasTecnicasService?.deleteNota(notaId);
      if (error) {
        alert('Error al eliminar la nota: ' + error?.message);
        return;
      }
      await loadNotas();
    } catch (err) {
      console.error('Error deleting nota:', err);
      alert('Error al eliminar la nota');
    }
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date)?.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="bg-card rounded-lg border border-border p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
          Notas Técnicas
        </h3>
        <Button variant="default" iconName="Plus" iconPosition="left" onClick={handleOpenCreate}>
          Nueva Nota
        </Button>
      </div>
      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <select
          className="px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          value={filterCategoria}
          onChange={(e) => setFilterCategoria(e?.target?.value)}
        >
          <option value="">Todas las categorías</option>
          {categorias?.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <select
          className="px-3 py-2 bg-background border border-input rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          value={filterPrioridad}
          onChange={(e) => setFilterPrioridad(e?.target?.value)}
        >
          <option value="">Todas las prioridades</option>
          {PRIORIDADES?.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        {(filterCategoria || filterPrioridad) && (
          <Button
            variant="ghost"
            size="sm"
            iconName="X"
            onClick={() => { setFilterCategoria(''); setFilterPrioridad(''); }}
          >
            Limpiar filtros
          </Button>
        )}
      </div>
      {/* Table */}
      {loading ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Cargando notas técnicas...</p>
        </div>
      ) : notas?.length === 0 ? (
        <div className="text-center py-10">
          <Icon name="FileText" size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No hay notas técnicas registradas</p>
          <p className="text-sm text-muted-foreground mt-1">Haz clic en "Nueva Nota" para agregar una</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Título</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden md:table-cell">Categoría</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden sm:table-cell">Prioridad</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden lg:table-cell">Fecha</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden lg:table-cell">Usuario</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {notas?.map((nota) => (
                <tr key={nota?.id} className="border-b border-border hover:bg-muted hover:bg-opacity-50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-start gap-2">
                      <Icon name="FileText" size={16} className="text-primary mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{nota?.titulo}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{nota?.contenido}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground">
                      {nota?.categoria || '-'}
                    </span>
                  </td>
                  <td className="py-3 px-4 hidden sm:table-cell">
                    <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                      PRIORIDAD_COLORS?.[nota?.prioridad] || 'bg-secondary text-secondary-foreground'
                    }`}>
                      {nota?.prioridad || '-'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground hidden lg:table-cell">
                    {formatDate(nota?.fecha)}
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground hidden lg:table-cell">
                    {nota?.usuario?.nombre || '-'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        iconName="Pencil"
                        title="Editar nota"
                        onClick={() => handleOpenEdit(nota)}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        iconName="Trash2"
                        title="Eliminar nota"
                        onClick={() => handleDelete(nota?.id)}
                        className="text-error hover:text-error"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingNota ? 'Editar Nota Técnica' : 'Nueva Nota Técnica'}
        onSubmit={handleSubmit}
        submitLabel={saving ? 'Guardando...' : editingNota ? 'Guardar cambios' : 'Crear nota'}
      >
        <div className="space-y-4">
          <Input
            label="Título *"
            type="text"
            value={form?.titulo}
            onChange={(e) => setForm({ ...form, titulo: e?.target?.value })}
            placeholder="Ej: Modificación en especificación de acero"
            required
          />
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Contenido *</label>
            <textarea
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              rows={4}
              value={form?.contenido}
              onChange={(e) => setForm({ ...form, contenido: e?.target?.value })}
              placeholder="Descripción detallada de la nota técnica..."
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Categoría</label>
            <input
              type="text"
              list="categorias-list"
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              value={form?.categoria}
              onChange={(e) => setForm({ ...form, categoria: e?.target?.value })}
              placeholder="Ej: Estructural, Arquitectónico, Instalaciones"
            />
            <datalist id="categorias-list">
              {categorias?.map((cat) => (
                <option key={cat} value={cat} />
              ))}
              <option value="Estructural" />
              <option value="Arquitectónico" />
              <option value="Instalaciones" />
              <option value="Hidráulico" />
              <option value="Eléctrico" />
              <option value="Acabados" />
            </datalist>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Prioridad</label>
            <select
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              value={form?.prioridad}
              onChange={(e) => setForm({ ...form, prioridad: e?.target?.value })}
            >
              {PRIORIDADES?.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// ─── Proveedores Section ──────────────────────────────────────────────────────

const EMPTY_PROVEEDOR_FORM = {
  nombre: '',
  rfc: '',
  contacto: '',
  telefono: '',
  email: '',
  especialidad: '',
  notas: '',
};

const ProveedoresSection = ({ projectId }) => {
  const [proveedores, setProveedores] = useState([]);
  const [catProveedores, setCatProveedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mode, setMode] = useState('catalogo'); // 'catalogo' | 'nuevo'
  const [selectedCatId, setSelectedCatId] = useState('');
  const [form, setForm] = useState(EMPTY_PROVEEDOR_FORM);

  useEffect(() => {
    if (projectId) {
      loadProveedores();
      loadCatalog();
    }
  }, [projectId]);

  const loadProveedores = async () => {
    try {
      setLoading(true);
      const { data, error } = await proveedorService?.getProveedoresByProject(projectId);
      if (error) {
        console.error('Error loading proveedores:', error);
        setProveedores([]);
      } else {
        setProveedores(data || []);
      }
    } catch (err) {
      console.error('Error in loadProveedores:', err);
      setProveedores([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCatalog = async () => {
    try {
      const { data } = await proveedorService?.getCatProveedores();
      setCatProveedores(data || []);
    } catch (err) {
      console.error('Error loading catalog:', err);
    }
  };

  const handleOpenModal = () => {
    setMode('catalogo');
    setSelectedCatId('');
    setForm(EMPTY_PROVEEDOR_FORM);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCatId('');
    setForm(EMPTY_PROVEEDOR_FORM);
  };

  const handleCatSelect = (id) => {
    setSelectedCatId(id);
    if (id) {
      const found = catProveedores?.find(p => p?.id === id);
      if (found) {
        setForm({
          nombre: found?.nombre || '',
          rfc: found?.rfc || '',
          contacto: found?.contacto || '',
          telefono: found?.telefono || '',
          email: found?.email || '',
          especialidad: found?.especialidad || '',
          notas: '',
        });
      }
    } else {
      setForm(EMPTY_PROVEEDOR_FORM);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!form?.nombre?.trim()) {
      alert('El nombre del proveedor es obligatorio');
      return;
    }
    try {
      setSaving(true);
      let proveedorId = null;

      if (mode === 'nuevo') {
        // Create in catalog first
        const { data: newCat, error: catError } = await proveedorService?.createCatProveedor(form);
        if (catError) {
          alert('Error al crear el proveedor en catálogo: ' + catError?.message);
          return;
        }
        proveedorId = newCat?.id;
        await loadCatalog();
      } else {
        proveedorId = selectedCatId || null;
      }

      const { error } = await proveedorService?.addProveedorToProject(projectId, {
        ...form,
        proveedorId,
      });
      if (error) {
        alert('Error al agregar el proveedor al proyecto: ' + error?.message);
        return;
      }
      handleCloseModal();
      await loadProveedores();
    } catch (err) {
      console.error('Error saving proveedor:', err);
      alert('Error al guardar el proveedor');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id) => {
    if (!window.confirm('¿Está seguro de que desea quitar este proveedor del proyecto?')) return;
    try {
      const { error } = await proveedorService?.removeProveedorFromProject(id);
      if (error) {
        alert('Error al eliminar el proveedor: ' + error?.message);
        return;
      }
      await loadProveedores();
    } catch (err) {
      console.error('Error removing proveedor:', err);
      alert('Error al eliminar el proveedor');
    }
  };

  return (
    <div className="bg-card rounded-lg border border-border p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Icon name="Truck" size={20} className="text-primary" />
          <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground">
            Proveedores
          </h3>
        </div>
        <Button variant="default" iconName="Plus" iconPosition="left" onClick={handleOpenModal}>
          Nuevo Proveedor
        </Button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Cargando proveedores...</p>
        </div>
      ) : proveedores?.length === 0 ? (
        <div className="text-center py-10">
          <Icon name="Truck" size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No hay proveedores declarados para este proyecto</p>
          <p className="text-sm text-muted-foreground mt-1">Haz clic en "+ Nuevo Proveedor" para agregar uno</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Proveedor</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden md:table-cell">Especialidad</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden lg:table-cell">Contacto</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground hidden lg:table-cell">Teléfono</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {proveedores?.map((prov) => (
                <tr key={prov?.id} className="border-b border-border hover:bg-muted hover:bg-opacity-50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Icon name="Building2" size={16} className="text-primary flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{prov?.nombre_proveedor}</p>
                        {prov?.rfc && (
                          <p className="text-xs text-muted-foreground">RFC: {prov?.rfc}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground hidden md:table-cell">
                    {prov?.especialidad ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground">
                        {prov?.especialidad}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground hidden lg:table-cell">
                    {prov?.contacto || '-'}
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground hidden lg:table-cell">
                    {prov?.telefono || '-'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        iconName="Trash2"
                        title="Quitar proveedor"
                        onClick={() => handleRemove(prov?.id)}
                        className="text-error hover:text-error"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title="Agregar Proveedor al Proyecto"
        onSubmit={handleSubmit}
        submitLabel={saving ? 'Guardando...' : 'Agregar Proveedor'}
      >
        <div className="space-y-4">
          {/* Mode selector */}
          <div className="flex gap-2 p-1 bg-muted rounded-lg">
            <button
              type="button"
              onClick={() => { setMode('catalogo'); setSelectedCatId(''); setForm(EMPTY_PROVEEDOR_FORM); }}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                mode === 'catalogo' ?'bg-card text-foreground shadow-sm' :'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="flex items-center justify-center gap-1.5">
                <Icon name="BookOpen" size={14} />
                Seleccionar del Catálogo
              </div>
            </button>
            <button
              type="button"
              onClick={() => { setMode('nuevo'); setSelectedCatId(''); setForm(EMPTY_PROVEEDOR_FORM); }}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                mode === 'nuevo' ?'bg-card text-foreground shadow-sm' :'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="flex items-center justify-center gap-1.5">
                <Icon name="UserPlus" size={14} />
                Agregar Nuevo
              </div>
            </button>
          </div>

          {mode === 'catalogo' ? (
            <>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Seleccionar Proveedor del Catálogo *
                </label>
                <select
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={selectedCatId}
                  onChange={(e) => handleCatSelect(e?.target?.value)}
                >
                  <option value="">-- Selecciona un proveedor --</option>
                  {catProveedores?.map((p) => (
                    <option key={p?.id} value={p?.id}>
                      {p?.nombre}{p?.especialidad ? ` \u2014 ${p?.especialidad}` : ''}
                    </option>
                  ))}
                </select>
                {catProveedores?.length === 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    No hay proveedores en el catálogo. Usa "Agregar Nuevo" para crear uno.
                  </p>
                )}
              </div>
              {selectedCatId && (
                <div className="p-3 bg-muted rounded-lg space-y-1 text-sm">
                  {form?.rfc && <p><span className="font-medium text-foreground">RFC:</span> <span className="text-muted-foreground">{form?.rfc}</span></p>}
                  {form?.contacto && <p><span className="font-medium text-foreground">Contacto:</span> <span className="text-muted-foreground">{form?.contacto}</span></p>}
                  {form?.telefono && <p><span className="font-medium text-foreground">Teléfono:</span> <span className="text-muted-foreground">{form?.telefono}</span></p>}
                  {form?.email && <p><span className="font-medium text-foreground">Email:</span> <span className="text-muted-foreground">{form?.email}</span></p>}
                  {form?.especialidad && <p><span className="font-medium text-foreground">Especialidad:</span> <span className="text-muted-foreground">{form?.especialidad}</span></p>}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Notas (opcional)</label>
                <textarea
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  rows={2}
                  value={form?.notas}
                  onChange={(e) => setForm({ ...form, notas: e?.target?.value })}
                  placeholder="Notas adicionales sobre este proveedor en el proyecto..."
                />
              </div>
            </>
          ) : (
            <>
              <Input
                label="Nombre del Proveedor *"
                type="text"
                value={form?.nombre}
                onChange={(e) => setForm({ ...form, nombre: e?.target?.value })}
                placeholder="Ej: Materiales del Norte S.A."
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="RFC"
                  type="text"
                  value={form?.rfc}
                  onChange={(e) => setForm({ ...form, rfc: e?.target?.value })}
                  placeholder="Ej: MDN890101ABC"
                />
                <Input
                  label="Especialidad"
                  type="text"
                  value={form?.especialidad}
                  onChange={(e) => setForm({ ...form, especialidad: e?.target?.value })}
                  placeholder="Ej: Materiales de construcción"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Contacto"
                  type="text"
                  value={form?.contacto}
                  onChange={(e) => setForm({ ...form, contacto: e?.target?.value })}
                  placeholder="Nombre del contacto"
                />
                <Input
                  label="Teléfono"
                  type="text"
                  value={form?.telefono}
                  onChange={(e) => setForm({ ...form, telefono: e?.target?.value })}
                  placeholder="Ej: 81-1234-5678"
                />
              </div>
              <Input
                label="Email"
                type="email"
                value={form?.email}
                onChange={(e) => setForm({ ...form, email: e?.target?.value })}
                placeholder="contacto@proveedor.com"
              />
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Notas (opcional)</label>
                <textarea
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  rows={2}
                  value={form?.notas}
                  onChange={(e) => setForm({ ...form, notas: e?.target?.value })}
                  placeholder="Notas adicionales sobre este proveedor..."
                />
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};

// ─── Main ExecutiveProjectTab ─────────────────────────────────────────────────

const ExecutiveProjectTab = ({ projectId, onStatusChange, persistedStatus }) => {
  const { user } = useContext(AuthContext);

  // Track planos counts per categoria
  const [planosStats, setPlanosStats] = useState({
    [CATEGORIA_ARQUITECTONICOS]: { total: 0, uploaded: 0 },
    [CATEGORIA_INGENIERIA]: { total: 0, uploaded: 0 },
  });

  const handlePlanosUpdate = (categoria, total, uploaded) => {
    setPlanosStats(prev => ({
      ...prev,
      [categoria]: { total, uploaded },
    }));
  };

  // Compute and propagate tab status whenever planos counts change
  useEffect(() => {
    const totalAll = Object.values(planosStats)?.reduce((sum, s) => sum + s?.total, 0);
    const uploadedAll = Object.values(planosStats)?.reduce((sum, s) => sum + s?.uploaded, 0);

    let newStatus;
    if (totalAll === 0 || uploadedAll === 0) {
      newStatus = 'pendiente';
    } else if (uploadedAll >= totalAll) {
      newStatus = 'completado';
    } else {
      newStatus = 'en_progreso';
    }

    if (newStatus !== persistedStatus) {
      onStatusChange?.(newStatus);
    }
  }, [planosStats]);

  return (
    <div className="space-y-6">
      {/* Planos Ejecutivos Arquitectónicos */}
      <PlanosSection
        title={CATEGORIA_ARQUITECTONICOS}
        projectId={projectId}
        categoria={CATEGORIA_ARQUITECTONICOS}
        user={user}
        onPlanosUpdate={handlePlanosUpdate}
      />

      {/* Planos Ejecutivos Ingeniería */}
      <PlanosSection
        title={CATEGORIA_INGENIERIA}
        projectId={projectId}
        categoria={CATEGORIA_INGENIERIA}
        user={user}
        onPlanosUpdate={handlePlanosUpdate}
      />

      {/* Proveedores */}
      <ProveedoresSection projectId={projectId} />

      {/* Notas Técnicas */}
      <NotasTecnicasSection projectId={projectId} user={user} />
    </div>
  );
};

export default ExecutiveProjectTab;