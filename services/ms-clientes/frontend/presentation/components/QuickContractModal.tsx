import React from 'react';
import { PkAutoCodeInput, PkModal, PkSelect } from '@platform/ui-sdk';
import type { Tariff } from '../../domain/models';
import type { ContractModalsState } from '../hooks/useContractModalsState';

export interface QuickContractModalProps {
  readonly modals: ContractModalsState;
  readonly nextContractCode: string;
  readonly tariffs: Tariff[];
  readonly busy: boolean;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const QuickContractModal: React.FC<QuickContractModalProps> = ({
  modals,
  nextContractCode,
  tariffs,
  busy,
  onSubmit,
}) => (
  <PkModal
    open={modals.showContractModal}
    title="🤝 Crear Nuevo Convenio Comercial"
    onClose={() => modals.setShowContractModal(false)}
  >
    <form onSubmit={onSubmit} className="pk-form-grid cols-2">
      <PkAutoCodeInput label="Código Convenio" value={nextContractCode} />
      <div className="pk-field">
        <label htmlFor="pk-modal-cnt-nit">NIT Entidad</label>
        <input
          id="pk-modal-cnt-nit"
          value={modals.modalContractNit}
          onChange={(e) => modals.setModalContractNit(e.target.value)}
          placeholder="900.410.220-1"
        />
      </div>
      <div className="pk-field pk-col-span-full">
        <label htmlFor="pk-modal-cnt-name">Nombre del Convenio *</label>
        <input
          id="pk-modal-cnt-name"
          required
          value={modals.modalContractName}
          onChange={(e) => modals.setModalContractName(e.target.value)}
          placeholder="Ej: Convenio Corporativo Empresarial"
        />
      </div>
      <PkSelect
        label="Tarifa Aplicable"
        items={tariffs}
        value={modals.modalContractTariffId}
        onChange={modals.setModalContractTariffId}
        getValue={(t) => t.id}
        getLabel={(t) => `${t.code} — ${t.name} (-${t.discountPct}%)`}
        emptyLabel="Sin tarifa especial"
        searchable
      />
      <div className="pk-field">
        <label htmlFor="pk-modal-cnt-ceiling">Tope Presupuestal ($) *</label>
        <input
          id="pk-modal-cnt-ceiling"
          required
          type="number"
          min={0}
          step="1000"
          value={modals.modalContractCeiling}
          onChange={(e) => modals.setModalContractCeiling(e.target.value)}
        />
      </div>
      <div className="pk-form-actions">
        <button
          type="button"
          className="pk-btn pk-btn-outline"
          onClick={() => modals.setShowContractModal(false)}
          disabled={busy}
        >
          Cancelar
        </button>
        <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
          {busy ? 'Guardando...' : 'Guardar Convenio'}
        </button>
      </div>
    </form>
  </PkModal>
);
