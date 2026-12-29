import React, { useState } from 'react';
import { PkModal, PkSimpleSelect } from '@platform/ui-sdk';
import { PUC_CATEGORY_OPTIONS } from '../../domain/models';

interface CreatePucAccountModalProps {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (code: string, name: string, category: string) => Promise<void>;
}

export const CreatePucAccountModal: React.FC<CreatePucAccountModalProps> = ({
  open,
  busy,
  onClose,
  onSubmit,
}) => {
  const [pucCode, setPucCode] = useState('');
  const [pucName, setPucName] = useState('');
  const [pucCategory, setPucCategory] = useState('Gasto');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(pucCode.trim(), pucName.trim(), pucCategory);
    setPucCode('');
    setPucName('');
    onClose();
  };

  return (
    <PkModal
      open={open}
      title="Registrar Subcuenta en Plan Único de Cuentas (PUC)"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="pk-form-grid cols-2">
        <div className="pk-field">
          <label>Código Numérico PUC (6 dígitos recomendado) *</label>
          <input
            required
            value={pucCode}
            onChange={(e) => setPucCode(e.target.value.replace(/\D/g, ''))}
            placeholder="Ej: 511505"
          />
        </div>
        <PkSimpleSelect
          label="Clase Contable *"
          value={pucCategory}
          onChange={setPucCategory}
          options={PUC_CATEGORY_OPTIONS}
        />
        <div className="pk-field pk-col-span-full">
          <label>Denominación Oficial de la Subcuenta *</label>
          <input
            required
            value={pucName}
            onChange={(e) => setPucName(e.target.value)}
            placeholder="Ej: Impuesto de Industria y Comercio"
          />
        </div>
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            Guardar Subcuenta
          </button>
        </div>
      </form>
    </PkModal>
  );
};
