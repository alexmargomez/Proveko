import React from 'react';
import { PkModal, PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import { ABONO_METHOD_OPTIONS } from '../../domain/models';
import type { ContractModalsState } from '../hooks/useContractModalsState';

export interface RegisterAbonoModalProps {
  readonly modals: ContractModalsState;
  readonly busy: boolean;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const RegisterAbonoModal: React.FC<RegisterAbonoModalProps> = ({
  modals,
  busy,
  onSubmit,
}) => {
  const { abonoTarget } = modals;

  return (
    <PkModal
      open={Boolean(abonoTarget)}
      title={`💵 Registrar Abono — Factura ${abonoTarget?.invoiceNumber || ''}`}
      onClose={() => modals.setAbonoTarget(null)}
    >
      {abonoTarget && (
        <form onSubmit={onSubmit} className="pk-form-grid cols-2">
          <div className="pk-field pk-col-span-full">
            <label>Resumen de la Obligación</label>
            <input
              readOnly
              value={`${abonoTarget.customerName} — Saldo Pendiente: ${formatCop(abonoTarget.pendingBalance)}`}
              style={{ background: '#f8fafc', fontWeight: 700 }}
            />
          </div>

          {(abonoTarget.abonos || []).length > 0 && (
            <div className="pk-col-span-full" style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
              <strong>Abonos previos:</strong>{' '}
              {abonoTarget.abonos.map((a) => `${a.id}: ${formatCop(a.amount)} (${a.date})`).join(' · ')}
            </div>
          )}

          <div className="pk-field">
            <label htmlFor="pk-abono-amount">Valor del Abono ($) *</label>
            <input
              id="pk-abono-amount"
              required
              type="number"
              min={0.01}
              max={abonoTarget.pendingBalance}
              step="any"
              value={modals.abonoAmount}
              onChange={(e) => modals.setAbonoAmount(e.target.value)}
            />
          </div>

          <PkSimpleSelect
            label="Medio de Pago"
            options={ABONO_METHOD_OPTIONS}
            value={modals.abonoMethod}
            onChange={modals.setAbonoMethod}
            searchable={false}
          />

          <div className="pk-field pk-col-span-full">
            <label htmlFor="pk-abono-note">Referencia / Observación</label>
            <input
              id="pk-abono-note"
              value={modals.abonoNote}
              onChange={(e) => modals.setAbonoNote(e.target.value)}
              placeholder="Ej: Comprobante transferencia ACH #482910"
            />
          </div>

          <div className="pk-form-actions">
            <button
              type="button"
              className="pk-btn pk-btn-outline"
              onClick={() => modals.setAbonoTarget(null)}
              disabled={busy}
            >
              Cancelar
            </button>
            <button type="submit" className="pk-btn pk-btn-emerald" disabled={busy}>
              {busy ? 'Registrando...' : '💾 Confirmar Abono'}
            </button>
          </div>
        </form>
      )}
    </PkModal>
  );
};
