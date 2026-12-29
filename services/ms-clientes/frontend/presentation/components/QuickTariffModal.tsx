import React from 'react';
import { PkAutoCodeInput, PkModal } from '@platform/ui-sdk';
import type { ContractModalsState } from '../hooks/useContractModalsState';

export interface QuickTariffModalProps {
  readonly modals: ContractModalsState;
  readonly nextTariffCode: string;
  readonly busy: boolean;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const QuickTariffModal: React.FC<QuickTariffModalProps> = ({
  modals,
  nextTariffCode,
  busy,
  onSubmit,
}) => (
  <PkModal
    open={modals.showTariffModal}
    title="🏷️ Crear Nueva Tarifa Comercial"
    onClose={() => modals.setShowTariffModal(false)}
    maxWidth={560}
  >
    <form onSubmit={onSubmit} className="pk-form-grid cols-2">
      <PkAutoCodeInput label="Código Tarifa" value={nextTariffCode} />
      <div className="pk-field">
        <label htmlFor="pk-modal-trf-disc">Porcentaje de Descuento (%) *</label>
        <input
          id="pk-modal-trf-disc"
          required
          type="number"
          min={0}
          max={100}
          step="0.01"
          value={modals.modalTariffDiscount}
          onChange={(e) => modals.setModalTariffDiscount(e.target.value)}
        />
      </div>
      <div className="pk-field pk-col-span-full">
        <label htmlFor="pk-modal-trf-name">Nombre de la Tarifa *</label>
        <input
          id="pk-modal-trf-name"
          required
          value={modals.modalTariffName}
          onChange={(e) => modals.setModalTariffName(e.target.value)}
          placeholder="Ej: Descuento Institucional"
        />
      </div>
      <div className="pk-form-actions">
        <button
          type="button"
          className="pk-btn pk-btn-outline"
          onClick={() => modals.setShowTariffModal(false)}
          disabled={busy}
        >
          Cancelar
        </button>
        <button type="submit" className="pk-btn pk-btn-emerald" disabled={busy}>
          {busy ? 'Guardando...' : 'Guardar Tarifa'}
        </button>
      </div>
    </form>
  </PkModal>
);
