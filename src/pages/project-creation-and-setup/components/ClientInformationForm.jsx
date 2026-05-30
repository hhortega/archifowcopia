import React, { useState, useEffect } from 'react';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { clientService } from '../../../services/clientService';

const ClientInformationForm = ({ formData, errors, onChange }) => {
  const [isLoadingClients, setIsLoadingClients] = useState(false);
  const [existingClients, setExistingClients] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  const clientTypeOptions = [
    { value: 'new', label: 'Nuevo Cliente' },
    { value: 'existing', label: 'Cliente Existente' }
  ];

  // Load all clients on component mount
  useEffect(() => {
    const loadClients = async () => {
      setIsLoadingClients(true);
      try {
        const clients = await clientService?.getAllClients();
        setExistingClients(clients || []);
      } catch (error) {
        console.error('Error loading clients:', error);
        setExistingClients([]);
      } finally {
        setIsLoadingClients(false);
      }
    };

    loadClients();
  }, []);

  // Search clients when search term changes
  useEffect(() => {
    if (searchTerm && searchTerm?.length > 0) {
      const searchClients = async () => {
        try {
          const clients = await clientService?.searchClients(searchTerm);
          setExistingClients(clients || []);
        } catch (error) {
          console.error('Error searching clients:', error);
        }
      };

      const debounceTimer = setTimeout(searchClients, 300);
      return () => clearTimeout(debounceTimer);
    } else {
      // Reload all clients when search is cleared
      const loadAllClients = async () => {
        try {
          const clients = await clientService?.getAllClients();
          setExistingClients(clients || []);
        } catch (error) {
          console.error('Error loading clients:', error);
        }
      };
      loadAllClients();
    }
  }, [searchTerm]);

  const existingClientOptions = [
    { value: '', label: isLoadingClients ? 'Cargando clientes...' : 'Seleccionar cliente...' },
    ...existingClients?.map(client => ({
      value: client?.id,
      label: client?.companyName
    }))
  ];

  const handleClientTypeChange = (value) => {
    onChange('clientType', value);
    if (value === 'new') {
      onChange('existingClientId', '');
    } else {
      onChange('companyName', '');
      onChange('rfc', '');
      onChange('contactName', '');
      onChange('contactEmail', '');
      onChange('contactPhone', '');
      onChange('address', '');
    }
  };

  const handleExistingClientChange = async (value) => {
    onChange('existingClientId', value);
    
    if (value) {
      try {
        const client = await clientService?.getClientById(value);
        
        if (client) {
          onChange('companyName', client?.companyName || '');
          onChange('rfc', client?.rfc || '');
          onChange('contactName', client?.contactName || '');
          onChange('contactEmail', client?.contactEmail || '');
          onChange('contactPhone', client?.contactPhone || '');
          onChange('address', client?.address || '');
        }
      } catch (error) {
        console.error('Error loading client details:', error);
      }
    }
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h3 className="text-lg md:text-xl font-heading font-semibold text-foreground mb-4">
          Información del Cliente
        </h3>
        <p className="text-sm md:text-base text-muted-foreground mb-6">
          Proporcione los datos del cliente para este proyecto. Puede seleccionar un cliente existente o registrar uno nuevo.
        </p>
      </div>
      <Select
        label="Tipo de Cliente"
        description="Seleccione si es un cliente nuevo o existente"
        required
        options={clientTypeOptions}
        value={formData?.clientType}
        onChange={handleClientTypeChange}
        error={errors?.clientType}
      />
      {formData?.clientType === 'existing' && (
        <Select
          label="Cliente Existente"
          description="Seleccione el cliente de la base de datos"
          required
          searchable
          options={existingClientOptions}
          value={formData?.existingClientId}
          onChange={handleExistingClientChange}
          onSearchChange={setSearchTerm}
          error={errors?.existingClientId}
          disabled={isLoadingClients}
        />
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Nombre de la Empresa"
          type="text"
          placeholder="Ej: Constructora Monterrey S.A."
          required
          value={formData?.companyName}
          onChange={(e) => onChange('companyName', e?.target?.value)}
          error={errors?.companyName}
        />

        <Input
          label="RFC"
          type="text"
          placeholder="Ej: ABC123456XYZ"
          //required
          value={formData?.rfc}
          onChange={(e) => onChange('rfc', e?.target?.value)}
          error={errors?.rfc}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Nombre del Contacto"
          type="text"
          placeholder="Ej: Ing. Juan Pérez"
          required
          value={formData?.contactName}
          onChange={(e) => onChange('contactName', e?.target?.value)}
          error={errors?.contactName}
        />

        <Input
          label="Correo Electrónico"
          type="email"
          placeholder="contacto@empresa.com"
          required
          value={formData?.contactEmail}
          onChange={(e) => onChange('contactEmail', e?.target?.value)}
          error={errors?.contactEmail}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Teléfono de Contacto"
          type="tel"
          placeholder="+52 81 1234 5678"
          required
          value={formData?.contactPhone}
          onChange={(e) => onChange('contactPhone', e?.target?.value)}
          error={errors?.contactPhone}
        />
      </div>
      <Input
        label="Dirección Fiscal"
        type="text"
        placeholder="Calle, número, colonia, ciudad, estado, código postal"
        value={formData?.address}
        onChange={(e) => onChange('address', e?.target?.value)}
        error={errors?.address}
      />
    </div>
  );
};

export default ClientInformationForm;