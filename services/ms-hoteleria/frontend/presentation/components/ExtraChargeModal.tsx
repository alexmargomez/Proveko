import React, { type FormEvent } from 'react';
import { PkModal } from '@platform/ui-sdk';
import { EXTRA_CHARGE_PRESETS, type HotelRoom } from '../../domain/models';

export interface ExtraChargeModalProps {
  readonly room: HotelRoom | null;
  readonly busy: boolean;
  readonly concept: string;
  readonly amount: string;
  readonly onConceptChange: (val: string) => void;
  readonly onAmountChange: (val: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: (e: FormEvent) => void;
}

export const ExtraChargeModal: React.FC<ExtraChargeModalProps> = ({
  room,
  busy,
  concept,
  amount,
  onConceptChange,
  onAmountChange,
  onClose,
  onSubmit,
}) => {
  return (
    <PkModal
      open={Boolean(room)}
      title={room ? `Cargar Consumo — ${room.roomNumber}` : 'Cargar Consumo'}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="pk-form-grid cols-2">
        <div className="pk-field pk-col-span-full">
          <label>Concepto del Cargo *</label>
          <input
            required
            value={concept}
            onChange={(e) => onConceptChange(e.target.value)}
            placeholder="Ej: Consumo Restaurante / Minibar"
          />
          <div className="pk-row-actions" style={{ marginTop: 8 }}>
            {EXTRA_CHARGE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={() => {
                  onConceptChange(p.concept);
                  onAmountChange(p.amount);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pk-field pk-col-span-full">
          <label>Valor a Cargar (COP) *</label>
          <input
            required
            type="number"
            min="500"
            step="500"
            value={amount}
            onChange={(e) => onAmountChange(e.target.value)}
          />
        </div>

        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Cargando...' : '➕ Aplicar Cargo a Habitación'}
          </button>
        </div>
      </form>
    </PkModal>
  );
};
