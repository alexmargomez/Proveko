import React from 'react';
import { PkAutoCodeInput, PkModal } from '@platform/ui-sdk';

export interface EmployeeModalProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly nextEmployeeCode: string;
  readonly name: string;
  readonly docNumber: string;
  readonly position: string;
  readonly baseSalary: string;
  readonly phone: string;
  readonly onNameChange: (val: string) => void;
  readonly onDocChange: (val: string) => void;
  readonly onPositionChange: (val: string) => void;
  readonly onSalaryChange: (val: string) => void;
  readonly onPhoneChange: (val: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const EmployeeModal: React.FC<EmployeeModalProps> = ({
  open,
  busy,
  nextEmployeeCode,
  name,
  docNumber,
  position,
  baseSalary,
  phone,
  onNameChange,
  onDocChange,
  onPositionChange,
  onSalaryChange,
  onPhoneChange,
  onClose,
  onSubmit,
}) => {
  return (
    <PkModal open={open} title="Vincular Nuevo Colaborador en Planta" onClose={onClose}>
      <form onSubmit={onSubmit} className="pk-form-grid cols-2">
        <PkAutoCodeInput label="Código Empleado" value={nextEmployeeCode} />
        <div className="pk-field">
          <label>Nombre Completo *</label>
          <input
            required
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="Ej: Laura Marcela Gómez"
          />
        </div>
        <div className="pk-field">
          <label>Documento de Identidad *</label>
          <input
            required
            value={docNumber}
            onChange={(e) => onDocChange(e.target.value)}
            placeholder="Ej: 1032488910"
          />
        </div>
        <div className="pk-field">
          <label>Cargo / Área *</label>
          <input
            required
            value={position}
            onChange={(e) => onPositionChange(e.target.value)}
            placeholder="Ej: Analista Contable / Cajero"
          />
        </div>
        <div className="pk-field">
          <label>Salario Mensual Contractual ($) *</label>
          <input
            required
            type="number"
            min="0"
            step="any"
            value={baseSalary}
            onChange={(e) => onSalaryChange(e.target.value)}
          />
        </div>
        <div className="pk-field">
          <label>Teléfono Contacto</label>
          <input
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            placeholder="310..."
          />
        </div>
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : 'Guardar Colaborador'}
          </button>
        </div>
      </form>
    </PkModal>
  );
};
