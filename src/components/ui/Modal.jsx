import React from 'react';
import Icon from '../AppIcon';
import Button from './Button';

const Modal = ({ isOpen, onClose, title, children, onSubmit, submitLabel = 'Guardar', cancelLabel = 'Cancelar' }) => {
  if (!isOpen) return null;

  const handleBackdropClick = (e) => {
    if (e?.target === e?.currentTarget) {
      onClose();
    }
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    onSubmit?.(e);
  };

  return (
    <div 
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-background bg-opacity-75 backdrop-blur-sm"
      onClick={handleBackdropClick}
    >
      <div className="bg-card rounded-lg border border-border shadow-lg w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 className="text-lg font-heading font-semibold text-foreground">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-muted rounded transition-colors"
            type="button"
          >
            <Icon name="X" size={20} className="text-muted-foreground" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="p-4">
            {children}
          </div>
          
          <div className="flex items-center justify-end gap-3 p-4 border-t border-border">
            <Button variant="outline" onClick={onClose} type="button">
              {cancelLabel}
            </Button>
            <Button variant="default" type="submit">
              {submitLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Modal;