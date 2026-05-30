import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../../components/ui/Sidebar';
import MainHeader from '../../components/ui/MainHeader';
import NavigationBreadcrumb from '../../components/ui/NavigationBreadcrumb';
import Button from '../../components/ui/Button';
import Icon from '../../components/AppIcon';
import { proveedorService } from '../../services/proveedorService';
import { clientService } from '../../services/clientService';

const emptyProveedor = {
  nombre: '',
  rfc: '',
  contacto: '',
  telefono: '',
  email: '',
  especialidad: '',
};

const emptyCliente = {
  companyName: '',
  rfc: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  address: '',
};

const InputField = ({ label, name, value, onChange, required, type = 'text', placeholder }) => (
  <div>
    <label className="block text-sm font-medium text-foreground mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <input
      type={type}
      name={name}
      value={value || ''}
      onChange={onChange}
      placeholder={placeholder || ''}
      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
    />
  </div>
);

const GestionCatalogos = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('proveedores');

  // Proveedores state
  const [proveedores, setProveedores] = useState([]);
  const [loadingProveedores, setLoadingProveedores] = useState(true);
  const [proveedorModal, setProveedorModal] = useState(false);
  const [editingProveedor, setEditingProveedor] = useState(null);
  const [proveedorForm, setProveedorForm] = useState(emptyProveedor);
  const [proveedorErrors, setProveedorErrors] = useState({});
  const [savingProveedor, setSavingProveedor] = useState(false);
  const [deleteProveedorId, setDeleteProveedorId] = useState(null);
  const [deletingProveedor, setDeletingProveedor] = useState(false);

  // Clients state
  const [clients, setClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(true);
  const [clientModal, setClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [clientForm, setClientForm] = useState(emptyCliente);
  const [clientErrors, setClientErrors] = useState({});
  const [savingClient, setSavingClient] = useState(false);
  const [deleteClientId, setDeleteClientId] = useState(null);
  const [deletingClient, setDeletingClient] = useState(false);

  const [globalError, setGlobalError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  // ─── Proveedores ────────────────────────────────────────────────────────────
  const fetchProveedores = useCallback(async () => {
    setLoadingProveedores(true);
    const { data, error } = await proveedorService?.getAllCatProveedoresForCatalog();
    if (error) setGlobalError('Error al cargar proveedores');
    else setProveedores(data || []);
    setLoadingProveedores(false);
  }, []);

  useEffect(() => { fetchProveedores(); }, [fetchProveedores]);

  const openNewProveedor = () => {
    setEditingProveedor(null);
    setProveedorForm(emptyProveedor);
    setProveedorErrors({});
    setProveedorModal(true);
  };

  const openEditProveedor = (p) => {
    setEditingProveedor(p);
    setProveedorForm({
      nombre: p?.nombre || '',
      rfc: p?.rfc || '',
      contacto: p?.contacto || '',
      telefono: p?.telefono || '',
      email: p?.email || '',
      especialidad: p?.especialidad || '',
    });
    setProveedorErrors({});
    setProveedorModal(true);
  };

  const validateProveedor = () => {
    const errs = {};
    if (!proveedorForm?.nombre?.trim()) errs.nombre = 'El nombre es requerido';
    setProveedorErrors(errs);
    return Object.keys(errs)?.length === 0;
  };

  const handleSaveProveedor = async () => {
    if (!validateProveedor()) return;
    setSavingProveedor(true);
    try {
      if (editingProveedor) {
        const { error } = await proveedorService?.updateCatProveedor(editingProveedor?.id, proveedorForm);
        if (error) { setGlobalError('Error al actualizar proveedor'); }
        else { showSuccess('Proveedor actualizado correctamente'); setProveedorModal(false); fetchProveedores(); }
      } else {
        const { error } = await proveedorService?.createCatProveedor(proveedorForm);
        if (error) { setGlobalError('Error al crear proveedor'); }
        else { showSuccess('Proveedor creado correctamente'); setProveedorModal(false); fetchProveedores(); }
      }
    } catch (err) {
      setGlobalError('Error inesperado');
    }
    setSavingProveedor(false);
  };

  const handleDeleteProveedor = async () => {
    if (!deleteProveedorId) return;
    setDeletingProveedor(true);
    const { error } = await proveedorService?.deleteCatProveedor(deleteProveedorId);
    if (error) setGlobalError('Error al eliminar proveedor');
    else { showSuccess('Proveedor eliminado'); fetchProveedores(); }
    setDeleteProveedorId(null);
    setDeletingProveedor(false);
  };

  // ─── Clients ────────────────────────────────────────────────────────────────
  const fetchClients = useCallback(async () => {
    setLoadingClients(true);
    try {
      const data = await clientService?.getAllClients();
      setClients(data || []);
    } catch (err) {
      setGlobalError('Error al cargar clientes');
    }
    setLoadingClients(false);
  }, []);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  const openNewClient = () => {
    setEditingClient(null);
    setClientForm(emptyCliente);
    setClientErrors({});
    setClientModal(true);
  };

  const openEditClient = (c) => {
    setEditingClient(c);
    setClientForm({
      companyName: c?.companyName || '',
      rfc: c?.rfc || '',
      contactName: c?.contactName || '',
      contactEmail: c?.contactEmail || '',
      contactPhone: c?.contactPhone || '',
      address: c?.address || '',
    });
    setClientErrors({});
    setClientModal(true);
  };

  const validateClient = () => {
    const errs = {};
    if (!clientForm?.companyName?.trim()) errs.companyName = 'El nombre de empresa es requerido';
    if (!clientForm?.contactName?.trim()) errs.contactName = 'El nombre de contacto es requerido';
    if (!clientForm?.contactEmail?.trim()) errs.contactEmail = 'El email es requerido';
    if (!clientForm?.contactPhone?.trim()) errs.contactPhone = 'El teléfono es requerido';
    setClientErrors(errs);
    return Object.keys(errs)?.length === 0;
  };

  const handleSaveClient = async () => {
    if (!validateClient()) return;
    setSavingClient(true);
    try {
      if (editingClient) {
        const { error } = await clientService?.updateClient(editingClient?.id, clientForm);
        if (error) setGlobalError('Error al actualizar cliente');
        else { showSuccess('Cliente actualizado correctamente'); setClientModal(false); fetchClients(); }
      } else {
        const { error } = await clientService?.createClient(clientForm);
        if (error) setGlobalError('Error al crear cliente');
        else { showSuccess('Cliente creado correctamente'); setClientModal(false); fetchClients(); }
      }
    } catch (err) {
      setGlobalError('Error inesperado');
    }
    setSavingClient(false);
  };

  const handleDeleteClient = async () => {
    if (!deleteClientId) return;
    setDeletingClient(true);
    const { error } = await clientService?.deleteClient(deleteClientId);
    if (error) setGlobalError('Error al eliminar cliente');
    else { showSuccess('Cliente eliminado'); fetchClients(); }
    setDeleteClientId(null);
    setDeletingClient(false);
  };

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar isCollapsed={isSidebarCollapsed} onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)} />
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-250 ${isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-60'}`}>
        <MainHeader isSidebarCollapsed={isSidebarCollapsed} onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)} />
        <div className="flex-1 overflow-y-auto p-6">
          <NavigationBreadcrumb
            items={[
              { label: 'Inicio', path: '/project-management-dashboard' },
              { label: 'Gestión de Catálogos' },
            ]}
          />

          {/* Page Header */}
          <div className="flex items-center justify-between mb-6 mt-4">
            <div>
              <h1 className="text-2xl font-heading font-bold text-foreground">Gestión de Catálogos</h1>
              <p className="text-sm text-muted-foreground mt-1">Administra proveedores y clientes del sistema</p>
            </div>
          </div>

          {/* Global messages */}
          {globalError && (
            <div className="mb-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              <Icon name="AlertCircle" size={16} />
              <span>{globalError}</span>
              <button onClick={() => setGlobalError(null)} className="ml-auto"><Icon name="X" size={14} /></button>
            </div>
          )}
          {successMsg && (
            <div className="mb-4 flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
              <Icon name="CheckCircle" size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-1 mb-6 border-b border-border">
            <button
              onClick={() => setActiveTab('proveedores')}
              className={`px-5 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'proveedores'
                  ? 'bg-primary text-primary-foreground' :'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon name="Truck" size={16} />
                Proveedores
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-xs">{proveedores?.length}</span>
              </span>
            </button>
            <button
              onClick={() => setActiveTab('clientes')}
              className={`px-5 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'clientes' ?'bg-primary text-primary-foreground' :'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon name="Users" size={16} />
                Clientes
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-xs">{clients?.length}</span>
              </span>
            </button>
          </div>

          {/* ── PROVEEDORES TAB ── */}
          {activeTab === 'proveedores' && (
            <div className="bg-card rounded-xl border border-border shadow-sm">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Icon name="Truck" size={18} className="text-primary" />
                  Catálogo de Proveedores
                </h2>
                <Button onClick={openNewProveedor} size="sm">
                  <Icon name="Plus" size={16} className="mr-1" /> Nuevo Proveedor
                </Button>
              </div>
              {loadingProveedores ? (
                <div className="flex items-center justify-center py-16 text-muted-foreground">
                  <Icon name="Loader2" size={24} className="animate-spin mr-2" /> Cargando...
                </div>
              ) : proveedores?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Icon name="Truck" size={40} className="mb-3 opacity-30" />
                  <p className="text-sm">No hay proveedores registrados</p>
                  <button onClick={openNewProveedor} className="mt-3 text-primary text-sm hover:underline">Agregar el primero</button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Nombre</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">RFC</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Contacto</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Teléfono</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Email</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Especialidad</th>
                        <th className="text-right px-5 py-3 font-medium text-muted-foreground">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {proveedores?.map((p) => (
                        <tr key={p?.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                          <td className="px-5 py-3 font-medium text-foreground">{p?.nombre}</td>
                          <td className="px-5 py-3 text-muted-foreground">{p?.rfc || '—'}</td>
                          <td className="px-5 py-3 text-muted-foreground">{p?.contacto || '—'}</td>
                          <td className="px-5 py-3 text-muted-foreground">{p?.telefono || '—'}</td>
                          <td className="px-5 py-3 text-muted-foreground">{p?.email || '—'}</td>
                          <td className="px-5 py-3 text-muted-foreground">{p?.especialidad || '—'}</td>
                          <td className="px-5 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openEditProveedor(p)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                                title="Editar"
                              >
                                <Icon name="Pencil" size={15} />
                              </button>
                              <button
                                onClick={() => setDeleteProveedorId(p?.id)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Eliminar"
                              >
                                <Icon name="Trash2" size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ── CLIENTES TAB ── */}
          {activeTab === 'clientes' && (
            <div className="bg-card rounded-xl border border-border shadow-sm">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Icon name="Users" size={18} className="text-primary" />
                  Catálogo de Clientes
                </h2>
                <Button onClick={openNewClient} size="sm">
                  <Icon name="Plus" size={16} className="mr-1" /> Nuevo Cliente
                </Button>
              </div>
              {loadingClients ? (
                <div className="flex items-center justify-center py-16 text-muted-foreground">
                  <Icon name="Loader2" size={24} className="animate-spin mr-2" /> Cargando...
                </div>
              ) : clients?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Icon name="Users" size={40} className="mb-3 opacity-30" />
                  <p className="text-sm">No hay clientes registrados</p>
                  <button onClick={openNewClient} className="mt-3 text-primary text-sm hover:underline">Agregar el primero</button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Empresa</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">RFC</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Contacto</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Email</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Teléfono</th>
                        <th className="text-left px-5 py-3 font-medium text-muted-foreground">Dirección</th>
                        <th className="text-right px-5 py-3 font-medium text-muted-foreground">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clients?.map((c) => (
                        <tr key={c?.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                          <td className="px-5 py-3 font-medium text-foreground">{c?.companyName}</td>
                          <td className="px-5 py-3 text-muted-foreground">{c?.rfc || '—'}</td>
                          <td className="px-5 py-3 text-muted-foreground">{c?.contactName || '—'}</td>
                          <td className="px-5 py-3 text-muted-foreground">{c?.contactEmail || '—'}</td>
                          <td className="px-5 py-3 text-muted-foreground">{c?.contactPhone || '—'}</td>
                          <td className="px-5 py-3 text-muted-foreground">{c?.address || '—'}</td>
                          <td className="px-5 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openEditClient(c)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                                title="Editar"
                              >
                                <Icon name="Pencil" size={15} />
                              </button>
                              <button
                                onClick={() => setDeleteClientId(c?.id)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Eliminar"
                              >
                                <Icon name="Trash2" size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {/* ── PROVEEDOR MODAL ── */}
      {proveedorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-lg border border-border">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="text-base font-semibold text-foreground">
                {editingProveedor ? 'Editar Proveedor' : 'Nuevo Proveedor'}
              </h3>
              <button onClick={() => setProveedorModal(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                <Icon name="X" size={18} />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <InputField
                  label="Nombre"
                  name="nombre"
                  value={proveedorForm?.nombre}
                  onChange={(e) => setProveedorForm({ ...proveedorForm, nombre: e?.target?.value })}
                  required
                  placeholder="Nombre del proveedor"
                />
                {proveedorErrors?.nombre && <p className="text-red-500 text-xs mt-1">{proveedorErrors?.nombre}</p>}
              </div>
              <InputField label="RFC" name="rfc" value={proveedorForm?.rfc} onChange={(e) => setProveedorForm({ ...proveedorForm, rfc: e?.target?.value })} placeholder="RFC" />
              <InputField label="Contacto" name="contacto" value={proveedorForm?.contacto} onChange={(e) => setProveedorForm({ ...proveedorForm, contacto: e?.target?.value })} placeholder="Nombre del contacto" />
              <InputField label="Teléfono" name="telefono" value={proveedorForm?.telefono} onChange={(e) => setProveedorForm({ ...proveedorForm, telefono: e?.target?.value })} placeholder="Teléfono" />
              <InputField label="Email" name="email" type="email" value={proveedorForm?.email} onChange={(e) => setProveedorForm({ ...proveedorForm, email: e?.target?.value })} placeholder="Email" />
              <div className="col-span-2">
                <InputField label="Especialidad" name="especialidad" value={proveedorForm?.especialidad} onChange={(e) => setProveedorForm({ ...proveedorForm, especialidad: e?.target?.value })} placeholder="Ej. Construcción, Materiales, etc." />
              </div>
            </div>
            <div className="flex justify-end gap-3 p-5 border-t border-border">
              <Button variant="outline" onClick={() => setProveedorModal(false)} disabled={savingProveedor}>Cancelar</Button>
              <Button onClick={handleSaveProveedor} disabled={savingProveedor}>
                {savingProveedor ? <><Icon name="Loader2" size={14} className="animate-spin mr-1" />Guardando...</> : (editingProveedor ? 'Actualizar' : 'Crear')}
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* ── CLIENT MODAL ── */}
      {clientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-lg border border-border">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="text-base font-semibold text-foreground">
                {editingClient ? 'Editar Cliente' : 'Nuevo Cliente'}
              </h3>
              <button onClick={() => setClientModal(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                <Icon name="X" size={18} />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <InputField
                  label="Empresa"
                  name="companyName"
                  value={clientForm?.companyName}
                  onChange={(e) => setClientForm({ ...clientForm, companyName: e?.target?.value })}
                  required
                  placeholder="Nombre de la empresa"
                />
                {clientErrors?.companyName && <p className="text-red-500 text-xs mt-1">{clientErrors?.companyName}</p>}
              </div>
              <InputField label="RFC" name="rfc" value={clientForm?.rfc} onChange={(e) => setClientForm({ ...clientForm, rfc: e?.target?.value })} placeholder="RFC" />
              <div>
                <InputField
                  label="Nombre de Contacto"
                  name="contactName"
                  value={clientForm?.contactName}
                  onChange={(e) => setClientForm({ ...clientForm, contactName: e?.target?.value })}
                  required
                  placeholder="Nombre del contacto"
                />
                {clientErrors?.contactName && <p className="text-red-500 text-xs mt-1">{clientErrors?.contactName}</p>}
              </div>
              <div>
                <InputField
                  label="Email"
                  name="contactEmail"
                  type="email"
                  value={clientForm?.contactEmail}
                  onChange={(e) => setClientForm({ ...clientForm, contactEmail: e?.target?.value })}
                  required
                  placeholder="Email de contacto"
                />
                {clientErrors?.contactEmail && <p className="text-red-500 text-xs mt-1">{clientErrors?.contactEmail}</p>}
              </div>
              <div>
                <InputField
                  label="Teléfono"
                  name="contactPhone"
                  value={clientForm?.contactPhone}
                  onChange={(e) => setClientForm({ ...clientForm, contactPhone: e?.target?.value })}
                  required
                  placeholder="Teléfono"
                />
                {clientErrors?.contactPhone && <p className="text-red-500 text-xs mt-1">{clientErrors?.contactPhone}</p>}
              </div>
              <div className="col-span-2">
                <InputField label="Dirección" name="address" value={clientForm?.address} onChange={(e) => setClientForm({ ...clientForm, address: e?.target?.value })} placeholder="Dirección" />
              </div>
            </div>
            <div className="flex justify-end gap-3 p-5 border-t border-border">
              <Button variant="outline" onClick={() => setClientModal(false)} disabled={savingClient}>Cancelar</Button>
              <Button onClick={handleSaveClient} disabled={savingClient}>
                {savingClient ? <><Icon name="Loader2" size={14} className="animate-spin mr-1" />Guardando...</> : (editingClient ? 'Actualizar' : 'Crear')}
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* ── DELETE PROVEEDOR CONFIRM ── */}
      {deleteProveedorId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-sm border border-border p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <Icon name="Trash2" size={20} className="text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Eliminar Proveedor</h3>
                <p className="text-sm text-muted-foreground">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDeleteProveedorId(null)} disabled={deletingProveedor}>Cancelar</Button>
              <Button variant="destructive" onClick={handleDeleteProveedor} disabled={deletingProveedor}>
                {deletingProveedor ? <><Icon name="Loader2" size={14} className="animate-spin mr-1" />Eliminando...</> : 'Eliminar'}
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* ── DELETE CLIENT CONFIRM ── */}
      {deleteClientId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-sm border border-border p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <Icon name="Trash2" size={20} className="text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Eliminar Cliente</h3>
                <p className="text-sm text-muted-foreground">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDeleteClientId(null)} disabled={deletingClient}>Cancelar</Button>
              <Button variant="destructive" onClick={handleDeleteClient} disabled={deletingClient}>
                {deletingClient ? <><Icon name="Loader2" size={14} className="animate-spin mr-1" />Eliminando...</> : 'Eliminar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionCatalogos;
