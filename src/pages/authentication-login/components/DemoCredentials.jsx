import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';

const users = [
  { name: 'Ricardo Arcivia', role: 'Arquitecto', email: 'ricardo.arcivia@archiflow.mx' },
  { name: 'Eder Santiago', role: 'Arquitecto', email: 'eder.santiago@archiflow.mx' },
  { name: 'Alberto Cantu', role: 'Ingeniero', email: 'alberto.cantu@archiflow.mx' },
  { name: 'Orlando Martinez', role: 'Ingeniero', email: 'omartinez@infoportal-mx.com' },
];

const DemoCredentials = ({ onSelectUser }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-2.5 bg-muted border border-border rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all duration-250"
      >
        <div className="flex items-center gap-2">
          <Icon name="Users" size={14} />
          <span>Usuarios de demostración</span>
        </div>
        <Icon name={isOpen ? 'ChevronUp' : 'ChevronDown'} size={14} />
      </button>

      {isOpen && (
        <div className="mt-2 border border-border rounded-lg overflow-hidden bg-card">
          <div className="px-4 py-2 bg-muted border-b border-border">
            <p className="text-xs text-muted-foreground font-medium">Contraseña: <span className="font-mono text-foreground">archiflow2026</span></p>
          </div>
          <div className="divide-y divide-border">
            {users?.map((user) => (
              <button
                key={user?.email}
                type="button"
                onClick={() => onSelectUser?.(user?.email)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted transition-colors duration-250 text-left"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                  {user?.role}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DemoCredentials;
